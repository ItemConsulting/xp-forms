export type Form = import("./form").Form;
export type FormPicker = import("./form-picker").FormPicker;

declare global {
  namespace XP {
    interface ContentTypes {
      "no.item.forms:form": Form;
      "no.item.forms:form-picker": FormPicker;
    }
  }
}
