import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { toRedirectUrl, withRedirect } from "/lib/forms/redirect-url";

describe("toRedirectUrl", () => {
  it("accepts absolute http and https URLs, in any case, and paths", () => {
    for (const url of ["https://example.com/pay", "http://example.com", "HTTPS://example.com", "/path", "/", "/a?page=0#x"]) {
      assert.deepEqual(toRedirectUrl(url), { ok: true, url }, url);
    }
  });

  it("means the success page for undefined, null and an empty text", () => {
    for (const value of [undefined, null, ""]) {
      assert.deepEqual(toRedirectUrl(value), { ok: true });
    }
  });

  it("rejects anything else", () => {
    for (const value of [
      "javascript:alert(1)",
      "thanks",
      "//evil.example",
      "https:example.com",
      "https://",
      "https://example.com/\nLocation: x",
      "/\\evil.example",
      "/\t/evil.example",
      "/a path",
      "/a\u0001b",
      "/a\u007fb",
      "?page=0",
      5,
      {},
    ]) {
      assert.equal(toRedirectUrl(value).ok, false, JSON.stringify(value));
    }
  });
});

describe("withRedirect", () => {
  it("adds the redirect", () => {
    assert.deepEqual(withRedirect({ kind: "succeeded" }, "/done"), { kind: "succeeded", redirect: "/done" });
  });

  it("leaves the value as it is without one", () => {
    assert.deepEqual(withRedirect({ kind: "succeeded" }, undefined), { kind: "succeeded" });
  });
});
