import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  type OutcomeRecord,
  type StoredFailure,
  toClaim,
  toClaimedRecord,
  toFailedRecord,
  toReleasedRecord,
  toStoredFailure,
  toSucceededRecord,
  toWaitResult,
  toWriteBackSeconds,
} from "/lib/forms/submission-outcomes";

const NOW = 1_800_000_000_000;
const SECOND = 1000;
const DEADLINE = NOW + 10 * SECOND;

const failure: StoredFailure = {
  ok: false,
  status: 409,
  message: "Already registered",
  errors: {},
  showGeneralMessage: false,
};

/** The record a claim leaves and what the claiming post learns from it */
function claim(existing: OutcomeRecord | null, id: string, now = NOW) {
  const record = toClaimedRecord(existing, id, now);

  return { record, found: toClaim(record, id) };
}

describe("claim", () => {
  it("claims an id without a record", () => {
    const { record, found } = claim(null, "a");

    assert.deepEqual(record, { state: "pending", since: NOW, claim: "a", expires: NOW + 120 * SECOND });
    assert.deepEqual(found, { kind: "claimed", claim: "a" });
  });

  it("leaves a fresh pending record to the post that claimed it", () => {
    const first = claim(null, "a").record;
    const { record, found } = claim(first, "b", NOW + 2 * SECOND);

    assert.equal(record, first);
    assert.deepEqual(found, { kind: "pending" });
  });

  it("claims a stale pending record (61 s)", () => {
    const first = claim(null, "a").record;
    const { found } = claim(first, "b", NOW + 61 * SECOND);

    assert.deepEqual(found, { kind: "claimed", claim: "b" });
  });

  it("claims a failed record again", () => {
    const failed = toFailedRecord(claim(null, "a").record, "a", failure, NOW);
    const { found } = claim(failed, "b");

    assert.deepEqual(found, { kind: "claimed", claim: "b" });
  });

  it("finds a success with its redirect", () => {
    const { record, found } = claim(toSucceededRecord("https://pay.example.com/1", NOW), "b");

    assert.equal(record.state, "succeeded");
    assert.deepEqual(found, { kind: "succeeded", redirect: "https://pay.example.com/1" });
  });

  it("finds a success without a redirect", () => {
    assert.deepEqual(claim(toSucceededRecord(undefined, NOW), "b").found, { kind: "succeeded" });
  });

  it("keeps the 24 hours of a succeeded record it finds, by writing it back with the time it has left", () => {
    const succeeded = toSucceededRecord(undefined, NOW);
    const { record } = claim(succeeded, "b", NOW + 3600 * SECOND);

    assert.equal(toWriteBackSeconds(record, NOW + 3600 * SECOND), 23 * 3600);
  });

  it("writes back no other record", () => {
    assert.equal(toWriteBackSeconds(claim(null, "a").record, NOW), undefined);
    assert.equal(toWriteBackSeconds(toFailedRecord(claim(null, "a").record, "a", failure, NOW), NOW), undefined);
    assert.equal(toWriteBackSeconds(null, NOW), undefined);
  });
});

describe("release and failure", () => {
  it("deletes the record of its own claim on release", () => {
    assert.equal(toReleasedRecord(claim(null, "a").record, "a"), null);
  });

  it("records the failure of its own claim", () => {
    assert.deepEqual(toFailedRecord(claim(null, "a").record, "a", failure, NOW), {
      state: "failed",
      outcome: failure,
      expires: NOW + 120 * SECOND,
    });
  });

  it("leaves the record alone when its claim was taken over", () => {
    const takenOver = claim(claim(null, "a").record, "b", NOW + 61 * SECOND).record;

    assert.equal(toReleasedRecord(takenOver, "a"), takenOver);
    assert.equal(toFailedRecord(takenOver, "a", failure, NOW + 62 * SECOND), takenOver);
  });

  it("leaves a success alone", () => {
    const succeeded = toSucceededRecord(undefined, NOW);

    assert.equal(toReleasedRecord(succeeded, "a"), succeeded);
    assert.equal(toFailedRecord(succeeded, "a", failure, NOW), succeeded);
  });

  it("keeps the success of a post whose claim was taken over", () => {
    const takenOver = claim(claim(null, "a").record, "b", NOW + 61 * SECOND).record;
    // recordSuccess writes whatever the record holds
    const succeeded = toSucceededRecord("/done", NOW + 70 * SECOND);

    assert.equal(takenOver.state, "pending");
    assert.equal(toReleasedRecord(succeeded, "b"), succeeded);
    assert.equal(toFailedRecord(succeeded, "b", failure, NOW + 71 * SECOND), succeeded);
  });

  it("stores a failure without its problem", () => {
    assert.deepEqual(toStoredFailure({ ...failure, problem: "status 9000" }), failure);
  });
});

describe("waiting", () => {
  it("keeps waiting on a fresh pending record", () => {
    assert.deepEqual(toWaitResult(claim(null, "a").record, NOW + SECOND, DEADLINE), { kind: "waiting" });
  });

  it("sees the first submission's success", () => {
    assert.deepEqual(toWaitResult(toSucceededRecord("/done", NOW), NOW + SECOND, DEADLINE), {
      kind: "succeeded",
      redirect: "/done",
    });
  });

  it("sees the first submission's failure", () => {
    const failed = toFailedRecord(claim(null, "a").record, "a", failure, NOW);

    assert.deepEqual(toWaitResult(failed, NOW + SECOND, DEADLINE), { kind: "failed", outcome: failure });
  });

  it("sees a release", () => {
    assert.deepEqual(toWaitResult(null, NOW + SECOND, DEADLINE), { kind: "released" });
  });

  it("sees a pending record going stale as a release, and then claims it", () => {
    const first = claim(null, "a").record;

    assert.deepEqual(toWaitResult(first, NOW + 61 * SECOND, NOW + 70 * SECOND), { kind: "released" });
    assert.deepEqual(claim(first, "b", NOW + 61 * SECOND).found, { kind: "claimed", claim: "b" });
  });

  it("times out on a pending record at the deadline", () => {
    assert.deepEqual(toWaitResult(claim(null, "a").record, DEADLINE, DEADLINE), { kind: "timeout" });
  });

  it("does not overwrite the success that follows a pending record a claim found", () => {
    const first = claim(null, "a").record;

    assert.deepEqual(claim(first, "b", NOW + SECOND).found, { kind: "pending" });

    const succeeded = toSucceededRecord(undefined, NOW + 2 * SECOND);

    assert.deepEqual(toWaitResult(succeeded, NOW + 2 * SECOND, DEADLINE), { kind: "succeeded" });
    assert.equal(claim(succeeded, "c", NOW + 3 * SECOND).record, succeeded);
  });

  it("replays the success to a later retry, after a wait that timed out", () => {
    const first = claim(null, "a").record;

    assert.deepEqual(toWaitResult(first, DEADLINE, DEADLINE), { kind: "timeout" });

    const succeeded = toSucceededRecord("https://pay.example.com/1", NOW + 15 * SECOND);

    assert.deepEqual(claim(succeeded, "c", NOW + 20 * SECOND).found, {
      kind: "succeeded",
      redirect: "https://pay.example.com/1",
    });
  });
});
