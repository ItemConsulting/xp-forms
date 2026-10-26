import type { Meta, StoryObj } from "@itemconsulting/xp-storybook-utils";
import type { FreemarkerParams } from "./form-picker.freemarker";
import id from "./form-picker.ftlh";

const meta: Meta<FreemarkerParams> = {
  title: "Part/Form Picker",
  parameters: {
    server: {
      id,
    },
  },
};

export default meta;

export const formPicker: StoryObj<FreemarkerParams> = {
  args: {
    frameId: "form-picker-frame",
    field: {
      type: "radiobuttons",
      id: "form-picker",
      label: "Velg skjema",
      name: "form",
      required: true,
      options: [
        {
          text: "Søknad om parkeringstillatelse",
          value: "soknad-om-parkeringstillatelse",
          checked: true,
        },
        {
          text: "Meld fra om feil",
          value: "meld-fra-om-feil",
        },
      ],
    },
    submitButtonText: "Velg",
  },
};
