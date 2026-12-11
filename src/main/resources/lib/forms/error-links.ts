/** A form page: its URL, and the name and element id of each of its fields */
export type FormPageFields = {
  url: string;
  fields: Array<{ name: string; id: string }>;
};

/**
 * The URL to each field on its form page, by the name of the field, for the links in the error summary. The fields of
 * the page numbered `ownPageNumber` are left out, so they keep the anchor to the field on the page itself.
 */
export function toErrorLinks(pages: FormPageFields[], ownPageNumber?: number): Record<string, string> {
  return pages.reduce<Record<string, string>>(
    (links, page, index) =>
      index + 1 === ownPageNumber
        ? links
        : page.fields.reduce((pageLinks, field) => ({ ...pageLinks, [field.name]: `${page.url}#${field.id}` }), links),
    {},
  );
}
