import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  assertIsDefined,
  isEmptyOrUndefined,
  notEmptyOrUndefined,
  notNullOrUndefined,
  objectKeys,
  partPathToId,
  toEmailAddress,
} from "/lib/forms/utils";
import { getSpamPreventionType } from "/lib/forms/spam-prevention";

describe("notNullOrUndefined", () => {
  it("is false for null/undefined, true otherwise", () => {
    assert.equal(notNullOrUndefined(null), false);
    assert.equal(notNullOrUndefined(undefined), false);
    assert.equal(notNullOrUndefined(0), true);
    assert.equal(notNullOrUndefined(""), true);
  });
});

describe("notEmptyOrUndefined / isEmptyOrUndefined", () => {
  it("treats empty string, null and undefined as empty", () => {
    for (const empty of ["", null, undefined]) {
      assert.equal(isEmptyOrUndefined(empty), true);
      assert.equal(notEmptyOrUndefined(empty), false);
    }
  });

  it("treats a non-empty string as non-empty", () => {
    assert.equal(isEmptyOrUndefined("x"), false);
    assert.equal(notEmptyOrUndefined("x"), true);
  });
});

describe("objectKeys", () => {
  it("returns the keys of an object", () => {
    assert.deepEqual(objectKeys({ a: 1, b: 2 }), ["a", "b"]);
  });
});

describe("partPathToId", () => {
  it("strips the leading slash and replaces the rest with dashes", () => {
    assert.equal(partPathToId("/main/0/my-part"), "main-0-my-part");
  });

  it("generates a non-empty id when the path is undefined", () => {
    const id = partPathToId(undefined);
    assert.equal(typeof id, "string");
    assert.ok(id.length > 0);
  });
});

describe("assertIsDefined", () => {
  it("throws for null/undefined", () => {
    assert.throws(() => assertIsDefined(null, "thing"), { message: "thing is not defined" });
    assert.throws(() => assertIsDefined(undefined, "thing"));
  });

  it("does not throw for a defined value", () => {
    assert.doesNotThrow(() => assertIsDefined(0));
    assert.doesNotThrow(() => assertIsDefined(""));
  });
});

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

describe("getSpamPreventionType", () => {
  it("is the one chosen in the site's config", () => {
    assert.equal(getSpamPreventionType({ spamPrevention: { _selected: "turnstile" } } as XP.SiteConfig), "turnstile");
  });

  it("is honeypot when the site's config has none chosen, since spam prevention is mandatory", () => {
    assert.equal(getSpamPreventionType({ spamPrevention: { _selected: "honeypot" } } as XP.SiteConfig), "honeypot");
    assert.equal(getSpamPreventionType({} as XP.SiteConfig), "honeypot");
  });

  it("is none without a site config", () => {
    assert.equal(getSpamPreventionType(null), "none");
  });
});
