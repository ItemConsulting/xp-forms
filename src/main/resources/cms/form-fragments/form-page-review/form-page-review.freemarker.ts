import type { HeadingLevel } from "/cms/form-fragments/form-page-form/form-page-form.freemarker";
import type { ErrorSummaryExtras, Errors } from "/cms/partials/error-summary/error-summary";
import type { SubmitFormParams } from "/cms/partials/submit-form/submit-form";

export type PageReview = ErrorSummaryExtras &
  SubmitFormParams & {
    frameId: string;
    isPreviewReviewPage: boolean;
    editUrl: string;
    backUrl: string;
    title: string;
    /** The "Int" suffix makes Storybook send it as a number */
    headingLevelInt: HeadingLevel;
    sectionHeadingLevelInt: number;
    text?: string;
    sections: Section[];
    submitButtonText: string;
    errors: Errors;
    /** The URL to each field on its form page, by the name of the field */
    errorLinks: Record<string, string>;
    pageId: string;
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
