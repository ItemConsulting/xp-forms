import type { Field } from "/cms/form-fragments/fields/fields.freemarker";
import type { Errors } from "/cms/partials/error-summary/error-summary";
import type { SpamPreventionConfig } from "/cms/partials/spam-prevention/spam-prevention.freemarker";

export type PageForm = {
  frameId: string;
  pageId: string;
  title?: string;
  headingLevelInt: HeadingLevel;
  text?: string;
  fields: Field[];
  errors: Errors;
  submitButtonText: string;
  backUrl?: string;
  spamPreventionConfig: SpamPreventionConfig;
};

/** The level of the heading that holds the title of a page: `<h1>` or `<h2>` */
export type HeadingLevel = 1 | 2;
