import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { type SubmitOutcome, toSubmitOutcome } from "/lib/forms/extensions";

/** Asserts a failure with status 500, no message and no errors, whose `problem` says what could not be read */
function assertUnreadable(outcome: SubmitOutcome): void {
  assert.equal(outcome.ok, false);
  assert.ok(!outcome.ok);
  assert.equal(outcome.status, 500);
  assert.equal(outcome.message, undefined);
  assert.deepEqual(outcome.errors, {});
  assert.equal(outcome.showGeneralMessage, true);
  assert.equal(typeof outcome.problem, "string");
}

describe("toSubmitOutcome", () => {
  describe("success", () => {
    it("is a success when post returns nothing", () => {
      assert.deepEqual(toSubmitOutcome(undefined), { ok: true });
      assert.deepEqual(toSubmitOutcome(null), { ok: true });
    });

    it("is a success without a status", () => {
      assert.deepEqual(toSubmitOutcome({}), { ok: true });
    });

    it("is a success with a status from 200 to 399", () => {
      assert.deepEqual(toSubmitOutcome({ status: 201 }), { ok: true });
      assert.deepEqual(toSubmitOutcome({ status: 302 }), { ok: true });
    });

    it("ignores the body of a success", () => {
      assert.deepEqual(toSubmitOutcome({ status: 200, body: "OK" }), { ok: true });
    });
  });

  describe("failure", () => {
    it("has the field errors", () => {
      assert.deepEqual(toSubmitOutcome({ status: 400, body: { errors: { email: ["taken"] } } }), {
        ok: false,
        status: 400,
        message: undefined,
        errors: { email: ["taken"] },
        showGeneralMessage: false,
      });
    });

    it("has the message", () => {
      assert.deepEqual(toSubmitOutcome({ status: 503, body: { message: "Down" } }), {
        ok: false,
        status: 503,
        message: "Down",
        errors: {},
        showGeneralMessage: false,
      });
    });

    it("asks for the general message, without a problem, when post gave neither a message nor errors", () => {
      assert.deepEqual(toSubmitOutcome({ status: 400 }), {
        ok: false,
        status: 400,
        message: undefined,
        errors: {},
        showGeneralMessage: true,
      });
    });

    it("takes an empty message as no message", () => {
      assert.deepEqual(toSubmitOutcome({ status: 400, body: { message: "" } }), {
        ok: false,
        status: 400,
        message: undefined,
        errors: {},
        showGeneralMessage: true,
      });
    });

    it("is a failure with status 500 and no problem when post threw, which the bean has logged", () => {
      assert.deepEqual(toSubmitOutcome({ threw: true }), {
        ok: false,
        status: 500,
        message: undefined,
        errors: {},
        showGeneralMessage: true,
      });
    });
  });

  describe("unreadable response", () => {
    it("has a status that is not a number", () => {
      assertUnreadable(toSubmitOutcome({ status: "ok" }));
    });

    it("has a status outside 200-599", () => {
      assertUnreadable(toSubmitOutcome({ status: 700 }));
    });

    it("has a status that is not a whole number", () => {
      assertUnreadable(toSubmitOutcome({ status: Number.NaN }));
      assertUnreadable(toSubmitOutcome({ status: 404.5 }));
    });

    it("has a failure body that is not an object", () => {
      assertUnreadable(toSubmitOutcome({ status: 400, body: "nope" }));
    });

    it("has a message that is not a text", () => {
      assertUnreadable(toSubmitOutcome({ status: 400, body: { message: 5 } }));
    });

    it("has errors given as a text instead of a list", () => {
      assertUnreadable(toSubmitOutcome({ status: 400, body: { errors: { email: "taken" } } }));
    });
  });
});
