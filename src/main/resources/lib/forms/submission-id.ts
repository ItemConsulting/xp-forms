import type { SubmittedValues } from "@item-enonic-types/lib-forms";

/**
 * The name of the hidden input that carries the submission id from page to page. It is reserved: the form check
 * reports a field with this name, and it is removed from the answers before they are validated or sent.
 */
export const SUBMISSION_ID_FIELD = "_submissionId";

// A UUID in its usual text form, in either case
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * The submission id to use: the posted one when it is a well-formed UUID, otherwise `newId`. The id comes from the
 * browser, so anything else is replaced, and an integration always gets the same shape.
 */
export function toSubmissionId(posted: unknown, newId: string): string {
  return typeof posted === "string" && UUID_PATTERN.test(posted) ? posted : newId;
}

/** The answers without the submission id, which is not an answer */
export function withoutSubmissionId<Values extends SubmittedValues>(values: Values): Values {
  return Object.keys(values).reduce<Values>(
    (result, name) => (name === SUBMISSION_ID_FIELD ? result : { ...result, [name]: values[name] }),
    {} as Values,
  );
}
