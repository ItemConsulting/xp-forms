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
  forms: Array<{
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
