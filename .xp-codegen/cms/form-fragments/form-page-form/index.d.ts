type OneOrMany<T> = Array<T> | T;
export {};

export type FormPageForm = {
  /**
   * Title
   */
  title: string;

  /**
   * Page description
   */
  text?: string;

  /**
   * Field
   */
  fields: OneOrMany<
    | {
        /**
         * Selected
         */
        _selected: "input";

        /**
         * Input field
         */
        input: import("../input-text").InputText;
      }
    | {
        /**
         * Selected
         */
        _selected: "textarea";

        /**
         * TextArea field
         */
        textarea: import("../input-text-area").InputTextArea;
      }
    | {
        /**
         * Selected
         */
        _selected: "radiobuttons";

        /**
         * Radio buttons field
         */
        radiobuttons: import("../input-radiobuttons").InputRadiobuttons;
      }
    | {
        /**
         * Selected
         */
        _selected: "select";

        /**
         * Select field
         */
        select: import("../input-select").InputSelect;
      }
    | {
        /**
         * Selected
         */
        _selected: "checkboxes";

        /**
         * Checkboxes
         */
        checkboxes: import("../input-checkboxes").InputCheckboxes;
      }
    | {
        /**
         * Selected
         */
        _selected: "hidden";

        /**
         * Hidden field
         */
        hidden: import("../input-hidden").InputHidden;
      }
  >;

  /**
   * Submit button text
   */
  submitButtonText: string;
};
