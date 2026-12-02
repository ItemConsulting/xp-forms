import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { compareSchemas } from "/lib/forms/admin-schema-validation";
import type { Integration } from "/lib/forms/extensions";
import type { JSONSchema } from "/lib/forms/json-schema";

const integration = { id: "app:test", displayName: "Test" } as Integration;

function schema(properties: string[], required: string[]): JSONSchema {
  return {
    type: "object",
    properties: properties.reduce<Record<string, { type: "string" }>>((result, name) => {
      result[name] = { type: "string" };
      return result;
    }, {}),
    required,
  } as JSONSchema;
}

describe("compareSchemas", () => {
  it("warns when an optional field of the reference is missing in the form", () => {
    const result = compareSchemas(schema(["phone"], []), schema([], []), "en", integration);
    assert.equal(result.errors.length, 0);
    assert.equal(result.warnings.length, 1);
  });

  it("accepts an optional field of the reference that is required in the form", () => {
    const result = compareSchemas(schema(["contact"], []), schema(["contact"], ["contact"]), "en", integration);
    assert.deepEqual(result, { errors: [], warnings: [] });
  });

  it("lets a pattern with flags in the form satisfy a pattern in the reference", () => {
    const reference = schema(["answer"], []);
    const form = schema(["answer"], []);
    Object.assign(reference.properties.answer, { pattern: "^yes$" });
    Object.assign(form.properties.answer, { regexp: { pattern: "^yes$", flags: "i" } });

    assert.deepEqual(compareSchemas(reference, form, "en", integration), { errors: [], warnings: [] });
  });

  it("warns when the form has no pattern where the reference has one", () => {
    const reference = schema(["answer"], []);
    Object.assign(reference.properties.answer, { pattern: "^yes$" });

    assert.equal(compareSchemas(reference, schema(["answer"], []), "en", integration).warnings.length, 1);
  });

  it("reports an error when a required field of the reference is not required in the form", () => {
    const result = compareSchemas(schema(["subject"], ["subject"]), schema(["subject"], []), "en", integration);
    assert.equal(result.errors.length, 1);
  });
});
