import { process as processInputCheckboxes } from "/cms/form-fragments/input-checkboxes/input-checkboxes";
import { process as processInputHidden } from "/cms/form-fragments/input-hidden/input-hidden";
import { process as processInputRadioButtons } from "/cms/form-fragments/input-radiobuttons/input-radiobuttons";
import { process as processInputSelect } from "/cms/form-fragments/input-select/input-select";
import { process as processInputText } from "/cms/form-fragments/input-text/input-text";
import { process as processInputTextArea } from "/cms/form-fragments/input-text-area/input-text-area";
import type { SubmittedValues } from "/cms/parts/form-view/form-view.freemarker";
import { forceArray } from "/lib/forms/arrays";
import type { ContentForm } from "/lib/forms/contents";
import { toErrorLinks } from "/lib/forms/error-links";
import { getName } from "/lib/forms/form-utils";
import type { ElementOf } from "/lib/forms/types";
import { notNullOrUndefined } from "/lib/forms/utils";
import { pageUrl } from "/lib/xp/portal";
import type { Fields as RawFields } from ".";
import type { Field } from "./fields.freemarker";

export function process(rawFields: RawFields, pageId: string, values: SubmittedValues): Field[] {
  return forceArray(rawFields.fields)
    .map((field) => getField(field, pageId, values))
    .filter(notNullOrUndefined);
}

export type FieldSummary = {
  id: string;
  label: string;
  name: string;
  /** A hidden field is not an answer from the user */
  hidden: boolean;
};

/**
 * The URL to each field of the form on its form page, by the name of the field, for the links in the error summary.
 * The fields of the page numbered `ownPageNumber` keep the anchor on the page itself.
 */
export function getErrorLinks(content: ContentForm, partId: string, ownPageNumber?: number): Record<string, string> {
  return toErrorLinks(
    forceArray(content.data.pages).map((page, index) => ({
      url: pageUrl({ path: content._path, params: { page: (index + 1).toString() } }),
      fields: getFieldSummaries(page, `${partId}-page-${index + 1}`),
    })),
    ownPageNumber,
  );
}

/** Identifies the fields without rendering them, for pages that only list the answers */
export function getFieldSummaries(rawFields: RawFields, pageId: string): FieldSummary[] {
  return forceArray(rawFields.fields).reduce<FieldSummary[]>((summaries, field) => {
    const raw = getRawField(field);

    if (raw) {
      const name = getName(raw);
      summaries.push({ id: `${pageId}-${name}`, label: raw.label ?? name, name, hidden: field._selected === "hidden" });
    }

    return summaries;
  }, []);
}

function getRawField(field: ElementOf<RawFields["fields"]>): { label?: string; name?: string } | undefined {
  switch (field?._selected) {
    case "input":
      return field.input;
    case "textarea":
      return field.textarea;
    case "select":
      return field.select;
    case "checkboxes":
      return field.checkboxes;
    case "radiobuttons":
      return field.radiobuttons;
    case "hidden":
      return field.hidden;
  }
}

function getField(field: ElementOf<RawFields["fields"]>, pageId: string, values: SubmittedValues): Field | undefined {
  switch (field?._selected) {
    case "input":
      return processInputText(field.input, pageId, getFirstValue(values, field.input));

    case "textarea":
      return processInputTextArea(field.textarea, pageId, getFirstValue(values, field.textarea));

    case "select":
      return processInputSelect(field.select, pageId, getFirstValue(values, field.select));

    case "checkboxes":
      return processInputCheckboxes(field.checkboxes, pageId, values[getName(field.checkboxes)]);

    case "radiobuttons":
      return processInputRadioButtons(field.radiobuttons, pageId, getFirstValue(values, field.radiobuttons));

    case "hidden":
      return processInputHidden(field.hidden, pageId, getFirstValue(values, field.hidden));
  }
}

function getFirstValue(values: SubmittedValues, field: { label?: string; name?: string }): string | undefined {
  const value = values[getName(field)];
  return value && Array.isArray(value) ? value[0] : value;
}
