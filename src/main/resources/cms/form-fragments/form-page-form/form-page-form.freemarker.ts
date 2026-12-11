import type { Field } from "/cms/form-fragments/fields/fields.freemarker";
import type { ErrorSummaryExtras, Errors } from "/cms/partials/error-summary/error-summary";
import type { SubmitFormParams } from "/cms/partials/submit-form/submit-form";

export type PageForm = ErrorSummaryExtras &
  SubmitFormParams & {
    frameId: string;
    pageId: string;
    title?: string;
    headingLevelInt: HeadingLevel;
    text?: string;
    fields: Field[];
    errors: Errors;
    /** The URL to each field on another form page, by the name of the field. Only when this page sends the form. */
    errorLinks: Record<string, string>;
    submitButtonText: string;
    backUrl?: string;
  };

/** The level of the heading that holds the title of a page: `<h1>` or `<h2>` */
export type HeadingLevel = 1 | 2;
