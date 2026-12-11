import { getErrorLinks, getFieldSummaries } from "/cms/form-fragments/fields/fields";
import type { HeadingLevel } from "/cms/form-fragments/form-page-form/form-page-form.freemarker";
import { type SubmitFormSettings, toSubmitFormParams } from "/cms/partials/submit-form/submit-form";
import type { SubmittedValues } from "/cms/parts/form-view/form-view.freemarker";
import { forceArray } from "/lib/forms/arrays";
import type { ContentForm } from "/lib/forms/contents";
import { normalizeFields, resolveValues } from "/lib/forms/json-schema";
import type { PageErrors } from "/lib/forms/page-errors";
import { render } from "/lib/freemarker";
import { localize } from "/lib/xp/i18n";
import { pageUrl } from "/lib/xp/portal";
import type { FormPageReview as FormPageReviewRaw } from ".";
import type { PageReview } from "./form-page-review.freemarker";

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
  const resolvedValues = resolveValues(params.values, normalizeFields(params.content));

  const pageId = `${params.partId}-page-${params.pageNumber}`;

  // The fields are on the form pages, so the links in the error summary lead to the page that has the field
  const errorLinks = getErrorLinks(params.content, params.partId);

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
    sections: forceArray(params.content.data.pages).map((page) => ({
      title: page.title,
      // Prefixed with this page's id, so the links in the error summary can point to the answers listed here
      fields: getFieldSummaries(page, pageId).map((field) => ({
        id: field.id,
        label: field.label,
        name: field.name,
        hidden: field.hidden,
        values: forceArray(params.values[field.name]),
        valuesResolved: forceArray(resolvedValues[field.name]),
      })),
    })),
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
    errorLinks,
    pageId,
    ...toSubmitFormParams(params.submitForm, !params.isPreviewReviewPage),
  });
}
