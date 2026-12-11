import type { ReviewInput, ReviewRow } from "@item-enonic-types/lib-forms";
import type { FormPageForm } from "/cms/form-fragments";
import { getFieldSummaries } from "/cms/form-fragments/fields/fields";
import type { SubmittedValues } from "/cms/parts/form-view/form-view.freemarker";
import { forceArray } from "/lib/forms/arrays";
import type { ContentForm } from "/lib/forms/contents";
import { getReviewRows } from "/lib/forms/extensions";
import { type FormFieldNormalized, normalizeFields, resolveValues } from "/lib/forms/json-schema";
import { toSubmitParams } from "/lib/forms/submission";

/*
  The answers as the review page and the review API list them. Every field becomes a row, the rows of the fields the
  user saw go to the form type's `review`, and what it returns (or else the visible rows) is listed under headings.
  Grouping is the last step, done by each caller with `toGroups` on the items it lists.
*/

/** A row of the default listing: one field of the form, with the page it is on and whether it is hidden */
export type PageRow = Required<ReviewRow> & {
  /** The index of the field's form page, which the default listing groups by */
  pageIndex: number;
  /** A hidden field is not listed among the answers, but its value is still posted */
  hidden: boolean;
};

/** A row to list, with the key of the heading it is listed under: neighbouring rows with the same key share one */
export type ListedRow = {
  row: ReviewRow;
  key: string;
};

/** What the listing is made from: the form, the submitted values, the form's locale and its normalized fields */
export type ListingParams = {
  content: ContentForm;
  values: SubmittedValues;
  locale: string;
  fields: FormFieldNormalized[];
};

/** An item to group, with the key of its group and the title the group gets when the item is its first */
export type GroupItem<T> = {
  key: string;
  title: string;
  item: T;
};

/** A run of neighbouring items with the same key, under one title */
export type Group<T> = {
  title: string;
  items: T[];
};

/** One answer as the review API lists it */
export type ListingRow = {
  name?: string;
  label: string;
  texts: string[];
};

/** The answer of the review API: the sections in display order, each with its rows */
export type ReviewListing = {
  sections: ListingSection[];
};

/** A section of the review API's answer: its heading's title, empty for none, and its rows */
export type ListingSection = {
  title: string;
  rows: ListingRow[];
};

/** What the listing of a form is made from, with the form's fields normalized */
export function toListingParams(content: ContentForm, values: SubmittedValues, locale: string): ListingParams {
  return { content, values, locale, fields: normalizeFields(content) };
}

/**
 * Every field of the form as a row, in form order, hidden fields included: its page's title as its section, its raw
 * values, and the texts shown for them (the option texts of a choice field)
 */
export function toPageRows(pages: FormPageForm[], values: SubmittedValues, resolvedValues: SubmittedValues): PageRow[] {
  return pages.reduce<PageRow[]>(
    (rows, page, pageIndex) =>
      rows.concat(
        getFieldSummaries(page, "").map((field) => ({
          section: page.title,
          name: field.name,
          label: field.label,
          values: forceArray(values[field.name]),
          // An option that is no longer on the form has no text
          texts: forceArray(resolvedValues[field.name]).map((text) => text ?? ""),
          pageIndex,
          hidden: field.hidden,
        })),
      ),
    [],
  );
}

/** Every field of the form as a row, with the submitted values resolved to the texts shown for them */
export function toResolvedPageRows(params: ListingParams): PageRow[] {
  return toPageRows(forceArray(params.content.data.pages), params.values, resolveValues(params.values, params.fields));
}

/** The rows of the fields the user saw */
export function toVisibleRows(rows: PageRow[]): PageRow[] {
  return rows.filter((row) => !row.hidden);
}

/** The rows as an integration's `review` gets them */
export function toInputRows(rows: PageRow[]): ReviewRow[] {
  return rows.map((row) => ({
    section: row.section,
    name: row.name,
    label: row.label,
    values: row.values,
    texts: row.texts,
  }));
}

/**
 * What to list: the rows the form type's `review` returns for the rows of the fields the user saw, or else those rows.
 * Calls the form type.
 */
export function getListedRows(params: ListingParams, pageRows: PageRow[]): ListedRow[] {
  const visibleRows = toVisibleRows(pageRows);

  return toListedRows(
    visibleRows,
    getReviewRows(params.content.data.integrationId, params.content._id, toReviewInput(params, visibleRows)),
  );
}

/** What the form type's `review` gets: the visible rows, the values of every field (hidden ones too), locale and id */
export function toReviewInput(params: ListingParams, visibleRows: PageRow[]): ReviewInput {
  return {
    rows: toInputRows(visibleRows),
    values: toSubmitParams(params.values, params.fields),
    locale: params.locale,
    formId: params.content._id,
  };
}

/**
 * What to list: the rows `review` returned, under a heading for each run of rows with the same section, or else the
 * visible rows under a heading for each page, so that two pages with the same title keep a heading each
 */
export function toListedRows(visibleRows: PageRow[], reviewRows: ReviewRow[] | undefined): ListedRow[] {
  return reviewRows
    ? reviewRows.map((row) => ({ row, key: row.section }))
    : visibleRows.map((row) => ({ row, key: String(row.pageIndex) }));
}

/**
 * The items nested into groups: neighbouring items with the same key share a group, titled by the first of them. A
 * group exists only for a run of at least one item.
 */
export function toGroups<T>(items: GroupItem<T>[]): Group<T>[] {
  return items
    .reduce<{ key: string; group: Group<T> }[]>((runs, { key, title, item }) => {
      const last = runs[runs.length - 1];

      return last && last.key === key
        ? runs
            .slice(0, -1)
            .concat([{ key, group: { title: last.group.title, items: last.group.items.concat([item]) } }])
        : runs.concat([{ key, group: { title, items: [item] } }]);
    }, [])
    .map((run) => run.group);
}

/** The listed rows as the review API answers with them: in sections, each row with its name, label and texts */
export function toReviewListing(listed: ListedRow[]): ReviewListing {
  return {
    sections: toGroups(listed.map(({ row, key }) => ({ key, title: row.section, item: toListingRow(row) }))).map(
      (group) => ({ title: group.title, rows: group.items }),
    ),
  };
}

/** A row without its raw values, and without a name when it has none (a row from `review` may give it as null) */
function toListingRow(row: ReviewRow): ListingRow {
  return row.name ? { name: row.name, label: row.label, texts: row.texts } : { label: row.label, texts: row.texts };
}
