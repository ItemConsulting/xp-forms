import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { toPageErrors, toPageStatus } from "/lib/forms/page-errors";

const visible = ["name", "email"];

describe("toPageErrors", () => {
  it("links validation errors for visible fields", () => {
    assert.deepEqual(toPageErrors({ email: ["Fill in your email"] }, undefined, visible), {
      errors: { email: ["Fill in your email"] },
      unlinkedErrors: {},
      message: undefined,
      submitFailed: false,
      turnstileFailed: false,
    });
  });

  it("marks a failed Turnstile check, which the template words", () => {
    assert.deepEqual(toPageErrors({}, undefined, visible, true), {
      errors: {},
      unlinkedErrors: {},
      message: undefined,
      submitFailed: false,
      turnstileFailed: true,
    });
  });

  it("splits the errors of a failed post into linked ones and ones for a hidden field or an unknown name", () => {
    const outcome = {
      ok: false as const,
      status: 400,
      errors: { email: ["Already registered"], source: ["Unknown source"], orderId: ["Not found"] },
      showGeneralMessage: false,
    };

    assert.deepEqual(toPageErrors({}, outcome, visible), {
      errors: { email: ["Already registered"] },
      unlinkedErrors: { source: ["Unknown source"], orderId: ["Not found"] },
      message: undefined,
      submitFailed: false,
      turnstileFailed: false,
    });
  });

  it("adds the errors of a failed post to the page's own errors for the same field", () => {
    const outcome = { ok: false as const, status: 400, errors: { email: ["Already registered"] }, showGeneralMessage: false };

    assert.deepEqual(toPageErrors({ email: ["Too long"] }, outcome, visible).errors, {
      email: ["Too long", "Already registered"],
    });
  });

  it("shows the message of a failed post", () => {
    const outcome = { ok: false as const, status: 503, message: "Down", errors: {}, showGeneralMessage: false };

    assert.deepEqual(toPageErrors({}, outcome, visible), {
      errors: {},
      unlinkedErrors: {},
      message: "Down",
      submitFailed: false,
      turnstileFailed: false,
    });
  });

  it("shows the general message when the failed post's outcome asks for it", () => {
    const outcome = { ok: false as const, status: 500, errors: {}, showGeneralMessage: true };

    assert.equal(toPageErrors({}, outcome, visible).submitFailed, true);
  });

  it("shows nothing for a post that succeeded", () => {
    assert.deepEqual(toPageErrors({}, { ok: true }, visible), {
      errors: {},
      unlinkedErrors: {},
      message: undefined,
      submitFailed: false,
      turnstileFailed: false,
    });
  });
});

describe("toPageStatus", () => {
  it("is the status of a failed post", () => {
    const outcome = { ok: false as const, status: 409, message: "Taken", errors: {}, showGeneralMessage: false };

    assert.equal(toPageStatus(toPageErrors({}, outcome, visible), outcome), 409);
  });

  it("is 400 with an error, also one without a link", () => {
    assert.equal(toPageStatus(toPageErrors({}, undefined, visible, true), undefined), 400);
  });

  it("is 200 without errors", () => {
    assert.equal(toPageStatus(toPageErrors({}, undefined, visible), undefined), 200);
  });
});
