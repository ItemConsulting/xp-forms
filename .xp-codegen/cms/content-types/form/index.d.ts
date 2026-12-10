type OneOrMany<T> = Array<T> | T;
export {};

export type Form = {
  /**
   * Form type
   */
  integrationId?: string;

  /**
   * Page
   */
  pages: OneOrMany<import("../../form-fragments/form-page-form").FormPageForm>;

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
        showReviewPage: import("../../form-fragments/form-page-review").FormPageReview;
      }
    | Record<string, never>;

  /**
   * Success page
   */
  successPageSections: import("../../form-fragments/form-page-success").FormPageSuccess;
};
