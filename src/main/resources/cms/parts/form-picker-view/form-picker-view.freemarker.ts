import type { HeadingLevel } from "/cms/form-fragments/form-page-form/form-page-form.freemarker";
import type { InputRadioButtons } from "/cms/form-fragments/input-radiobuttons/input-radiobuttons.freemarker";

export type FreemarkerParams = {
  picker: PickerLevel;
  headingLevelInt: HeadingLevel;
};

/** One form picker. A form picker chosen in it is shown below it as `next`, and a chosen form as `formView`. */
export type PickerLevel = {
  title?: string;
  text?: string;
  frameId: string;
  /** What was chosen in the form pickers above, so it is sent along when the choice in this one changes */
  hiddenValues: HiddenValue[];
  /** The label defaults to the phrase "part.formPickerView.label" */
  field: Omit<InputRadioButtons, "label"> & { label?: string };
  next?: PickerLevel;
  formView?: string;
};

export type HiddenValue = {
  name: string;
  value: string;
};
