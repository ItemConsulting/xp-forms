import type { ScriptValue } from "@enonic-types/core";
import type {
  FormSubmitRequest,
  FormSubmitResponse,
  Integration,
  ReferenceSchema,
  ReviewInput,
  ReviewRow,
  SubmittedValues,
} from "@item-enonic-types/lib-forms";
import type { Errors } from "/cms/partials/error-summary/error-summary";
import { toRedirectUrl, withRedirect } from "/lib/forms/redirect-url";
import type { AssertAssignable } from "/lib/forms/types";

/**
 * An integration as `IntegrationsMapper` gives it: the public `Integration`, and the key of the application that provides
 * it. It is sent as it is in the submission event, where only the members of `Integration` are promised. Written out as
 * its own type, since an intersection with `Integration` would turn a conflicting member into `never` and still fit.
 */
export type AppIntegration = {
  id: string;
  displayName: string;
  description?: string;
  application: string;
  /** Whether the integration has a `post` function, which is not called to find out */
  hasPost: boolean;
};

export type AppIntegrationFitsIntegration = AssertAssignable<AppIntegration, Integration>;

export type FormType = {
  integration: AppIntegration;
  jsonSchema?: ReferenceSchema;
};

/** The submitted form, as `post` gets it in `req.form` */
export type SubmitForm = FormSubmitRequest["form"];

/*
  What the bean gives back from `post`: what it returned (typed by the package, but not checked, so it is read as
  unknown), null when it returned nothing or there is no `post`, or the marker for a `post` that threw.
*/
type PostSubmissionRaw = FormSubmitResponse | { threw: true } | null;

type FormTypeRaw = {
  integration: AppIntegration;
  jsonSchema?: ReferenceSchema | Record<string, never>;
};

/*
  The form types are run with the site of the form passed in, since they read the site's config from
  the request, and Guillotine is served outside any site. Without a form, they get the request's site.
  The bean is given null rather than undefined, which the script engine would pass as "undefined".
*/

const extensionsBean = __.newBean<{
  getIntegrations(formId: string | null): AppIntegration[];
  getPrepopulationValues(id: string, formId: string | null): Record<string, unknown> | undefined;
  getFormType(id: string, formId: string | null): FormTypeRaw | null;
  postSubmission(id: string, formId: string, params: ScriptValue, form: ScriptValue): PostSubmissionRaw;
  getReviewRows(id: string, formId: string, input: ScriptValue): { result: unknown } | null;
}>("no.item.forms.ExtensionsBean");

export function getIntegrations(formId?: string): AppIntegration[] {
  return __.toNativeObject(extensionsBean.getIntegrations(formId ?? null));
}

export function getPrepopulationValues(id: string | undefined, formId: string): Record<string, unknown> {
  return id ? (__.toNativeObject(extensionsBean.getPrepopulationValues(id, formId)) ?? {}) : {};
}

/** The form type a form is sent to, and the schema it expects of the form. Undefined without one. */
export function getFormType(id: string | undefined, formId: string): FormType | undefined {
  const formType = id ? __.toNativeObject(extensionsBean.getFormType(id, formId)) : null;

  return formType
    ? {
        integration: formType.integration,
        // A form type that expects nothing gives an empty schema
        jsonSchema:
          formType.jsonSchema && Object.keys(formType.jsonSchema).length > 0
            ? (formType.jsonSchema as ReferenceSchema)
            : undefined,
      }
    : undefined;
}

/**
 * What came of a submission's `post`. A failure has the status to answer with, and the message and field errors to
 * show. `showGeneralMessage` is set when it has neither, so the caller shows the general message in their place.
 * `problem` says why a response could not be read.
 */
export type SubmitOutcome = SubmitSuccess | SubmitFailure;

/** A successful submission, and where `post` sent the user, when it said so */
export type SubmitSuccess = { ok: true; redirect?: string };

export type SubmitFailure = {
  ok: false;
  status: number;
  message?: string;
  errors: Errors;
  showGeneralMessage: boolean;
  problem?: string;
};

/**
 * Calls the `post` of the form's integration with the submission, and returns what came of it. A response that cannot
 * be read is logged here with the integration's id. One that threw has been logged by the bean.
 */
export function postSubmission(
  integrationId: string,
  formId: string,
  params: SubmittedValues,
  form: SubmitForm,
): SubmitOutcome {
  const outcome = toSubmitOutcome(
    __.toNativeObject(
      extensionsBean.postSubmission(integrationId, formId, __.toScriptValue(params), __.toScriptValue(form)),
    ),
  );

  if (!outcome.ok && outcome.problem) {
    log.error(
      `The post function of the form type ${integrationId} returned a response that cannot be read: ${outcome.problem}`,
    );
  }

  return outcome;
}

/** What `review` returned: rows to list, or why they cannot be used. Undefined means the default listing. */
export type CheckedRows = { rows: ReviewRow[] } | { problem: string } | undefined;

/**
 * The rows the form's integration wants the review page to list, from its `review`. Undefined without an integration,
 * when it has no `review` or returned nothing, and when it threw (logged by the bean) or returned something that is not
 * a list of rows (logged here with the integration's id): the review page then lists the answers as without `review`.
 */
export function getReviewRows(
  integrationId: string | undefined,
  formId: string,
  input: ReviewInput,
): ReviewRow[] | undefined {
  if (!integrationId) {
    return undefined;
  }

  const raw = __.toNativeObject(extensionsBean.getReviewRows(integrationId, formId, __.toScriptValue(input)));
  const checked = toCheckedRows(raw === null || raw === undefined ? undefined : raw.result);

  if (checked && "problem" in checked) {
    log.error(
      `The review function of the form type ${integrationId} returned rows that cannot be used: ${checked.problem}`,
    );
    return undefined;
  }

  return checked?.rows;
}

/**
 * Checks what `review` returned. `undefined` and `null` mean "no customization". Otherwise it must be a list of rows,
 * each with a string `section` (which may be empty), a non-empty string `label`, a list of strings `texts`, and a
 * `name` that is a string when it is given. One unusable row rejects the whole list, so the user never sees a
 * half-customized page.
 */
export function toCheckedRows(value: unknown): CheckedRows {
  if (value === undefined || value === null) {
    return undefined;
  }

  if (!Array.isArray(value)) {
    return { problem: "the result is not a list" };
  }

  const problems = value
    .map((row, index) => {
      const problem = getRowProblem(row);
      return problem ? `row ${index}: ${problem}` : undefined;
    })
    .filter((problem): problem is string => problem !== undefined);

  return problems.length > 0 ? { problem: problems.join("; ") } : { rows: value as ReviewRow[] };
}

function getRowProblem(row: unknown): string | undefined {
  if (!isRecord(row)) {
    return "not an object";
  }

  if (typeof row.section !== "string") {
    return "section is not a string";
  }

  if (typeof row.label !== "string" || row.label === "") {
    return "label is not a non-empty string";
  }

  if (!Array.isArray(row.texts) || !row.texts.every((text) => typeof text === "string")) {
    return "texts is not a list of strings";
  }

  // A name left undefined in the script can arrive as null
  return row.name !== undefined && row.name !== null && typeof row.name !== "string"
    ? "name is not a string"
    : undefined;
}

const UNREADABLE_STATUS = 500;

/**
 * Reads what `post` returned, as the bean gives it. Nothing, or a status from 200 to 399 (or none), is a success, and
 * the body of a success is ignored. A status from 400 to 599 is a failure, with the body's message and errors. A
 * response that throws or cannot be read is a failure with status 500, without a message.
 */
export function toSubmitOutcome(raw: unknown): SubmitOutcome {
  if (raw === undefined || raw === null) {
    return { ok: true };
  }

  if (!isRecord(raw)) {
    return unreadable("the response is not an object");
  }

  if (raw.threw === true) {
    return toFailure(UNREADABLE_STATUS, undefined, {});
  }

  if (raw.status !== undefined && typeof raw.status !== "number") {
    return unreadable("status is not a number");
  }

  const status = raw.status ?? 200;

  // NaN and fractions fail the whole-number check, since NaN % 1 is NaN
  if (status % 1 !== 0 || status < 200 || status > 599) {
    return unreadable(`status ${status} is not a whole number from 200 to 599`);
  }

  return status < 400 ? readSuccess(raw.redirect) : readFailure(status, raw.body);
}

function readSuccess(value: unknown): SubmitOutcome {
  const redirect = toRedirectUrl(value);

  if (!redirect.ok) {
    return unreadable(redirect.problem);
  }

  return withRedirect({ ok: true }, redirect.url);
}

function readFailure(status: number, body: unknown): SubmitOutcome {
  if (body === undefined || body === null) {
    return toFailure(status, undefined, {});
  }

  if (!isRecord(body)) {
    return unreadable("the body of a failure is not an object");
  }

  if (body.message !== undefined && typeof body.message !== "string") {
    return unreadable("body.message is not a text");
  }

  if (body.errors !== undefined && !isErrors(body.errors)) {
    return unreadable("body.errors is not a list of texts per field name");
  }

  // An empty message is no message
  return toFailure(status, body.message || undefined, body.errors ?? {});
}

function toFailure(status: number, message: string | undefined, errors: Errors): SubmitFailure {
  return {
    ok: false,
    status,
    message,
    errors,
    showGeneralMessage: !message && Object.keys(errors).length === 0,
  };
}

function unreadable(problem: string): SubmitFailure {
  return { ...toFailure(UNREADABLE_STATUS, undefined, {}), problem };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isErrors(value: unknown): value is Errors {
  return (
    isRecord(value) &&
    Object.keys(value).every((name) => {
      const messages = value[name];
      return Array.isArray(messages) && messages.every((message) => typeof message === "string");
    })
  );
}
