import { forceArray } from "/lib/forms/arrays";
import type { ContentForm } from "/lib/forms/contents";
import { normalizeFields, resolveValues } from "/lib/forms/json-schema";
import type { Errors } from "/lib/forms/types";
import { render } from "/lib/freemarker";
import { localize } from "/lib/xp/i18n";
import { pageUrl } from "/lib/xp/portal";
import { getFields } from "/site/partials/page-form/page-form";
import type { HeadingLevel } from "/site/partials/page-form/page-form.freemarker";
import type { PageReview } from "/site/partials/page-review/page-review.freemarker";
import type { SpamPreventionConfig } from "/site/partials/page-utils/page-utils.freemarker";
import type { SubmittedValues } from "/site/parts/form-view/form-view.freemarker";

export type ProcessParams = {
  locale: string;
  partId: string;
  content: ContentForm;
  values: SubmittedValues;
  errors: Errors;
  isPreviewReviewPage: boolean;
  pageNumber: number;
  headingLevel: HeadingLevel;
  spamPreventionConfig: SpamPreventionConfig;
};

const view = resolve("/site/partials/page-review/page-review.ftlh");

export function process(params: ProcessParams): string {
  const resolvedValues = resolveValues(params.values, normalizeFields(params.content));

  const pageId = `${params.partId}-page-${params.pageNumber}`;

  // The fields are on the form pages, so the links in the error summary lead to the page that has the field
  const errorLinks = forceArray(params.content.data.pages).reduce<Record<string, string>>((links, page, index) => {
    const formPageNumber = index + 1;
    const formPageUrl = pageUrl({
      path: params.content._path,
      params: {
        page: formPageNumber.toString(),
      },
    });

    for (const field of getFields(page.fields, `${params.partId}-page-${formPageNumber}`, params.values)) {
      links[field.name] = `${formPageUrl}#${field.id}`;
    }

    return links;
  }, {});

  return render<PageReview>(view, {
    frameId: `${params.partId}-frame`,
    isPreviewReviewPage: params.isPreviewReviewPage,
    headingLevel: params.headingLevel,
    // The preview has no title, so its sections take the level of the title
    sectionHeadingLevel: params.isPreviewReviewPage ? params.headingLevel : params.headingLevel + 1,
    title:
      params.content.data.reviewPage.showReviewPage?.title ??
      localize({
        key: "part.formView.reviewPageTitle",
        locale: params.locale,
      }),
    sections: forceArray(params.content.data.pages).map((page, index) => ({
      title: page.title,
      fields: getFields(page.fields, `${params.partId}-page${index}`, params.values).map((field) => {
        return {
          id: field.id,
          label: field.type === "hidden" ? field.name : field.label,
          name: field.name,
          hidden: field.type === "hidden",
          values: forceArray(params.values[field.name]),
          valuesResolved: forceArray(resolvedValues[field.name]),
        };
      }),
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
      params.content.data.reviewPage.showReviewPage?.submitButtonText ??
      localize({
        key: "part.formView.reviewPageButtonText",
        locale: params.locale,
      }),
    errors: params.errors,
    errorLinks,
    pageId,
    spamPreventionConfig: params.spamPreventionConfig,
  });
}
