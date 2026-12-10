type OneOrMany<T> = Array<T> | T;
export {};

export type InputRadiobuttons = {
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
   * Options
   */
  options: OneOrMany<{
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
  properties:
    | {
        /**
         * Selected
         */
        _selected: "validationRequired";

        /**
         * Validation: Required
         */
        validationRequired: {
          /**
           * Error message
           */
          errorMessage?: string;
        };
      };
};
