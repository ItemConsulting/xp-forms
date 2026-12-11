import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { FormFieldNormalized } from "/lib/forms/json-schema";
import { toSubmitParams } from "/lib/forms/submission";

// The fields of a two-page form: name and email on page 1, the rest on page 2
const fields = [
  { type: "input", name: "name", description: "Name", properties: {} },
  { type: "input", name: "email", description: "Email", properties: {} },
  { type: "hidden", name: "source", properties: {} },
  { type: "radiobuttons", name: "contact", description: "Contact", properties: {}, options: { mail: "By email" } },
  {
    type: "checkboxes",
    name: "topics",
    description: "Topics",
    properties: {},
    options: { a: "Topic A", b: "Topic B" },
  },
] as FormFieldNormalized[];

describe("toSubmitParams", () => {
  it("keeps a value from an earlier page", () => {
    assert.deepEqual(toSubmitParams({ name: "Ola", contact: "mail" }, fields), { name: "Ola", contact: "mail" });
  });

  it("keeps a hidden field", () => {
    assert.deepEqual(toSubmitParams({ source: "web" }, fields), { source: "web" });
  });

  it("keeps the value of a chosen option, not its text", () => {
    assert.deepEqual(toSubmitParams({ contact: "mail", topics: ["a", "b"] }, fields), {
      contact: "mail",
      topics: ["a", "b"],
    });
  });

  it("leaves out an empty text, and keeps an empty list for checkboxes with none checked", () => {
    assert.deepEqual(toSubmitParams({ name: "", email: "ola@example.com", topics: [] }, fields), {
      email: "ola@example.com",
      topics: [],
    });
  });

  it("leaves out the honeypot field, the Turnstile token and the page number", () => {
    assert.deepEqual(
      toSubmitParams({ email: "ola@example.com", website: "", "cf-turnstile-response": "token", page: "2" }, fields),
      { email: "ola@example.com" },
    );
  });
});
