import type { PartComponent, Request, Response } from "@enonic-types/core";
import { assetUrl } from "/lib/enonic/asset";
import { compareSchemas, type SchemaError } from "/lib/forms/admin-schema-validation";
import { flatMap, forceArray } from "/lib/forms/arrays";
import type { ContentForm } from "/lib/forms/contents";
import { deleteFromStore, loadFromStore, saveToStore } from "/lib/forms/data-store";
import {
  getIntegration,
  getPrepopulationValues,
  getReferenceJsonSchema,
  type Integration,
} from "/lib/forms/extensions";
import { type FormPageRaw, getName, getValidators } from "/lib/forms/form-utils";
import { getFieldNameFromConfig, verify as verifyHoneypot } from "/lib/forms/honeypot";
import { type FormFieldNormalized, getJsonSchema, normalizeFields, resolveValues } from "/lib/forms/json-schema";
import { getLocale } from "/lib/forms/locale";
import { getPages, RETURN_ALL_PAGES, RETURN_REVIEW_PAGE, SUCCESS_PAGE_COUNT } from "/lib/forms/pages";
import type { StandardSchemaV1 } from "/lib/forms/standard-schema";
import { FIELD_TURNSTILE_RESPONSE, TURNSTILE_CLIENT_JS, verifyTurnstile } from "/lib/forms/turnstile";
import type { Errors } from "/lib/forms/types";
import { assertIsDefined, partPathToId } from "/lib/forms/utils";
import { createFormSchema } from "/lib/forms/validation";
import { render } from "/lib/freemarker";
import { getUser } from "/lib/xp/auth";
import { send as sendEvent } from "/lib/xp/event";
import { localize } from "/lib/xp/i18n";
import { getComponent, getContent, getSite, getSiteConfig, pageUrl } from "/lib/xp/portal";
import { process as processFormPage } from "/site/partials/page-form/page-form";
import type { HeadingLevel } from "/site/partials/page-form/page-form.freemarker";
import type { SpamPreventionConfig } from "/site/partials/page-utils/page-utils.freemarker";
import type { FreemarkerParams, SubmittedValues } from "/site/parts/form-view/form-view.freemarker";
import { HEADER_KEY_REDIRECT, HEADER_KEY_STATUS } from "/site/processors/redirect";

export type FormEvent<Values extends SubmittedValues> = {
  siteId: string;
  formId: string;
  branch: string | undefined;
  integration?: Integration;
  fields: FormFieldNormalized[];
  values: Values;
  userKey?: string;
};

type FormViewPart = PartComponent<"no.item.forms:form-view">;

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
  const spamPreventionType = siteConfig?.spamPrevention?._selected ?? "honeypot";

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
    ...getPrepopulationValues(content.data.integrationId),
    ...loadFromStore(req, content._id),
    ...(req.method === "POST" ? getUncheckedCheckboxes(currentPageRaw) : {}),
    ...valuesFromUser,
  };

  const integration = content.data.integrationId ? getIntegration(content.data.integrationId) : undefined;

  // The last page before the success page (the review page, if there is one) sends the form
  const isSubmitPage = currentPageNumber === totalPages - SUCCESS_PAGE_COUNT;

  // When sending, every page is validated again, since the values from earlier pages can have been changed
  const pagesToValidate = isSubmitPage ? pagesRaw : forceArray(currentPageRaw);
  const validators = flatMap(pagesToValidate, (pageRaw) => forceArray(pageRaw.fields))
    .map(getValidators)
    .reduce((acc, fieldValidators) => ({ ...acc, ...fieldValidators }), {});
  const formSchema = createFormSchema(validators);

  const result: StandardSchemaV1.Result<SubmittedValues> =
    req.method === "POST"
      ? formSchema["~standard"].validate(values, { libraryOptions: { locale } })
      : { value: values };
  const errors = issuesToErrors(result.issues);

  // Checked before anything is sent or saved, since it throws in live mode. Only shown to editors when not embedded.
  const adminErrors = getAdminErrors(req, content, locale, integration);

  // If after last page, send back to first page
  if (currentPageNumber > totalPages) {
    return redirectToPage(content, 1);
  }
  // The success page only shows a message. The form was sent by the page before it.
  else if (currentPageNumber === totalPages) {
    // Nothing to do
  }
  // If this is a bot
  else if (req.method === "POST" && !isHuman(req, spamPreventionType)) {
    if (spamPreventionType === "turnstile") {
      errors[FIELD_TURNSTILE_RESPONSE] = [
        localize({
          key: "part.formView.verify.error.turnstile",
          locale,
        }),
      ];
    }
  }
  // If the last page is submitted, send the form and redirect to the success page
  else if (req.method === "POST" && !result.issues && isSubmitPage) {
    sendFormEvent(req, content, values, integration);
    deleteFromStore(req, content._id);

    return redirectToPage(content, totalPages);
  }
  // If form submit, save values and redirect to next page
  else if (req.method === "POST" && !result.issues) {
    saveToStore(req, content._id, values);

    return redirectToPage(content, currentPageNumber + 1);
  }

  const spamPreventionConfig = getSpamPreventionConfig(siteConfig);
  const pages = embedded
    ? [
        processFormPage({
          partId,
          page: pagesRaw[0],
          locale,
          values,
          errors,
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
        errors,
        pageIndex: req.mode === "edit" ? RETURN_ALL_PAGES : currentPageIndex,
        headingLevel,
        spamPreventionConfig,
      });

  // Any error, also from the spam prevention, must give an error status. Turbo doesn't render a form response with
  // status 200 (it shows "Form responses must redirect to another location"), so the errors would not be shown.
  // XP ignores a part's status, so the response processor sets it from the header.
  const status = Object.keys(errors).length > 0 ? 400 : 200;

  return {
    status,
    headers: {
      "Cache-Control": "private, no-store",
      ...(status >= 400 ? { [HEADER_KEY_STATUS]: String(status) } : {}),
    },
    body: render<FreemarkerParams>(view, {
      errors,
      pages,
      values,
      frameId: `${partId}-frame`,
      adminErrors: embedded ? undefined : adminErrors,
    }),
    pageContributions: {
      headEnd: getFormViewHeadEnd(req, siteConfig),
    },
  };
}

function sendFormEvent(req: Request, content: ContentForm, values: SubmittedValues, integration?: Integration): void {
  const site = getSite();

  assertIsDefined(site);

  const fields = normalizeFields(content);

  sendEvent<FormEvent<SubmittedValues>>({
    type: "form.submit",
    data: {
      siteId: site._id,
      formId: content._id,
      branch: req.branch,
      userKey: getUser()?.key,
      integration,
      fields,
      values: resolveValues(values, fields),
    },
    distributed: false,
  });
}

function getAdminErrors(
  req: Request,
  content: ContentForm,
  locale: string,
  integration?: Integration,
): SchemaError | undefined {
  const referenceSchema = content.data.integrationId ? getReferenceJsonSchema(content.data.integrationId) : undefined;
  const adminErrors =
    referenceSchema && integration
      ? compareSchemas(referenceSchema, getJsonSchema(content), locale, integration)
      : undefined;

  // Form-content with errors in them will probably fail on submission, so it's better to fail early in live mode.
  if (req.mode === "live" && adminErrors && adminErrors.errors.length > 0) {
    throw new Error(adminErrors.errors[0]);
  }

  return adminErrors;
}

/**
 * A browser posts nothing for a group of checkboxes where none is checked. The checkboxes of the posted
 * page are therefore emptied first, so that an earlier answer isn't kept when the user unchecks all of them.
 */
function getUncheckedCheckboxes(page: FormPageRaw | undefined): SubmittedValues {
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

/** Groups Standard Schema issues by their first path segment into the `Errors` shape the views consume. */
export function issuesToErrors(issues: ReadonlyArray<StandardSchemaV1.Issue> = []): Errors {
  return issues.reduce<Errors>((errors, issue) => {
    const key = getIssueKey(issue);

    if (key !== undefined) {
      errors[key] = errors[key] ?? [];
      errors[key].push(issue.message);
    }

    return errors;
  }, {});
}

function getIssueKey(issue: StandardSchemaV1.Issue): string | undefined {
  const segment = issue.path?.[0];

  if (segment === undefined) {
    return undefined;
  }

  return (typeof segment === "object" ? segment.key : segment).toString();
}

function isHuman(req: Request, spamPreventionType: string): boolean {
  return spamPreventionType === "honeypot" ? verifyHoneypot(req) : verifyTurnstile(req);
}

/**
 * The scripts and styles the form view needs. Also used by parts that show a form view inside them (e.g. the form
 * picker), since Turbo doesn't add <head> contributions when it updates a frame.
 */
export function getFormViewHeadEnd(req: Request, siteConfig: XP.SiteConfig): string[] {
  const spamPreventionType = siteConfig.spamPrevention?._selected ?? "honeypot";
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

function getSpamPreventionConfig(siteConfig: XP.SiteConfig | undefined): SpamPreventionConfig {
  switch (siteConfig?.spamPrevention?._selected) {
    case "turnstile": {
      const turnstileSiteKey = siteConfig.spamPrevention.turnstile.turnstileSiteKey ?? app.config.turnstileSiteKey;
      assertIsDefined(turnstileSiteKey, "turnstileSiteKey");
      return {
        type: "turnstile",
        turnstileSiteKey,
      };
    }
    // Spam prevention is mandatory. Site configs saved before it became mandatory can have nothing selected.
    default:
      return {
        type: "honeypot",
        honeypotFiledName: getFieldNameFromConfig(),
      };
  }
}
