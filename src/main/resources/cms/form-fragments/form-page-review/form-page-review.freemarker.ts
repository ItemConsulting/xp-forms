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
    /** The answers to list, each section under its own heading */
    sections: Section[];
    /** The hidden inputs that post the answers: every field of the form, hidden fields included */
    postedFields: PostedField[];
    submitButtonText: string;
    errors: Errors;
    /** The URL to each field on its form page, by the name of the field */
    errorLinks: Record<string, string>;
    pageId: string;
  };

export type Section = {
  /** The heading's text. A section with an empty title is listed without a heading. */
  title: string;
  fields: Field[];
};

/** One answer as it is listed: a label and the texts under it */
export type Field = {
  id: string;
  label: string;
  /** What is listed, one item per value. An empty list shows the "not provided" text. */
  texts: string[];
};

/** A field's raw values, posted from the review page */
export type PostedField = {
  name: string;
  values: string[];
};
