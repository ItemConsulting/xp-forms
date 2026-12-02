import type { Errors } from "/lib/forms/types";
import type { InputCheckboxes } from "/site/partials/input-checkboxes/input-checkboxes.freemarker";
import type { InputRadioButtons } from "/site/partials/input-radiobuttons/input-radiobuttons.freemarker";
import type { InputSelect } from "/site/partials/input-select/input-select.freemarker";
import type { InputText } from "/site/partials/input-text/input-text.freemarker";
import type { InputTextArea } from "/site/partials/input-text-area/input-text-area.freemarker";
import type { SpamPreventionConfig } from "/site/partials/page-utils/page-utils.freemarker";

export type PageForm = {
  frameId: string;
  pageId: string;
  title?: string;
  headingLevel: HeadingLevel;
  text?: string;
  fields: Field[];
  errors: Errors;
  submitButtonText: string;
  backUrl?: string;
  spamPreventionConfig: SpamPreventionConfig;
};

/** The level of the heading that holds the title of a page: `<h1>` or `<h2>` */
export type HeadingLevel = 1 | 2;

export type Field = InputText | InputTextArea | InputSelect | InputCheckboxes | InputRadioButtons | HiddenField;

export type HiddenField = {
  type: "hidden";
  id: string;
  name: string;
  value: string;
};
