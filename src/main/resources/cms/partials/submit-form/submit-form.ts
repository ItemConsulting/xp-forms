import type { SpamPreventionConfig } from "/cms/partials/spam-prevention/spam-prevention.freemarker";

/** What every page that is posted needs for its form, the same on each page of a form */
export type SubmitFormSettings = {
  /** The id of the filled-in form, posted back from every page in the hidden input `_submissionId` */
  submissionId: string;
  /** The form's integration has `post`, so the page that sends the form makes a full page load instead of a Turbo visit */
  integrationHasPost: boolean;
  spamPreventionConfig: SpamPreventionConfig;
};

/** The template params of the form of a page, see submit-form.ftlh */
export type SubmitFormParams = {
  spamPreventionConfig: SpamPreventionConfig;
  /** The id of the filled-in form, posted back from every page in the hidden input `_submissionId` */
  submissionId: string;
  /** The post is a full page load, not a Turbo visit, so the browser follows the redirect itself */
  fullPageSubmit: boolean;
};

/** The params of a page's form. Only the page that sends the form, with an integration that has `post`, loads a full page. */
export function toSubmitFormParams(settings: SubmitFormSettings, sendsForm: boolean): SubmitFormParams {
  return {
    spamPreventionConfig: settings.spamPreventionConfig,
    submissionId: settings.submissionId,
    fullPageSubmit: settings.integrationHasPost && sendsForm,
  };
}
