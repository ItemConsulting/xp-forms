import preview from "#storybook/preview";
import type { FreemarkerParams } from "./form-view.freemarker";
import id from "./form-view.ftlh";

const meta = preview.meta<FreemarkerParams>({
  title: "Part/Form View",
  parameters: {
    server: {
      id,
    },
  },
});

export const frame = meta.story({
  args: {
    frameId: "myframe",
    pages: [],
    errors: {},
    values: {},
  },
});
