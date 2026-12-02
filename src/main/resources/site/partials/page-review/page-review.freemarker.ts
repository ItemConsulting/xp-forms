import type { Errors } from "/lib/forms/types";
import type { HeadingLevel } from "/site/partials/page-form/page-form.freemarker";
import type { SpamPreventionConfig } from "/site/partials/page-utils/page-utils.freemarker";

export type PageReview = {
  frameId: string;
  isPreviewReviewPage: boolean;
  editUrl: string;
  backUrl: string;
  title: string;
  headingLevel: HeadingLevel;
  sectionHeadingLevel: number;
  text?: string;
  sections: Section[];
  submitButtonText: string;
  errors: Errors;
  /** The URL to each field on its form page, by the name of the field */
  errorLinks: Record<string, string>;
  pageId: string;
  spamPreventionConfig: SpamPreventionConfig;
};

export type Section = {
  title: string;
  fields: Field[];
};

export type Field = {
  id: string;
  name: string;
  label: string;
  values: string[];
  valuesResolved: string[];
  /** A hidden field is not listed among the answers, but its value is still posted */
  hidden?: boolean;
};
