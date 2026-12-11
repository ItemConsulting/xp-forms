export type Errors = Record<string, string[]>;

/** What the error summary shows beside the errors linked to fields. Each member is optional. */
export type ErrorSummaryExtras = {
  /** Shown first, without a link: a message from the integration's `post` */
  message?: string;
  /** Shows the general failure message in place of a message */
  submitFailed?: boolean;
  /** Lists the Turnstile failure message, without a link */
  turnstileFailed?: boolean;
  /** Errors for names that are not visible fields of the form, listed without a link */
  unlinkedErrors?: Errors;
};
