import { definePreview } from "@itemconsulting/storybook-framework-enonic-xp";
import addonA11y from "@storybook/addon-a11y";
import addonDocs from "@storybook/addon-docs";
import addonLinks from "@storybook/addon-links";
import "@fontsource-variable/inter";
import "@digdir/designsystemet-css/index.css";
import "@digdir/designsystemet-css/theme.css";
import "../src/main/resources/assets/styles/content-studio.css";
import "../src/main/resources/assets/styles/main.css";
import "./preview.css";

export default definePreview({
  addons: [addonA11y(), addonDocs(), addonLinks()],
  decorators: [
    (story) => {
      const root = document.getElementById("storybook-root");
      root?.classList.add("forms");
      return story();
    },
  ],
});
