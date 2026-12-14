import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { JSONSchema } from "/lib/forms/json-schema";
import { toPrepopulatedValues } from "/lib/forms/prepopulation";

// Only the names and types of the schema's properties decide the prepopulated values
const schemaOf = (properties: Record<string, "string" | "array">) =>
  ({
    properties: Object.keys(properties).reduce((all, name) => ({ ...all, [name]: { type: properties[name] } }), {}),
  }) as unknown as JSONSchema;

// A hidden field is a string property, checkboxes an array
const fields = schemaOf({ name: "string", email: "string", age: "string", interests: "array", customerId: "string" });

describe("toPrepopulatedValues", () => {
  it("keeps the values of the form's fields only", () => {
    assert.deepEqual(toPrepopulatedValues(schemaOf({ email: "string" }), { email: "a@example.com", customerId: "123" }), {
      email: "a@example.com",
    });
  });

  it("keeps the value of a hidden field", () => {
    assert.deepEqual(toPrepopulatedValues(fields, { customerId: "123" }), { customerId: "123" });
  });

  it("gives checkboxes an array, also from a single value", () => {
    assert.deepEqual(toPrepopulatedValues(fields, { interests: "a" }), { interests: ["a"] });
    assert.deepEqual(toPrepopulatedValues(fields, { interests: ["a", "b"] }), { interests: ["a", "b"] });
  });

  it("gives a text field the first of several values", () => {
    assert.deepEqual(toPrepopulatedValues(fields, { name: ["Ann", "Bo"] }), { name: "Ann" });
  });

  it("gives a number or a boolean as its text, and leaves out null", () => {
    assert.deepEqual(toPrepopulatedValues(fields, { age: 42, email: null }), { age: "42" });
    assert.deepEqual(toPrepopulatedValues(fields, { name: true }), { name: "true" });
  });

  it("leaves out an empty string, an object and an array inside an array", () => {
    assert.deepEqual(
      toPrepopulatedValues(fields, { name: "", email: { address: "a@example.com" }, interests: [["a"], "b", ""] }),
      { interests: ["b"] },
    );
  });

  it("gives nothing when values() gave nothing", () => {
    assert.deepEqual(toPrepopulatedValues(fields, {}), {});
  });
});
