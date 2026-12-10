import { defineMain } from "@itemconsulting/storybook-framework-enonic-xp/node";

export default defineMain({
  typescript: {
    check: false,
  },
  stories: ["../src/**/*.stories.ts"],
  addons: [
    "@storybook/addon-links",
    "@storybook/addon-a11y",
    "@storybook/addon-docs",
    "@storybook/addon-vitest",
  ],
  staticDirs: ["../src/main/resources/assets"],
  framework: {
    name: "@itemconsulting/storybook-framework-enonic-xp",
    options: {},
  },
});
