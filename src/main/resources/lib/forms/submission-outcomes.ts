import type { SubmitFailure } from "/lib/forms/extensions";
import { newUuid, sleep } from "/lib/forms/java";
import { withRedirect } from "/lib/forms/redirect-url";
import { getMap } from "/lib/xp/grid";

/*
  The outcome of each submission id, kept in the grid so a repeat of the same submission (a double click, the back
  button, a second node) is answered with the first one's outcome instead of calling `post` again. See
  openspec/changes/archive/2026-12-11-add-integration-redirect/design.md, "Each submission id is handled once".

  The records have their own map, apart from the saved answers.
*/

const outcomes = getMap<Record<string, string>>("no.item.forms.submissions");

/** A `pending` record older than this was left behind by a node that died, or a `post` that runs too long */
export const STALE_PENDING_MS = 60 * 1000;

/** How long every record but `succeeded` is kept */
const SHORT_TTL_SECONDS = 120;

/** How long a `succeeded` record is kept */
const SUCCEEDED_TTL_SECONDS = 24 * 60 * 60;

const POLL_MS = 200;

const WAIT_MS = 10 * 1000;

/** A failure as it is replayed to a repeat. The problem has been logged by the post that met it. */
export type StoredFailure = Omit<SubmitFailure, "problem">;

/** Which submission a record is for: a submission id of a form */
export type SubmissionRef = { formId: string; submissionId: string };

export type OutcomeRecord =
  | { state: "pending"; since: number; claim: string; expires: number }
  | { state: "succeeded"; redirect?: string; expires: number }
  | { state: "failed"; outcome: StoredFailure; expires: number };

type Succeeded = { kind: "succeeded"; redirect?: string };

type Claimed = { kind: "claimed"; claim: string };

/** Another post's outcome, which a repeat is answered with */
export type Replay = Succeeded | { kind: "failed"; outcome: StoredFailure };

/** What a claim found: the id is now this post's to submit, another post is submitting it, or it has been sent */
export type Claim = Claimed | { kind: "pending" } | Succeeded;

/** What a post that found another post's claim learns while it waits */
export type WaitResult = Replay | { kind: "released" } | { kind: "waiting" } | { kind: "timeout" };

/** What becomes of a post of the submitting page: submit it, answer with another post's outcome, or give up waiting */
export type SubmitTurn = Claimed | Replay | { kind: "timeout" };

/* ---------- Pure decisions ---------- */

/**
 * The record a claim leaves: a new `pending` with the post's own claim when there is no record, a stale `pending` or a
 * `failed` one, and otherwise the record as it is.
 */
export function toClaimedRecord(existing: OutcomeRecord | null, claim: string, now: number): OutcomeRecord {
  const isFree =
    existing === null ||
    existing.state === "failed" ||
    (existing.state === "pending" && now - existing.since > STALE_PENDING_MS);

  return isFree ? { state: "pending", since: now, claim, expires: now + SHORT_TTL_SECONDS * 1000 } : existing;
}

/** What a claim found, from the record it left. A post knows it won when the record has its own claim. */
export function toClaim(record: OutcomeRecord, claim: string): Claim {
  if (record.state === "succeeded") {
    return withRedirect({ kind: "succeeded" as const }, record.redirect);
  }

  return record.state === "pending" && record.claim === claim ? { kind: "claimed", claim } : { kind: "pending" };
}

/** The record a release leaves: none when it is still this post's `pending` claim, and otherwise the record as it is */
export function toReleasedRecord(existing: OutcomeRecord | null, claim: string): OutcomeRecord | null {
  return isOwnClaim(existing, claim) ? null : existing;
}

/** The record a failure leaves: `failed` when it is still this post's `pending` claim, and otherwise the record as it is */
export function toFailedRecord(
  existing: OutcomeRecord | null,
  claim: string,
  outcome: StoredFailure,
  now: number,
): OutcomeRecord | null {
  return isOwnClaim(existing, claim) ? { state: "failed", outcome, expires: now + SHORT_TTL_SECONDS * 1000 } : existing;
}

/** The record of a success, which replaces whatever the record holds, since a success must never be forgotten */
export function toSucceededRecord(redirect: string | undefined, now: number): OutcomeRecord {
  return withRedirect({ state: "succeeded" as const, expires: now + SUCCEEDED_TTL_SECONDS * 1000 }, redirect);
}

/**
 * The TTL to write a record back with, after a call that left it unchanged gave it the short TTL: only a `succeeded`
 * record is written back, with the time it has left. Writing back any other could overwrite what another post wrote
 * in between.
 */
export function toWriteBackSeconds(record: OutcomeRecord | null, now: number): number | undefined {
  return record?.state === "succeeded" ? Math.max(1, Math.ceil((record.expires - now) / 1000)) : undefined;
}

/** What a waiting post learns from the record, and whether its time is up */
export function toWaitResult(record: OutcomeRecord | null, now: number, deadline: number): WaitResult {
  if (record === null || (record.state === "pending" && now - record.since > STALE_PENDING_MS)) {
    return { kind: "released" };
  }

  if (record.state === "succeeded") {
    return withRedirect({ kind: "succeeded" as const }, record.redirect);
  }

  if (record.state === "failed") {
    return { kind: "failed", outcome: record.outcome };
  }

  return now >= deadline ? { kind: "timeout" } : { kind: "waiting" };
}

/** The failure to store, without the problem, which has been logged */
export function toStoredFailure(failure: SubmitFailure): StoredFailure {
  return {
    ok: false,
    status: failure.status,
    message: failure.message,
    errors: failure.errors,
    showGeneralMessage: failure.showGeneralMessage,
  };
}

function isOwnClaim(record: OutcomeRecord | null, claim: string): boolean {
  return record !== null && record.state === "pending" && record.claim === claim;
}

/* ---------- Grid ---------- */

/** Whether the submission has been sent: a post of a page that does not submit then gets a new id */
export function isSucceeded(ref: SubmissionRef): boolean {
  return readRecord(toKey(ref))?.state === "succeeded";
}

/**
 * Claims the submission id for this post of the submitting page. A post that finds another post's claim waits for its
 * outcome, and claims the id itself when that post lets it go.
 */
export function claimSubmission(ref: SubmissionRef): SubmitTurn {
  return takeTurn(toKey(ref), Date.now() + WAIT_MS);
}

/** Lets the id go after this post failed validation or the Turnstile check, so nothing is stored for it */
export function releaseSubmission(ref: SubmissionRef, claim: string): void {
  modifyRecord(toKey(ref), (existing) => toReleasedRecord(existing, claim));
}

/** Stores the success, for 24 hours, so repeats are answered with it */
export function recordSuccess(ref: SubmissionRef, redirect: string | undefined): void {
  outcomes.set({
    key: toKey(ref),
    value: JSON.stringify(toSucceededRecord(redirect, Date.now())),
    ttlSeconds: SUCCEEDED_TTL_SECONDS,
  });
}

/** Stores the failure for repeats already waiting. A later post claims the id and calls `post` again. */
export function recordFailure(ref: SubmissionRef, claim: string, failure: SubmitFailure): void {
  modifyRecord(toKey(ref), (existing) => toFailedRecord(existing, claim, toStoredFailure(failure), Date.now()));
}

function takeTurn(key: string, deadline: number): SubmitTurn {
  const claim = newUuid();
  const found = toClaim(
    modifyRecord(key, (existing) => toClaimedRecord(existing, claim, Date.now())) as OutcomeRecord,
    claim,
  );

  return found.kind === "pending" ? waitForTurn(key, deadline) : found;
}

function waitForTurn(key: string, deadline: number): SubmitTurn {
  const result = toWaitResult(readRecord(key), Date.now(), deadline);

  if (result.kind === "released") {
    return takeTurn(key, deadline);
  }

  if (result.kind === "waiting") {
    sleep(POLL_MS);

    return waitForTurn(key, deadline);
  }

  return result;
}

/**
 * Changes the record atomically, with the short TTL, which applies to whatever record the call leaves; so a
 * `succeeded` record it leaves is written back with the time it has left.
 */
function modifyRecord(
  key: string,
  toRecord: (existing: OutcomeRecord | null) => OutcomeRecord | null,
): OutcomeRecord | null {
  const stored = parseRecord(
    outcomes.modify({
      key,
      func: (value) => {
        const record = toRecord(parseRecord(value));

        return record === null ? null : JSON.stringify(record);
      },
      ttlSeconds: SHORT_TTL_SECONDS,
    }),
  );
  const writeBackSeconds = toWriteBackSeconds(stored, Date.now());

  if (writeBackSeconds !== undefined) {
    outcomes.set({ key, value: JSON.stringify(stored), ttlSeconds: writeBackSeconds });
  }

  return stored;
}

function readRecord(key: string): OutcomeRecord | null {
  return parseRecord(outcomes.get(key));
}

function parseRecord(value: unknown): OutcomeRecord | null {
  return typeof value === "string" ? (JSON.parse(value) as OutcomeRecord) : null;
}

function toKey(ref: SubmissionRef): string {
  return `submission:${ref.formId}:${ref.submissionId}`;
}
