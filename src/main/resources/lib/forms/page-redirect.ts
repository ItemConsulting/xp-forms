/** What decides whether a GET of a form page must start the form again */
export type PageRedirectParams = {
  method: string;
  /** The request's mode: Content Studio's edit mode shows every page, so it never redirects */
  mode: string;
  /** The form is shown in another part, such as the form picker, which always shows the first page */
  embedded: boolean;
  /** The page shown: 0 or below for the read-only preview, then the form pages, the review page and the success page */
  pageNumber: number;
  /** The number of pages, the success page included */
  totalPages: number;
  hasSavedAnswers: boolean;
};

/**
 * Whether a GET of a form page numbered above 1, or of the review page, must redirect to page 1, because there are no
 * saved answers: after a successful submission they are deleted, so Back from the success page starts the form again
 * instead of showing an empty later page. Page 1 never redirects, whatever the part's "First page" setting, since the
 * read-only preview's edit link goes there before anything is saved. The success page and the preview do not either.
 */
export function shouldRedirectToFirstPage({
  method,
  mode,
  embedded,
  pageNumber,
  totalPages,
  hasSavedAnswers,
}: PageRedirectParams): boolean {
  const isLaterPage = pageNumber > 1 && pageNumber < totalPages;

  return method === "GET" && mode !== "edit" && !embedded && isLaterPage && !hasSavedAnswers;
}
