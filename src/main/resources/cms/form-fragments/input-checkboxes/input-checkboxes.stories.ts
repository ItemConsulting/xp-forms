import preview from "#storybook/preview";
import type { FieldStoryArgs } from "../../../storybook-utils";
import type { InputCheckboxes } from "./input-checkboxes.freemarker";
import id from "./input-checkboxes.ftlh";

const meta = preview.meta<FieldStoryArgs<InputCheckboxes>>({
  title: "Field/Checkboxes",
  parameters: {
    server: {
      id,
      params: {
        template: `
        [#import "${id}" as Checkboxes]
        [@Checkboxes.render field={
          "type": "checkboxes",
          "id": "input-1",
          "label": label,
          "name": "fruits",
          "helpText": helpText,
          "options": options,
          "required": required
        } errors=errorText?has_content?then({ "fruits": [errorText] }, {}) /]
        `,
      },
    },
  },
});

export const checkboxes = meta.story({
  args: {
    label: "Frukt",
    helpText: "Velg frukten du vil ha til lunsj",
    options: [
      {
        text: "Pære",
        value: "pear",
        checked: true,
      },
      {
        text: "Banan",
        value: "banana",
      },
      {
        text: "Appelsin",
        value: "apple",
      },
      {
        text: "Melon",
        value: "melon",
      },
    ],
    required: false,
  },
});

export const withError = meta.story({
  args: {
    label: "Frukt",
    helpText: "Velg frukten du vil ha til lunsj",
    options: [
      {
        text: "Pære",
        value: "pear",
      },
      {
        text: "Banan",
        value: "banana",
      },
      {
        text: "Appelsin",
        value: "apple",
      },
      {
        text: "Melon",
        value: "melon",
      },
    ],
    errorText: "Du må velge minst ett alternativ",
    required: true,
  },
});

export const singleRequired = meta.story({
  args: {
    label: "Samtykke",
    helpText: "Vi trenger ditt samtykke for å behandle henvendelsen",
    options: [
      {
        text: "Jeg samtykker til at opplysningene lagres",
        value: "consent",
      },
    ],
    required: true,
  },
});
