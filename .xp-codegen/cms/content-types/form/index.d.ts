export type Form = {
  /**
   * Form type
   */
  integrationId?: string;

  /**
   * Page
   */
  pages: Array<{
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
    fields: Array<
      | {
          /**
           * Selected
           */
          _selected: "input";

          /**
           * Input field
           */
          input: import("../../form-fragments").FieldPropsCommon & import("../../form-fragments").FieldPropsInput;
        }
      | {
          /**
           * Selected
           */
          _selected: "textarea";

          /**
           * TextArea field
           */
          textarea: {
            /**
             * Label
             */
            label: string;

            /**
             * name
             */
            name?: string;

            /**
             * Help text
             */
            helpText?: string;

            /**
             * Initialize field with this value
             */
            value?: string;

            /**
             * Rows
             */
            rows?: number;

            /**
             * Columns
             */
            cols?: number;

            /**
             * Properties
             */
            properties: {
              /**
               * Selected
               */
              _selected: Array<"placeholder" | "inputMode" | "autocomplete" | "validationRequired" | "validationMinLength" | "validationMaxLength" | "validationPattern">;

              /**
               * Placeholder
               */
              placeholder: {
                /**
                 * Placeholder text
                 */
                placeholder: string;
              };

              /**
               * Keyboard on mobile
               */
              inputMode: {
                /**
                 * Keyboard on mobile
                 */
                inputmode?: "none" | "text" | "decimal" | "numeric" | "tel" | "search" | "email" | "url";
              };

              /**
               * Autocomplete
               */
              autocomplete: {
                /**
                 * Autocomplete
                 */
                autocomplete?: "off" | "on" | "name" | "honorific-prefix" | "given-name" | "additional-name" | "family-name" | "honorific-suffix" | "nickname" | "email" | "username" | "organization-title" | "organization" | "street-address" | "address-level4" | "address-level3" | "address-level2" | "address-level1" | "country" | "country-name" | "postal-code" | "bday" | "bday-day" | "bday-month" | "bday-year" | "sex" | "tel" | "url";
              };

              /**
               * Validation: Required
               */
              validationRequired: {
                /**
                 * Error message
                 */
                errorMessage?: string;
              };

              /**
               * Validation: Minimum length
               */
              validationMinLength: {
                /**
                 * Minimum length
                 */
                minLength: number;

                /**
                 * Error message
                 */
                errorMessage?: string;
              };

              /**
               * Validation: Maximum length
               */
              validationMaxLength: {
                /**
                 * Maximum length
                 */
                maxLength: number;

                /**
                 * Error message
                 */
                errorMessage?: string;
              };

              /**
               * Validation: Pattern
               */
              validationPattern: {
                /**
                 * Regex String
                 */
                regexString: string;

                /**
                 * Error message
                 */
                errorMessage?: string;
              };
            };
          };
        }
      | {
          /**
           * Selected
           */
          _selected: "radiobuttons";

          /**
           * Radio buttons field
           */
          radiobuttons: import("../../form-fragments").FieldPropsCommon & import("../../form-fragments").Options & import("../../form-fragments").FieldPropsRadio;
        }
      | {
          /**
           * Selected
           */
          _selected: "select";

          /**
           * Select field
           */
          select: import("../../form-fragments").FieldPropsCommon & import("../../form-fragments").Options & import("../../form-fragments").FieldPropsSelect;
        }
      | {
          /**
           * Selected
           */
          _selected: "checkboxes";

          /**
           * Checkboxes
           */
          checkboxes: {
            /**
             * Label
             */
            label: string;

            /**
             * name
             */
            name?: string;

            /**
             * Help text
             */
            helpText?: string;

            /**
             * Initialize field with this value
             */
            value?: Array<string> | string;

            /**
             * Options
             */
            options: Array<{
              /**
               * Text
               */
              text: string;

              /**
               * Value
               */
              value: string;
            }>;

            /**
             * Properties
             */
            properties: {
              /**
               * Selected
               */
              _selected: Array<"validationRequired" | "validationMinItems" | "validationMaxItems">;

              /**
               * Validation: Required
               */
              validationRequired: {
                /**
                 * Error message
                 */
                errorMessage?: string;
              };

              /**
               * Validation: min items
               */
              validationMinItems: {
                /**
                 * Min required
                 */
                minItems: number;

                /**
                 * Error message
                 */
                errorMessage?: string;
              };

              /**
               * Validation: max items
               */
              validationMaxItems: {
                /**
                 * Max required
                 */
                maxItems: number;

                /**
                 * Error message
                 */
                errorMessage?: string;
              };
            };
          };
        }
      | {
          /**
           * Selected
           */
          _selected: "hidden";

          /**
           * Hidden field
           */
          hidden: {
            /**
             * name
             */
            name: string;

            /**
             * Initialize field with this value
             */
            value?: string;
          };
        }
    >;

    /**
     * Submit button text
     */
    submitButtonText: string;
  }>;

  /**
   * Review page
   */
  reviewPage:
    | {
        /**
         * Selected
         */
        _selected: "showReviewPage";

        /**
         * Show review page
         */
        showReviewPage: {
          /**
           * Review page title
           */
          title: string;

          /**
           * Submit button text
           */
          submitButtonText: string;
        };
      };

  /**
   * Success page
   */
  successPageSections: {
    /**
     * Text
     */
    text?: string;
  };
};
