import type { Content } from "/lib/xp/portal";
import type { FormPicker as FormPickerRaw, Form as FormRaw } from "/site/content-types";

export type ContentForm = Content<FormRaw, "no.item.forms:form">;
export type ContentFormPicker = Content<FormPickerRaw, "no.item.forms:form-picker">;
