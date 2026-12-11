import type { ErrorSummaryExtras, Errors } from "/cms/partials/error-summary/error-summary";
import type { SubmitOutcome } from "/lib/forms/extensions";

/** The errors of a page, as the error summary and the fields show them */
export type PageErrors = ErrorSummaryExtras & {
  /** Errors for visible fields of the form, shown at the field and linked to it from the error summary */
  errors: Errors;
  unlinkedErrors: Errors;
  submitFailed: boolean;
  turnstileFailed: boolean;
};

/**
 * Splits all of a page's errors (from validation and the integration's `post` when it failed) by the names of the
 * form's visible fields: errors for those are linked to their field, the others (a hidden field, a name the
 * integration made up) are listed without a link. The general failure message is shown when the failed `post`'s
 * outcome asks for it, and the Turnstile failure message when the Turnstile check failed; the template words both.
 */
export function toPageErrors(
  errors: Errors,
  outcome: SubmitOutcome | undefined,
  visibleFieldNames: string[],
  turnstileFailed = false,
): PageErrors {
  const failure = outcome && !outcome.ok ? outcome : undefined;
  const allErrors = mergeErrors(errors, failure?.errors ?? {});
  const names = Object.keys(allErrors);

  return {
    errors: pickErrors(
      allErrors,
      names.filter((name) => visibleFieldNames.indexOf(name) !== -1),
    ),
    unlinkedErrors: pickErrors(
      allErrors,
      names.filter((name) => visibleFieldNames.indexOf(name) === -1),
    ),
    message: failure?.message,
    submitFailed: failure?.showGeneralMessage ?? false,
    turnstileFailed,
  };
}

/** The status of the page: the failed `post`'s, 400 with any other error, or 200 */
export function toPageStatus(pageErrors: PageErrors, outcome: SubmitOutcome | undefined): number {
  if (outcome && !outcome.ok) {
    return outcome.status;
  }

  return pageErrors.turnstileFailed ||
    Object.keys(pageErrors.errors).length > 0 ||
    Object.keys(pageErrors.unlinkedErrors).length > 0
    ? 400
    : 200;
}

function mergeErrors(first: Errors, second: Errors): Errors {
  return Object.keys(second).reduce<Errors>(
    (merged, name) => ({ ...merged, [name]: (merged[name] ?? []).concat(second[name]) }),
    first,
  );
}

function pickErrors(errors: Errors, names: string[]): Errors {
  return names.reduce<Errors>((picked, name) => ({ ...picked, [name]: errors[name] }), {});
}
