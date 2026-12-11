import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { toEmailAddress } from "/forms/email/index";

describe("toEmailAddress", () => {
  it("returns a string that looks like an email address", () => {
    assert.equal(toEmailAddress("kari@example.com"), "kari@example.com");
  });

  it("uses the first value of an array", () => {
    assert.equal(toEmailAddress(["kari@example.com", "ola@example.com"]), "kari@example.com");
  });

  it("returns undefined for addresses that a mail service refuses", () => {
    for (const value of [
      "kari@example.no.",
      "kari@example..no",
      ".kari@example.no",
      "kari.@example.no",
      "kari@.example.no",
      "ola,nordmann@firma.no",
      "ola;kari@firma.no",
      "Kari <kari@example.no>",
      '"kari"@example.no',
    ]) {
      assert.equal(toEmailAddress(value), undefined, value);
    }
  });

  it("returns undefined for values that are not a single email address", () => {
    for (const value of ["", "kari", "kari@example", "kari @example.com", "a@b.no\nBcc: x@y.no", undefined, null, 5, []]) {
      assert.equal(toEmailAddress(value), undefined);
    }
  });
});
