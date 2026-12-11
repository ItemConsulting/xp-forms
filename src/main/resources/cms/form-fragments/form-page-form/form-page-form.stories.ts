import preview from "#storybook/preview";
import type { PageForm } from "./form-page-form.freemarker";
import id from "./form-page-form.ftlh";

const meta = preview.meta<PageForm>({
  title: "Part/Form View",
  parameters: {
    server: {
      id,
    },
  },
});

export const formPage = meta.story({
  args: {
    headingLevelInt: 2,
    title: "Innmeldingsskjema",
    text: "This is some intro text",
    submitButtonText: "Send inn",
    frameId: "frame",
    pageId: "page-1",
    errors: {},
    submissionId: "3f0c8f2e-6a1d-4c39-9d43-2b7f4c1e8a90",
    fullPageSubmit: false,
    spamPreventionConfig: {
      type: "none",
    },
    fields: [
      {
        type: "text",
        id: "input-text-1",
        label: "Navn",
        name: "name",
        autocomplete: "name",
        helpText: "Fullt navn",
        inputmode: "text",
        placeholder: "Skriv inn navnet ditt",
        required: true,
        value: "test",
      },
      {
        type: "textarea",
        id: "input-text-2",
        label: "Kommentar",
        name: "comment",
        placeholder: "Skriv en kommentar",
        required: false,
      },
    ],
  },
});

export const formPageWithError = meta.story({
  args: {
    headingLevelInt: 2,
    title: "Newsletter",
    text: "This is some intro text",
    submitButtonText: "Continue",
    frameId: "frame",
    pageId: "page-1",
    backUrl: "#",
    submissionId: "3f0c8f2e-6a1d-4c39-9d43-2b7f4c1e8a90",
    fullPageSubmit: false,
    spamPreventionConfig: {
      type: "none",
    },
    errors: {
      email: ["Please provide a valid email address", "Please fill in the email field"],
    },
    fields: [
      {
        type: "text",
        id: "page-1-email",
        label: "Email",
        name: "email",
        autocomplete: "email",
        inputmode: "email",
        placeholder: "Skriv inn navnet ditt",
        required: true,
        value: "test",
      },
      {
        type: "textarea",
        id: "page-1-comment",
        label: "Kommentar",
        name: "comment",
        placeholder: "Skriv en kommentar",
        required: false,
      },
    ],
  },
});

// The last form page sends the form when there is no review page. An error for a field on page 1 links to page 1.
export const lastFormPageWithErrorOnEarlierPage = meta.story({
  args: {
    headingLevelInt: 2,
    title: "About your order",
    submitButtonText: "Send",
    frameId: "frame",
    pageId: "page-2",
    backUrl: "?page=1",
    submissionId: "3f0c8f2e-6a1d-4c39-9d43-2b7f4c1e8a90",
    fullPageSubmit: false,
    spamPreventionConfig: {
      type: "none",
    },
    errors: {
      email: ["This email address is already registered"],
    },
    errorLinks: {
      email: "?page=1#page-1-email",
    },
    fields: [
      {
        type: "textarea",
        id: "page-2-comment",
        label: "Comment",
        name: "comment",
        required: false,
      },
    ],
  },
});

/** The page that sends the form, when the form's integration has `post`: the form makes a full page load, not a Turbo visit */
export const lastFormPageWithoutTurbo = lastFormPageWithErrorOnEarlierPage.extend({
  args: {
    fullPageSubmit: true,
  },
});
