import type { Request, Response } from "@enonic-types/core";
import type { Errors } from "/cms/partials/error-summary/error-summary";
import type { SubmittedValues } from "/cms/parts/form-view/form-view.freemarker";
import { forceArray } from "/lib/forms/arrays";
import type { ContentForm } from "/lib/forms/contents";
import { getFormType, type SubmitFailure } from "/lib/forms/extensions";
import { verify as verifyHoneypot } from "/lib/forms/honeypot";
import { newUuid } from "/lib/forms/java";
import { getLocale } from "/lib/forms/locale";
import { withRedirect } from "/lib/forms/redirect-url";
import { type SendResult, sendOnce } from "/lib/forms/send-once";
import { getSpamPreventionType } from "/lib/forms/spam-prevention";
import { SUBMISSION_ID_FIELD, toSubmissionId, withoutSubmissionId } from "/lib/forms/submission-id";
import { FIELD_TURNSTILE_RESPONSE } from "/lib/forms/turnstile";
import { get as getOne, getSite as getSiteOfContent } from "/lib/xp/content";
import { localize } from "/lib/xp/i18n";
import { getSite, getSiteConfig } from "/lib/xp/portal";

/*
  A frontend that renders the form itself validates each page as the visitor goes, against the JSON
  Schema of the page in Guillotine, and posts here once, when the visitor sends the form. The values of
  every page arrive as form parameters (application/x-www-form-urlencoded). The form's id is the last
  segment of the path, as in ".../_/no.item.forms:submit/<id>", so that no field name can clash with it.

  The values are validated again here, against the schema of every page, before the same "form.submit"
  event as the form-view part is sent. Only a form on the site the API is called on can be sent, and,
  as with the form-view part in live mode, not one with errors for the editor to fix.

  The spam prevention chosen in the site's config applies here too. With Turnstile, the frontend sends
  the token from the widget as "cf-turnstile-response". With the honeypot, the frontend may send the
  field, empty, under its name from the site's config.
*/

export type SubmitResult =
  // The values did not pass validation. The messages are keyed by field name.
  | { status: "invalid"; errors: Errors }
  // The form's integration refused the values in its `post`, or could not take them. `message` is shown to the visitor
  // and `errors` are keyed by field name. With neither from the integration, `message` is a general one.
  | { status: "failed"; message?: string; errors?: Errors }
  // The form has been sent. `redirect` is where the integration's `post` sends the visitor next, exactly as it returned
  // it: a path is relative to the site as XP serves it, and the frontend resolves or maps it.
  | { status: "submitted"; redirect?: string };

export function POST(req: Request<{ params: SubmittedValues }>): Response {
  // A frontend can post the same `_submissionId` again, so a retry is recognised as the same submission
  const submissionId = toSubmissionId(req.params[SUBMISSION_ID_FIELD], newUuid());
  const values = withoutSubmissionId(req.params);
  const formId = getFormIdFromPath(req.path);
  const content = formId ? getOne<ContentForm>({ key: formId }) : null;
  const site = getSite();

  // The site decides the spam prevention, and is sent along in the event, so it has to be the form's
  if (content?.type !== "no.item.forms:form" || !site || getSiteOfContent({ key: content._id })?._id !== site._id) {
    return { status: 404 };
  }

  const locale = getLocale({ content, site });
  const formType = getFormType(content.data.integrationId, content._id);

  // FormValidator found problems with the form when it was saved, which Content Studio shows
  if (!content.valid) {
    throw new Error(`The form ${content._id} is not valid`);
  }

  const spamPreventionType = getSpamPreventionType(getSiteConfig<XP.SiteConfig>());

  // A bot that filled in the honeypot is told that the form was sent, so that it does not try again. Checked first,
  // since it is stateless: a repeat passes it as the first post did.
  if (spamPreventionType === "honeypot" && !verifyHoneypot(req)) {
    return json(200, { status: "submitted" });
  }

  // A repeat of the same submission id is answered with the first post's outcome. Otherwise the values are validated
  // and then, so that a Turnstile token is not used up on values that are sent again, checked with Turnstile.
  const result = sendOnce({
    req,
    submission: { site, content, values, submissionId },
    integration: formType?.integration,
    pages: forceArray(content.data.pages),
    locale,
    checkTurnstile: spamPreventionType === "turnstile",
  });

  return toResponse(result, locale);
}

/** The answer to what came of sending the form */
function toResponse(result: SendResult, locale: string): Response {
  if (result.kind === "invalid") {
    return json(400, { status: "invalid", errors: result.errors });
  }

  if (result.kind === "notHuman") {
    return json(400, {
      status: "invalid",
      errors: {
        [FIELD_TURNSTILE_RESPONSE]: [localize({ key: "part.formView.verify.error.turnstile", locale })],
      },
    });
  }

  if (result.kind === "failed") {
    return json(
      result.outcome.status,
      toFailedResult(result.outcome, localize({ key: "part.formView.submitFailed", locale })),
    );
  }

  return json(200, withRedirect({ status: "submitted" as const }, result.redirect));
}

/** The answer to a failed `post`: its message and errors, or the general message when it gave neither */
function toFailedResult(outcome: SubmitFailure, generalMessage: string): SubmitResult {
  return {
    status: "failed",
    message: outcome.showGeneralMessage ? generalMessage : outcome.message,
    errors: Object.keys(outcome.errors).length > 0 ? outcome.errors : undefined,
  };
}

/** The segment of the path after the API's name, or undefined when there is none */
function getFormIdFromPath(path: string): string | undefined {
  const marker = `/${app.name}:submit/`;
  const index = path.indexOf(marker);
  const formId = index === -1 ? "" : path.substring(index + marker.length).split("/")[0];

  return formId ? decodeURIComponent(formId) : undefined;
}

function json(status: number, body: SubmitResult): Response {
  return {
    status,
    contentType: "application/json",
    headers: {
      "Cache-Control": "no-store",
    },
    body: JSON.stringify(body),
  };
}
