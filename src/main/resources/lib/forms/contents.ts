import type { Content } from "/lib/xp/portal";
import type { Form as FormRaw } from "/cms/content-types";
import type { FormPicker as FormPickerRaw } from "/site/content-types";

export type ContentForm = Content<FormRaw, "no.item.forms:form">;
export type ContentFormPicker = Content<FormPickerRaw, "no.item.forms:form-picker">;
