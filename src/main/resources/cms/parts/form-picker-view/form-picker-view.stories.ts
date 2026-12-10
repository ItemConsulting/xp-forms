import type { Meta, StoryObj } from "@storybook/server";
import type { FreemarkerParams } from "./form-picker-view.freemarker";
import id from "./form-picker-view.ftlh";

const meta: Meta<FreemarkerParams> = {
  title: "Part/Form Picker View",
  parameters: {
    server: {
      id,
    },
  },
};

export default meta;

export const formPickerView: StoryObj<FreemarkerParams> = {
  args: {
    headingLevelInt: 2,
    picker: {
      title: "Søknader",
      frameId: "form-picker-view-frame",
      hiddenValues: [],
      field: {
        type: "radiobuttons",
        id: "form-picker-view-form",
        label: "Hva vil du søke om?",
        name: "_form",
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
    },
  },
};

export const formPickerViewH1: StoryObj<FreemarkerParams> = {
  args: {
    ...formPickerView.args,
    headingLevelInt: 1,
  },
};

export const nestedFormPickerView: StoryObj<FreemarkerParams> = {
  args: {
    headingLevelInt: 2,
    picker: {
      title: "Søknader",
      frameId: "form-picker-view-frame",
      hiddenValues: [],
      field: {
        type: "radiobuttons",
        id: "form-picker-view-form",
        label: "Hva gjelder det?",
        name: "_form",
        required: true,
        options: [
          {
            text: "Parkering",
            value: "parkering",
            checked: true,
          },
          {
            text: "Meld fra om feil",
            value: "meld-fra-om-feil",
          },
        ],
      },
      next: {
        frameId: "form-picker-view-frame-1",
        hiddenValues: [{ name: "_form", value: "parkering" }],
        field: {
          type: "radiobuttons",
          id: "form-picker-view-form-1",
          label: "Hvilken parkeringstillatelse?",
          name: "_form-1",
          required: true,
          options: [
            {
              text: "Beboerparkering",
              value: "beboerparkering",
            },
            {
              text: "Parkering for forflytningshemmede",
              value: "parkering-for-forflytningshemmede",
            },
          ],
        },
      },
    },
  },
};
