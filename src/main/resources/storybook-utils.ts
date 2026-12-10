import type { InputType } from "storybook/internal/types";

export const controlInputMode: InputType = {
  name: "Input mode",
  options: ["none", "text", "decimal", "numeric", "tel", "search", "email", "url"],
  control: {
    type: "inline-radio",
    labels: {
      none: "None",
      text: "Text",
      decimal: "Decimal",
      numeric: "Numeric",
      tel: "Tel",
      search: "Search",
      email: "Email",
      url: "Url",
    },
  },
};

export const controlAutocomplete: InputType = {
  name: "Autocomplete",
  options: [
    "off",
    "on",
    "name",
    "honorific-prefix",
    "given-name",
    "additional-name",
    "family-name",
    "honorific-suffix",
    "nickname",
    "email",
    "username",
    "organization-title",
    "organization",
    "street-address",
    "address-level4",
    "address-level3",
    "address-level2",
    "address-level1",
    "country",
    "country-name",
    "postal-code",
    "bday",
    "bday-day",
    "bday-month",
    "bday-year",
    "sex",
    "tel",
    "url",
  ],
  control: {
    type: "select",
    labels: {
      off: "Off",
      on: "On",
      name: "Name",
      "honorific-prefix": "Honorific-prefix",
      "given-name": "Given-name",
      "additional-name": "Additional-name",
      "family-name": "Family-name",
      "honorific-suffix": "Honorific-suffix",
      nickname: "Nickname",
      email: "Email",
      username: "Username",
      "organization-title": "Organization-title",
      organization: "Organization",
      "street-address": "Street-address",
      "address-level4": "Address-level4",
      "address-level3": "Address-level3",
      "address-level2": "Address-level2",
      "address-level1": "Address-level1",
      country: "Country",
      "country-name": "Country-name",
      "postal-code": "Postal-code",
      bday: "Birthday",
      "bday-day": "Birthday-day",
      "bday-month": "Birthday-month",
      "bday-year": "Birthday-year",
      sex: "Sex",
      tel: "Tel",
    },
  },
};

/**
 * Args for a story that renders a field through an inline template. The template sets the field's
 * `type`, `id`, `name` and `value` itself, and turns `errorText` into the field's error.
 */
export type FieldStoryArgs<Field> = Omit<Field, "type" | "id" | "name" | "value"> & { errorText?: string };
