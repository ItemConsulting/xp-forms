import type { Request } from "@enonic-types/core";
import type { FormPageForm } from "/cms/form-fragments";
import type { Errors } from "/cms/partials/error-summary/error-summary";
import type { SubmittedValues } from "/cms/parts/form-view/form-view.freemarker";
import { deleteFromStore, saveToStore } from "/lib/forms/data-store";
import type { AppIntegration, SubmitFailure } from "/lib/forms/extensions";
import { withRedirect } from "/lib/forms/redirect-url";
import { postToIntegration, type Submission, sendFormEvent, validatePages } from "/lib/forms/submission";
import {
  claimSubmission,
  recordFailure,
  recordSuccess,
  releaseSubmission,
  type SubmissionRef,
} from "/lib/forms/submission-outcomes";
import { verifyTurnstile } from "/lib/forms/turnstile";

export type SendOnceParams = {
  req: Request;
  submission: Submission;
  /** The form's integration. A form without one is sent without asking one. */
  integration: AppIntegration | undefined;
  /** The pages to validate the answers against: every page of the form */
  pages: FormPageForm[];
  locale: string;
  /** Whether to verify the Turnstile token, which is done only once the answers are valid */
  checkTurnstile: boolean;
  /** The answers to keep between visits when `post` fails, with the submission id. The submit API keeps none. */
  answersToSave?: SubmittedValues;
};

/** What came of sending the form, whether by this post or by an earlier one with the same submission id */
export type SendResult =
  | { kind: "succeeded"; redirect?: string }
  | { kind: "invalid"; errors: Errors }
  | { kind: "notHuman" }
  | { kind: "failed"; outcome: SubmitFailure };

/** Why the post that holds the claim was not sent to the integration */
type Rejection = Extract<SendResult, { kind: "invalid" | "notHuman" }>;

/** The failure shown when another post of the same submission is still running after the wait */
const STILL_RUNNING: SubmitFailure = { ok: false, status: 500, errors: {}, showGeneralMessage: true };

/**
 * Sends the form once per submission id. The id is claimed first, so a repeat (a double click, the back button, another
 * node) is answered with the first post's outcome, without validation, a Turnstile check, `post` or an event. The post
 * that holds the claim is validated, then checked with Turnstile, and lets the id go if either fails; otherwise it
 * calls `post` and records the outcome for repeats.
 */
export function sendOnce(params: SendOnceParams): SendResult {
  const ref: SubmissionRef = { formId: params.submission.content._id, submissionId: params.submission.submissionId };
  const turn = claimSubmission(ref);

  if (turn.kind === "timeout") {
    return { kind: "failed", outcome: STILL_RUNNING };
  }

  return turn.kind === "claimed" ? sendClaimed(params, ref, turn.claim) : turn;
}

function sendClaimed(params: SendOnceParams, ref: SubmissionRef, claim: string): SendResult {
  const rejection = getRejection(params);

  if (rejection) {
    releaseSubmission(ref, claim);

    return rejection;
  }

  const outcome = params.integration ? postToIntegration(params.req, params.submission, params.integration) : undefined;

  return outcome && !outcome.ok
    ? keepFailure(params, ref, claim, outcome)
    : keepSuccess(params, ref, outcome?.redirect);
}

/** Why the answers cannot be sent: errors in them, or, only once they are valid, a failed Turnstile check */
function getRejection(params: SendOnceParams): Rejection | undefined {
  const errors = validatePages(params.pages, params.submission.values, params.locale);

  if (Object.keys(errors).length > 0) {
    return { kind: "invalid", errors };
  }

  return params.checkTurnstile && !verifyTurnstile(params.req) ? { kind: "notHuman" } : undefined;
}

/**
 * Keeps the answers and records the failure. The answers are saved first: once the failure is recorded, another post
 * can claim the id, succeed and delete them, and a save after that would bring them back with an id that has succeeded.
 */
function keepFailure(params: SendOnceParams, ref: SubmissionRef, claim: string, outcome: SubmitFailure): SendResult {
  if (params.answersToSave) {
    saveToStore(ref.formId, params.answersToSave);
  }

  recordFailure(ref, claim, outcome);

  return { kind: "failed", outcome };
}

/**
 * Records the success, deletes the saved answers and sends the event. The answers are deleted before the event, so a
 * failing event cannot leave answers behind with an id that has succeeded, which a new visit would be answered with
 * the old outcome for.
 */
function keepSuccess(params: SendOnceParams, ref: SubmissionRef, redirect: string | undefined): SendResult {
  recordSuccess(ref, redirect);

  if (params.answersToSave) {
    deleteFromStore(ref.formId);
  }

  sendFormEvent(params.req, params.submission, params.integration);

  return withRedirect({ kind: "succeeded" as const }, redirect);
}
