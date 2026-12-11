import type { PartComponent, Request, Response } from "@enonic-types/core";
import type { FormPageForm } from "/cms/form-fragments";
import { process as processFormPage } from "/cms/form-fragments/form-page-form/form-page-form";
import type { HeadingLevel } from "/cms/form-fragments/form-page-form/form-page-form.freemarker";
import type { FormView } from "/cms/parts";
import type { FreemarkerParams, SubmittedValues } from "/cms/parts/form-view/form-view.freemarker";
import { HEADER_KEY_REDIRECT, HEADER_KEY_STATUS } from "/cms/processors/redirect";
import { assetUrl } from "/lib/enonic/asset";
import { forceArray } from "/lib/forms/arrays";
import type { ContentForm } from "/lib/forms/contents";
import { deleteFromStore, loadFromStore, saveToStore } from "/lib/forms/data-store";
import { getFormType, getPrepopulationValues } from "/lib/forms/extensions";
import { getName } from "/lib/forms/form-utils";
import { verify as verifyHoneypot } from "/lib/forms/honeypot";
import { normalizeFields } from "/lib/forms/json-schema";
import { getLocale } from "/lib/forms/locale";
import { toPageErrors, toPageStatus } from "/lib/forms/page-errors";
import { getPages, RETURN_ALL_PAGES, RETURN_REVIEW_PAGE, SUCCESS_PAGE_COUNT } from "/lib/forms/pages";
import { getSpamPreventionConfig, getSpamPreventionType } from "/lib/forms/spam-prevention";
import { postToIntegration, sendFormEvent, validatePages } from "/lib/forms/submission";
import { FIELD_TURNSTILE_RESPONSE, TURNSTILE_CLIENT_JS, verifyTurnstile } from "/lib/forms/turnstile";
import { assertIsDefined, partPathToId } from "/lib/forms/utils";
import { render } from "/lib/freemarker";
import { getSite as getSiteOfContent } from "/lib/xp/content";
import { localize } from "/lib/xp/i18n";
import { getComponent, getContent, getSite, getSiteConfig, pageUrl, type Site } from "/lib/xp/portal";

export type { FormEvent } from "@item-enonic-types/lib-forms";

type FormViewPart = PartComponent<"no.item.forms:form-view", FormView>;

const view = resolve("./form-view.ftlh");

type QueryParams = {
  page: string;
  [FIELD_TURNSTILE_RESPONSE]: string | string[];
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

  const values: SubmittedValues = {
    ...getPrepopulationValues(content.data.integrationId, content._id),
    ...loadFromStore(req, content._id),
    ...(req.method === "POST" ? getUncheckedCheckboxes(currentPageRaw) : {}),
    ...valuesFromUser,
  };

  const formType = getFormType(content.data.integrationId, content._id);

  // The last page before the success page (the review page, if there is one) sends the form
  const isSubmitPage = currentPageNumber === totalPages - SUCCESS_PAGE_COUNT;

  // When sending, every page is validated again, since the values from earlier pages can have been changed
  const pagesToValidate = isSubmitPage ? pagesRaw : forceArray(currentPageRaw);
  const errors = req.method === "POST" ? validatePages(pagesToValidate, values, locale) : {};
  const hasErrors = Object.keys(errors).length > 0;
  const isFormPost = req.method === "POST" && currentPageNumber < totalPages;
  const isBot = isFormPost && !isHuman(req, spamPreventionType);
  const isSending = isFormPost && !isBot && !hasErrors && isSubmitPage;

  // The form is sent with its own site, which in a form picker is not the request's
  const formSite = isSending ? getFormSite(content) : null;

  // A form without an integration, or whose integration is not found, is sent without asking one
  const outcome =
    isSending && formType ? postToIntegration(req, formSite, content, values, formType.integration) : undefined;

  // If after last page, send back to first page
  if (currentPageNumber > totalPages) {
    return redirectToPage(content, 1);
  }
  // The success page only shows a message. The form was sent by the page before it.
  else if (currentPageNumber === totalPages) {
    // Nothing to do
  }
  // If this is a bot
  else if (isBot) {
    if (spamPreventionType === "turnstile") {
      errors[FIELD_TURNSTILE_RESPONSE] = [
        localize({
          key: "part.formView.verify.error.turnstile",
          locale,
        }),
      ];
    }
  }
  // If the last page is submitted and the integration accepted it, send the form and redirect to the success page
  else if (isSending && outcome?.ok !== false) {
    sendFormEvent(req, formSite, content, values, formType?.integration);
    deleteFromStore(req, content._id);

    return redirectToPage(content, totalPages);
  }
  // The integration refused the form. The answers passed validation, so they are kept, and the page is shown again.
  else if (isSending) {
    saveToStore(req, content._id, values);
  }
  // If form submit, save values and redirect to next page
  else if (isFormPost && !hasErrors) {
    saveToStore(req, content._id, values);

    return redirectToPage(content, currentPageNumber + 1);
  }

  const pageErrors = toPageErrors(errors, outcome, getVisibleFieldNames(content));
  const spamPreventionConfig = getSpamPreventionConfig(siteConfig);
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
          spamPreventionConfig,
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
        spamPreventionConfig,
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
  return {
    status: 303,
    headers: {
      [HEADER_KEY_REDIRECT]: pageUrl({
        path: content._path,
        params: {
          page: pageNumber.toString(),
        },
      }),
    },
  };
}

function isHuman(req: Request, spamPreventionType: string): boolean {
  return spamPreventionType === "honeypot" ? verifyHoneypot(req) : verifyTurnstile(req);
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
      // Moves focus to the error summary when it is shown
      .concat(createModuleScriptTag(assetUrl({ path: "scripts/designsystemet.mjs" })))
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
