import { getErrorLinks, process as processFields } from "/cms/form-fragments/fields/fields";
import { type SubmitFormSettings, toSubmitFormParams } from "/cms/partials/submit-form/submit-form";
import type { SubmittedValues } from "/cms/parts/form-view/form-view.freemarker";
import { forceArray } from "/lib/forms/arrays";
import type { ContentForm } from "/lib/forms/contents";
import type { PageErrors } from "/lib/forms/page-errors";
import { render } from "/lib/freemarker";
import { localize } from "/lib/xp/i18n";
import { pageUrl, processHtml } from "/lib/xp/portal";
import type { FormPageForm as FormPageFormRaw } from ".";
import type { HeadingLevel, PageForm } from "./form-page-form.freemarker";

export type ProcessParams = {
  locale: string;
  partId: string;
  values: SubmittedValues;
  /** The errors linked to fields, the errors without a link, the message and the general failure message */
  pageErrors: PageErrors;
  content: ContentForm;
  pageNumber: number;
  headingLevel: HeadingLevel;
  submitForm: SubmitFormSettings;
  /**
   * The page is shown inside another part (e.g. the form picker). The page's title and text are hidden,
   * and submitting it navigates the whole window, so the next page is shown on the form content itself.
   */
  embedded?: boolean;
};

const view = resolve("form-page-form.ftlh");

export function process(raw: FormPageFormRaw, params: ProcessParams): string {
  const pageId = `${params.partId}-page-${params.pageNumber}`;

  return render<PageForm>(view, {
    ...params.pageErrors,
    frameId: params.embedded ? "_top" : `${params.partId}-frame`,
    pageId,
    title: params.embedded ? undefined : raw.title,
    headingLevelInt: params.headingLevel,
    text: params.embedded
      ? undefined
      : processHtml({
          value: raw.text ?? "",
        }),
    submitButtonText:
      raw.submitButtonText ??
      localize({
        key: "part.formView.submit",
        locale: params.locale,
      }),
    // The last form page sends the form when there is no review page, and errors for fields on earlier pages link there
    errorLinks: isSubmitPage(params.content, params.pageNumber)
      ? getErrorLinks(params.content, params.partId, params.pageNumber)
      : {},
    fields: processFields(raw, pageId, params.values),
    ...toSubmitFormParams(params.submitForm, isSubmitPage(params.content, params.pageNumber)),
    backUrl:
      params.pageNumber > 1
        ? pageUrl({
            path: params.content._path,
            params: {
              page: (params.pageNumber - 1).toString(),
            },
          })
        : undefined,
  });
}

function isSubmitPage(content: ContentForm, pageNumber: number): boolean {
  return (
    content.data.reviewPage?._selected !== "showReviewPage" && pageNumber === forceArray(content.data.pages).length
  );
}
