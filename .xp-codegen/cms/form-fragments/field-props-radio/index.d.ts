export type FieldPropsRadio = {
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
