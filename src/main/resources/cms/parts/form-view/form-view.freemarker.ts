import type { SubmittedValues } from "@item-enonic-types/lib-forms";
import type { Errors } from "/cms/partials/error-summary/error-summary";

export type { SubmittedValue, SubmittedValues } from "@item-enonic-types/lib-forms";

export type FreemarkerParams = {
  frameId: string;
  pages: string[];
  errors: Errors;
  values: SubmittedValues;
};
