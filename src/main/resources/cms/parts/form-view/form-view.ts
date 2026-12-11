import type { PartComponent, Request, Response } from "@enonic-types/core";
import type { FormPageForm } from "/cms/form-fragments";
import { process as processFormPage } from "/cms/form-fragments/form-page-form/form-page-form";
import type { HeadingLevel } from "/cms/form-fragments/form-page-form/form-page-form.freemarker";
import type { SubmitFormSettings } from "/cms/partials/submit-form/submit-form";
import type { FormView } from "/cms/parts";
import type { FreemarkerParams, SubmittedValues } from "/cms/parts/form-view/form-view.freemarker";
import { HEADER_KEY_REDIRECT, HEADER_KEY_STATUS } from "/cms/processors/redirect";
import { assetUrl } from "/lib/enonic/asset";
import { forceArray } from "/lib/forms/arrays";
import type { ContentForm } from "/lib/forms/contents";
import { loadFromStore, saveToStore } from "/lib/forms/data-store";
import { getFormType, getPrepopulationValues } from "/lib/forms/extensions";
import { getName } from "/lib/forms/form-utils";
import { verify as verifyHoneypot } from "/lib/forms/honeypot";
import { newUuid } from "/lib/forms/java";
import { normalizeFields } from "/lib/forms/json-schema";
import { getLocale } from "/lib/forms/locale";
import { toPageErrors, toPageStatus } from "/lib/forms/page-errors";
import { shouldRedirectToFirstPage } from "/lib/forms/page-redirect";
import { getPages, RETURN_ALL_PAGES, RETURN_REVIEW_PAGE, SUCCESS_PAGE_COUNT } from "/lib/forms/pages";
import { sendOnce } from "/lib/forms/send-once";
import { getSpamPreventionConfig, getSpamPreventionType } from "/lib/forms/spam-prevention";
import { validatePages } from "/lib/forms/submission";
import { SUBMISSION_ID_FIELD, toSubmissionId, withoutSubmissionId } from "/lib/forms/submission-id";
import { isSucceeded } from "/lib/forms/submission-outcomes";
import { FIELD_TURNSTILE_RESPONSE, TURNSTILE_CLIENT_JS, verifyTurnstile } from "/lib/forms/turnstile";
import { assertIsDefined, partPathToId } from "/lib/forms/utils";
import { render } from "/lib/freemarker";
import { getSite as getSiteOfContent } from "/lib/xp/content";
import { getComponent, getContent, getSite, getSiteConfig, pageUrl, type Site } from "/lib/xp/portal";

export type { FormEvent } from "@item-enonic-types/lib-forms";

type FormViewPart = PartComponent<"no.item.forms:form-view", FormView>;

const view = resolve("./form-view.ftlh");

type QueryParams = {
  page: string;
  [FIELD_TURNSTILE_RESPONSE]: string | string[];
  [SUBMISSION_ID_FIELD]: string | string[];
};

export function all(req: Request<{ params: QueryParams }>): Response {
  const content = getContent<ContentForm>();
  const part = getComponent<FormViewPart>();

  assertIsDefined(content);
  assertIsDefined(part);

  return renderFormView({
    req,
    content,
    part,
    params: req.params,
    firstPageNumber: part.config.firstPageNumber,
    // Parts added before the setting existed have no value, and get the default
    headingLevel: part.config.headingLevel === "1" ? 1 : 2,
  });
}

export type RenderFormViewParams = {
  req: Request;
  /** The form to render */
  content: ContentForm;
  /** The part that renders the form */
  part: PartComponent;
  /** Request params, without params that doesn't belong to the form */
  params: Partial<QueryParams>;
  firstPageNumber?: string;
  /** The heading level of the page titles. Defaults to 2. */
  headingLevel?: HeadingLevel;
  /** The id used for the turbo-frame and the fields. Defaults to an id made from the part's path. */
  partId?: string;
  /**
   * The form is shown inside another part (e.g. the form picker). Only the first page is shown (without its
   * title and text), and the following pages are shown on the form content itself.
   */
  embedded?: boolean;
};

export function renderFormView({
  req,
  content,
  part,
  params,
  firstPageNumber,
  headingLevel = 2,
  partId = partPathToId(part.path),
  embedded = false,
}: RenderFormViewParams): Response {
  const siteConfig = getSiteConfig<XP.SiteConfig>();
  const spamPreventionType = getSpamPreventionType(siteConfig);

  assertIsDefined(siteConfig);

  const { page, ...valuesFromUser } = params;
  const pagesRaw = forceArray(content.data.pages);
  const hasReviewPage = content.data.reviewPage?._selected === "showReviewPage";
  const totalPages = pagesRaw.length + (hasReviewPage ? 1 : 0) + SUCCESS_PAGE_COUNT;
  const firstPageNumberParsed = parseInt(firstPageNumber ?? "1", 10);
  const requestedPageNumber = page === undefined ? firstPageNumberParsed : parseInt(page, 10);
  // A page parameter that is not a number gives the first page
  const currentPageNumber = embedded
    ? 1
    : Math.max(
        // biome-ignore lint/suspicious/noGlobalIsNan: XP's script engine doesn't have "Number.isNaN"
        isNaN(requestedPageNumber) ? firstPageNumberParsed : requestedPageNumber,
        RETURN_REVIEW_PAGE,
      );
  const currentPageIndex = Math.min(currentPageNumber, totalPages) - 1; // zero indexed
  const currentPageRaw = pagesRaw[currentPageIndex];
  const locale = getLocale({ content });

  const savedValues = loadFromStore(content._id);

  // The last page before the success page (the review page, if there is one) sends the form
  const isSubmitPage = currentPageNumber === totalPages - SUCCESS_PAGE_COUNT;
  const isFormPost = req.method === "POST" && currentPageNumber < totalPages;
  const submissionId = getSubmissionId({
    formId: content._id,
    postedId: req.method === "POST" ? valuesFromUser[SUBMISSION_ID_FIELD] : undefined,
    savedId: savedValues[SUBMISSION_ID_FIELD],
    isFormPost,
    isSubmitPage,
  });

  // The submission id is not an answer, so it is neither validated, listed nor sent
  const values: SubmittedValues = withoutSubmissionId({
    ...getPrepopulationValues(content.data.integrationId, content._id),
    ...savedValues,
    ...(req.method === "POST" ? getUncheckedCheckboxes(currentPageRaw) : {}),
    ...valuesFromUser,
  });
  const valuesToSave: SubmittedValues = { ...values, [SUBMISSION_ID_FIELD]: submissionId };

  const formType = getFormType(content.data.integrationId, content._id);
  const isBot = isBotPost(req, { isFormPost, isSubmitPage, spamPreventionType });

  // A page that does not send the form validates only itself. The page that sends it validates every page in sendOnce,
  // since the values from earlier pages can have been changed, after a repeat of the same submission is recognised.
  const pageValidationErrors =
    isFormPost && !isSubmitPage ? validatePages(forceArray(currentPageRaw), values, locale) : {};

  // The form is sent with its own site, which in a form picker is not the request's
  const result =
    isFormPost && isSubmitPage && !isBot
      ? sendOnce({
          req,
          submission: { site: getFormSite(content), content, values, submissionId },
          integration: formType?.integration,
          pages: pagesRaw,
          locale,
          checkTurnstile: spamPreventionType === "turnstile",
          answersToSave: valuesToSave,
        })
      : undefined;
  const outcome = result?.kind === "failed" ? result.outcome : undefined;
  const errors = result?.kind === "invalid" ? result.errors : pageValidationErrors;
  const turnstileFailed = (isBot && spamPreventionType === "turnstile") || result?.kind === "notHuman";

  // If after last page, send back to first page
  if (currentPageNumber > totalPages) {
    return redirectToPage(content, 1);
  }
  // A later page without saved answers, such as after going back from the success page, starts the form again
  else if (
    shouldRedirectToFirstPage({
      method: req.method,
      mode: req.mode,
      embedded,
      pageNumber: currentPageNumber,
      totalPages,
      hasSavedAnswers: Object.keys(savedValues).length > 0,
    })
  ) {
    return redirectToPage(content, 1);
  }
  // The form has been sent, by this post or an earlier one with the same submission id: go where the integration said,
  // or to the success page
  else if (result?.kind === "succeeded") {
    return result.redirect ? redirectTo(result.redirect) : redirectToPage(content, totalPages);
  }
  // A page that does not send the form: save the answers and go to the next page
  else if (isFormPost && !isSubmitPage && !isBot && Object.keys(errors).length === 0) {
    saveToStore(content._id, valuesToSave);

    return redirectToPage(content, currentPageNumber + 1);
  }

  const pageErrors = toPageErrors(errors, outcome, getVisibleFieldNames(content), turnstileFailed);
  const submitForm: SubmitFormSettings = {
    submissionId,
    integrationHasPost: formType?.integration.hasPost ?? false,
    spamPreventionConfig: getSpamPreventionConfig(siteConfig),
  };
  const pages = embedded
    ? [
        processFormPage(pagesRaw[0], {
          partId,
          locale,
          values,
          pageErrors,
          content,
          pageNumber: 1,
          headingLevel,
          submitForm,
          embedded,
        }),
      ]
    : getPages({
        locale,
        part,
        content,
        values,
        pageErrors,
        pageIndex: req.mode === "edit" ? RETURN_ALL_PAGES : currentPageIndex,
        headingLevel,
        submitForm,
      });

  // Any error, also from the spam prevention or the integration, must give an error status. Turbo doesn't render a
  // form response with status 200 (it shows "Form responses must redirect to another location"), so the errors would
  // not be shown. XP ignores a part's status, so the response processor sets it from the header.
  const status = toPageStatus(pageErrors, outcome);

  return {
    status,
    headers: {
      "Cache-Control": "private, no-store",
      ...(status >= 400 ? { [HEADER_KEY_STATUS]: String(status) } : {}),
    },
    body: render<FreemarkerParams>(view, {
      errors: pageErrors.errors,
      pages,
      values,
      frameId: `${partId}-frame`,
    }),
    pageContributions: {
      headEnd: getFormViewHeadEnd(req, siteConfig),
    },
  };
}

/** The names of the fields the user can see, which errors in the error summary can link to */
function getVisibleFieldNames(content: ContentForm): string[] {
  return normalizeFields(content)
    .filter((field) => field.type !== "hidden")
    .map((field) => field.name);
}

/** The form's nearest site, or for a form outside any site the request's */
function getFormSite(content: ContentForm): Site<unknown> | null {
  return getSiteOfContent({ key: content._id }) ?? getSite();
}

/**
 * A browser posts nothing for a group of checkboxes where none is checked. The checkboxes of the posted
 * page are therefore emptied first, so that an earlier answer isn't kept when the user unchecks all of them.
 */
function getUncheckedCheckboxes(page: FormPageForm | undefined): SubmittedValues {
  return forceArray(page?.fields).reduce<SubmittedValues>((result, field) => {
    if (field._selected === "checkboxes") {
      result[getName(field.checkboxes)] = [];
    }
    return result;
  }, {});
}

function redirectToPage(content: ContentForm, pageNumber: number): Response {
  return redirectTo(
    pageUrl({
      path: content._path,
      params: {
        page: pageNumber.toString(),
      },
    }),
  );
}

/** A 303 to the URL, which the response processor makes the page's response, since XP ignores a part's status */
function redirectTo(url: string): Response {
  return {
    status: 303,
    headers: {
      [HEADER_KEY_REDIRECT]: url,
    },
  };
}

type SubmissionIdParams = {
  formId: string;
  /** The id posted with the page. A GET never sets the id. */
  postedId: string | string[] | undefined;
  /** The id of the saved answers */
  savedId: string | string[] | undefined;
  isFormPost: boolean;
  isSubmitPage: boolean;
};

/**
 * The posted id, else the saved answers' id, never one from values(); a new one for a new form. A page that does not
 * send the form, posted with the id of a form that has been sent (from the browser's stored copy), starts a new one.
 */
function getSubmissionId(params: SubmissionIdParams): string {
  const knownId = toSubmissionId(params.postedId ?? params.savedId, newUuid());
  const isSentForm =
    params.isFormPost && !params.isSubmitPage && isSucceeded({ formId: params.formId, submissionId: knownId });

  return isSentForm ? newUuid() : knownId;
}

type BotCheckParams = {
  isFormPost: boolean;
  isSubmitPage: boolean;
  spamPreventionType: string;
};

/**
 * Whether a post is turned away as a bot. The page that sends the form checks only the honeypot here, which is
 * stateless, so a repeat passes it as the first post did: Turnstile comes after a repeat is recognised, in sendOnce.
 * Other pages are checked with either.
 */
function isBotPost(req: Request, params: BotCheckParams): boolean {
  if (!params.isFormPost) {
    return false;
  }

  if (params.spamPreventionType === "honeypot") {
    return !verifyHoneypot(req);
  }

  return !params.isSubmitPage && !verifyTurnstile(req);
}

/**
 * The scripts and styles the form view needs. Also used by parts that show a form view inside them (e.g. the form
 * picker), since Turbo doesn't add <head> contributions when it updates a frame.
 */
export function getFormViewHeadEnd(req: Request, siteConfig: XP.SiteConfig): string[] {
  const spamPreventionType = getSpamPreventionType(siteConfig);
  const includeStyles = siteConfig.includeStyles ?? true;

  return (
    ([] as string[])
      .concat(
        createScriptTag(
          `${TURNSTILE_CLIENT_JS}?render=explicit&amp;onload=xpFormsTurnstileOnload`,
          spamPreventionType === "turnstile",
        ),
      )
      .concat(
        // As a module, it runs only once, even if Turbo adds the script again when it renders a page
        createScriptTag(
          assetUrl({ path: "scripts/cloudflare-turnstile.mjs" }),
          spamPreventionType === "turnstile",
          "module",
        ),
      )
      // Turbo fetches the page again instead of showing its cached copy, so Back after a submission shows the form as
      // it stands: empty, with a new submission id
      .concat('<meta name="turbo-cache-control" content="no-cache">')
      // Moves focus to the error summary when it is shown
      .concat(createModuleScriptTag(assetUrl({ path: "scripts/designsystemet.mjs" })))
      // Ignores repeated presses of a submit button, and loads a sent form again when Back restores it from the cache
      .concat(createModuleScriptTag(assetUrl({ path: "scripts/form-submit-once.mjs" })))
      .concat(createStyleTag("styles/content-studio.min.css", req.mode !== "live"))
      .concat(createStyleTag("styles/main.min.css", includeStyles))
      .concat(createStyleTag("styles/form-h.min.css", spamPreventionType === "honeypot"))
      .concat(createStyleTag("styles/cloudflare-turnstile.min.css", spamPreventionType === "turnstile"))
  );
}

export function createStyleTag(path: string, include: boolean): string[] {
  return include ? [`<link href="${assetUrl({ path })}" rel="stylesheet">`] : [];
}

function createModuleScriptTag(path: string): string[] {
  return [`<script type="module" src="${path}"></script>`];
}

export function createScriptTag(path: string, include: boolean, type?: "module"): string[] {
  return include ? [`<script src="${path}"${type ? ` type="${type}"` : ""} async defer></script>`] : [];
}
