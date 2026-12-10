type OneOrMany<T> = Array<T> | T;
export {};

export type FormPicker = {
  /**
   * Title
   */
  title?: string;

  /**
   * Text
   */
  text?: string;

  /**
   * Label for the options
   */
  label?: string;

  /**
   * Options
   */
  forms: OneOrMany<{
    /**
     * Option text
     */
    text: string;

    /**
     * Form or form picker
     */
    contentId: string;
  }>;
};
