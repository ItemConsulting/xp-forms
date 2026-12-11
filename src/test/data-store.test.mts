import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { toStoreKey } from "/lib/forms/data-store";

describe("toStoreKey", () => {
  it("keys the saved answers by the session and the form", () => {
    assert.equal(toStoreKey("node0abc", "form-1"), "node0abc-form-1");
  });

  it("gives no key without a session, so visitors without one never share saved answers", () => {
    for (const sessionId of [null, undefined, ""]) {
      assert.equal(toStoreKey(sessionId, "form-1"), undefined);
    }
  });
});
