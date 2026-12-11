import preview from "#storybook/preview";
import type { ErrorSummaryExtras, Errors } from "./error-summary";
import id from "./error-summary.ftlh";

type ErrorSummaryArgs = ErrorSummaryExtras & {
  pageId: string;
  errors: Errors;
};

const meta = preview.meta<ErrorSummaryArgs>({
  title: "Partial/Error Summary",
  parameters: {
    server: {
      id,
      params: {
        template: `
        [#import "/cms/partials/error-summary/error-summary.ftlh" as ErrorSummary]
        [@ErrorSummary.render
          errors=errors
          pageId=pageId
          message=message!""
          submitFailed=submitFailed!false
          unlinkedErrors=unlinkedErrors!{} /]
        `,
      },
    },
  },
});

export const messageOnly = meta.story({
  args: {
    pageId: "page-1",
    errors: {},
    message: "The service is unavailable. Try again later.",
  },
});

export const generalFailureMessage = meta.story({
  args: {
    pageId: "page-1",
    errors: {},
    submitFailed: true,
  },
});

export const messageAndFieldErrors = meta.story({
  args: {
    pageId: "page-1",
    errors: {
      email: ["This email address is already registered"],
    },
    message: "We could not register you.",
  },
});

export const errorForUnknownName = meta.story({
  args: {
    pageId: "page-1",
    errors: {},
    unlinkedErrors: {
      orderId: ["The order could not be found"],
    },
  },
});

export const turnstileError = meta.story({
  args: {
    pageId: "page-1",
    errors: {},
    unlinkedErrors: {
      "cf-turnstile-response": ["Confirm that you are not a robot"],
    },
  },
});

export const errorForHiddenField = meta.story({
  args: {
    pageId: "page-1",
    errors: {
      email: ["Fill in your email address"],
    },
    unlinkedErrors: {
      source: ["The source is not known"],
    },
  },
});

export const messageWithMarkup = meta.story({
  args: {
    pageId: "page-1",
    errors: {},
    message: "<b>Try again</b>",
  },
});
