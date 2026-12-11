import type { Request } from "@enonic-types/core";
import type { FormEvent } from "@item-enonic-types/lib-forms";
import type { FormPageForm } from "/cms/form-fragments";
import type { Errors } from "/cms/partials/error-summary/error-summary";
import type { SubmittedValues } from "/cms/parts/form-view/form-view.freemarker";
import type { ContentForm } from "/lib/forms/contents";
import { type AppIntegration, postSubmission, type SubmitOutcome } from "/lib/forms/extensions";
import { type FormFieldNormalized, getPageJsonSchema, normalizeFields, resolveValues } from "/lib/forms/json-schema";
import { assertIsDefined } from "/lib/forms/utils";
import { validate } from "/lib/forms/validation";
import { getUser } from "/lib/xp/auth";
import { send as sendEvent } from "/lib/xp/event";
import type { Site } from "/lib/xp/portal";

/**
 * Validates the values against the JSON Schema of each of the given pages, and returns the errors keyed
 * by field name. Values for fields on other pages are not looked at.
 */
export function validatePages(pages: FormPageForm[], values: SubmittedValues, locale: string): Errors {
  return pages.reduce<Errors>((errors, page) => {
    const pageErrors = validate(getPageJsonSchema(page, locale), values);

    for (const name of Object.keys(pageErrors)) {
      errors[name] = (errors[name] ?? []).concat(pageErrors[name]);
    }

    return errors;
  }, {});
}

/**
 * The values an integration's `post` gets as `req.params`: the merged values of every page, reduced to the form's
 * fields, raw (the option values, not the texts the user saw). It keeps the same keys as `resolveValues` does for the
 * event: an empty text is left out, while a checkboxes field with no option checked gives an empty list. Parameters
 * that are not fields (the honeypot, the Turnstile token, the page number) are left out.
 */
export function toSubmitParams(values: SubmittedValues, fields: FormFieldNormalized[]): SubmittedValues {
  return fields.reduce<SubmittedValues>(
    (params, field) => (values[field.name] ? { ...params, [field.name]: values[field.name] } : params),
    {},
  );
}

/** A submission of a form: the form, its site, the merged values of every page and the submission id */
export type Submission = {
  /** The form's nearest site, or for a form outside any site the request's */
  site: Site<unknown> | null;
  content: ContentForm;
  /** The answers, without the submission id */
  values: SubmittedValues;
  submissionId: string;
};

/**
 * Calls the `post` of the form's integration with the submission, and returns what came of it: `params` with the raw
 * values of the form's fields, and `form` with the same data as the submission event.
 */
export function postToIntegration(req: Request, submission: Submission, integration: AppIntegration): SubmitOutcome {
  const data = getSubmissionData(req, submission, integration);

  return postSubmission(integration.id, submission.content._id, toSubmitParams(submission.values, data.fields), {
    ...data,
    integration,
  });
}

/**
 * Sends the "form.submit" event that the form types listen for, with every value resolved to the
 * text the visitor saw for it.
 */
export function sendFormEvent(req: Request, submission: Submission, integration: AppIntegration | undefined): void {
  sendEvent<FormEvent<SubmittedValues>>({
    type: "form.submit",
    data: getSubmissionData(req, submission, integration),
    distributed: false,
  });
}

function getSubmissionData(
  req: Request,
  { site, content, values, submissionId }: Submission,
  integration: AppIntegration | undefined,
): FormEvent<SubmittedValues> & { fields: FormFieldNormalized[] } {
  assertIsDefined(site, "site");

  const fields = normalizeFields(content);

  return {
    submissionId,
    siteId: site._id,
    formId: content._id,
    branch: req.branch,
    userKey: getUser()?.key,
    integration,
    fields,
    values: resolveValues(values, fields),
  };
}
