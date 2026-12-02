import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  assertIsDefined,
  isEmptyOrUndefined,
  notEmptyOrUndefined,
  notNullOrUndefined,
  objectKeys,
  parsePattern,
  partPathToId,
  stringToRegex,
  toEmailAddress,
} from "/lib/forms/utils";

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

describe("stringToRegex", () => {
  it("parses a /pattern/flags string into a RegExp", () => {
    const regex = stringToRegex("/^\\d+$/");
    assert.ok(regex instanceof RegExp);
    assert.equal(regex?.test("123"), true);
    assert.equal(regex?.test("12a"), false);
  });

  it("keeps the flags", () => {
    assert.equal(stringToRegex("/abc/i")?.flags, "i");
  });

  it("reads several flags, and keeps the ones that are checked", () => {
    assert.equal(stringToRegex("/abc/gim")?.flags, "im");
    assert.equal(stringToRegex("/abc/mi")?.flags, "im");
    assert.equal(stringToRegex("/abc/g")?.flags, "");
  });

  it("reads a string that is not in /.../ form as the bare pattern", () => {
    const regex = stringToRegex("^\\d+$");
    assert.equal(regex?.test("123"), true);
    assert.equal(regex?.test("12a"), false);
  });

  it("ignores what follows the last slash, but for the flags that are checked", () => {
    assert.equal(stringToRegex("/abc/x")?.source, "abc");
    assert.equal(stringToRegex("/abc/ii")?.flags, "i");
    assert.equal(stringToRegex("/kontakt/oss")?.source, "kontakt");
  });

  it("ignores whitespace around the pattern", () => {
    const regex = stringToRegex(" /^\\d{4}$/ ");
    assert.equal(regex?.test("0150"), true);
    assert.equal(regex?.test("15"), false);
  });

  it("returns undefined for an invalid regular expression", () => {
    assert.equal(stringToRegex("/[a-/"), undefined);
    assert.equal(stringToRegex("(abc"), undefined);
  });
});

describe("parsePattern", () => {
  it("gives the expression without slashes, and no flags", () => {
    assert.deepEqual(parsePattern("/^\\d{4}$/"), { source: "^\\d{4}$", flags: "" });
    assert.deepEqual(parsePattern("^\\d{4}$"), { source: "^\\d{4}$", flags: "" });
  });

  it("gives the flags that are checked, in a fixed order", () => {
    assert.deepEqual(parsePattern("/^yes$/mgi"), { source: "^yes$", flags: "im" });
  });

  it("returns undefined for an invalid regular expression", () => {
    assert.equal(parsePattern("/[a-/"), undefined);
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
