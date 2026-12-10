type OneOrMany<T> = Array<T> | T;
export {};

export type Options = {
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
};
