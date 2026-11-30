import type { InputRadioButtons } from "/site/partials/input-radiobuttons/input-radiobuttons.freemarker";

export type FreemarkerParams = {
  title?: string;
  text?: string;
  frameId: string;
  field: InputRadioButtons;
  submitButtonText: string;
  formView?: string;
};
