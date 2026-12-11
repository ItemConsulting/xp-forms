import type { ReviewRow } from "@item-enonic-types/lib-forms";
import { getErrorLinks } from "/cms/form-fragments/fields/fields";
import type { HeadingLevel } from "/cms/form-fragments/form-page-form/form-page-form.freemarker";
import { type SubmitFormSettings, toSubmitFormParams } from "/cms/partials/submit-form/submit-form";
import type { SubmittedValues } from "/cms/parts/form-view/form-view.freemarker";
import type { ContentForm } from "/lib/forms/contents";
import type { PageErrors } from "/lib/forms/page-errors";
import {
  getListedRows,
  type ListedRow,
  type PageRow,
  toGroups,
  toListingParams,
  toResolvedPageRows,
} from "/lib/forms/review-listing";
import { render } from "/lib/freemarker";
import { localize } from "/lib/xp/i18n";
import { pageUrl } from "/lib/xp/portal";
import type { FormPageReview as FormPageReviewRaw } from ".";
import type { PageReview, PostedField, Section } from "./form-page-review.freemarker";

export type ProcessParams = {
  locale: string;
  partId: string;
  content: ContentForm;
  values: SubmittedValues;
  /** The errors linked to fields, the errors without a link, the message and the general failure message */
  pageErrors: PageErrors;
  isPreviewReviewPage: boolean;
  pageNumber: number;
  headingLevel: HeadingLevel;
  submitForm: SubmitFormSettings;
};

const view = resolve("form-page-review.ftlh");

export function process(raw: FormPageReviewRaw | undefined, params: ProcessParams): string {
  const listing = toListingParams(params.content, params.values, params.locale);
  const pageRows = toResolvedPageRows(listing);
  const pageId = `${params.partId}-page-${params.pageNumber}`;

  return render<PageReview>(view, {
    ...params.pageErrors,
    frameId: `${params.partId}-frame`,
    isPreviewReviewPage: params.isPreviewReviewPage,
    headingLevelInt: params.headingLevel,
    // The preview has no title, so its sections take the level of the title
    sectionHeadingLevelInt: params.isPreviewReviewPage ? params.headingLevel : params.headingLevel + 1,
    title:
      raw?.title ??
      localize({
        key: "part.formView.reviewPageTitle",
        locale: params.locale,
      }),
    sections: toReviewSections(getListedRows(listing, pageRows), pageId),
    postedFields: toPostedFields(pageRows),
    backUrl: pageUrl({
      path: params.content._path,
      params: {
        page: (params.pageNumber - 1).toString(),
      },
    }),
    editUrl: pageUrl({
      path: params.content._path,
      params: {
        page: "1",
      },
    }),
    submitButtonText:
      raw?.submitButtonText ??
      localize({
        key: "part.formView.reviewPageButtonText",
        locale: params.locale,
      }),
    // The fields are on the form pages, so the links in the error summary lead to the page that has the field
    errorLinks: getErrorLinks(params.content, params.partId),
    pageId,
    ...toSubmitFormParams(params.submitForm, !params.isPreviewReviewPage),
  });
}

/** The hidden inputs that post the answers: every field's raw values, whatever the listing shows */
export function toPostedFields(rows: PageRow[]): PostedField[] {
  return rows.map((row) => ({ name: row.name, values: row.values }));
}

/**
 * The listed rows nested into the template's sections, each row with the id of its term. Neighbouring rows with the
 * same key share a heading, titled by the section of the first of them.
 */
export function toReviewSections(listed: ListedRow[], pageId: string): Section[] {
  const ids = toRowIds(
    listed.map((item) => item.row),
    pageId,
  );

  return toGroups(
    listed.map(({ row, key }, index) => ({
      key,
      title: row.section,
      item: { id: ids[index], label: row.label, texts: row.texts },
    })),
  ).map((group) => ({ title: group.title, fields: group.items }));
}

/**
 * The id of each row's term, prefixed with the review page's id: from the row's name when no other listed row has it,
 * and from its position otherwise, so that the ids stay unique for rows without a name and rows with the same name
 */
export function toRowIds(rows: ReviewRow[], pageId: string): string[] {
  return rows.map((row, index) =>
    row.name && rows.filter((other) => other.name === row.name).length === 1
      ? `${pageId}-${row.name}`
      : `${pageId}-row-${index}`,
  );
}
