import { forceArray } from "/lib/forms/arrays";
import type { JSONSchema } from "/lib/forms/json-schema";
import { type NormalizedValues, normalizeValues } from "/lib/forms/validation";

/*
  The values an integration's `values()` returns, as a headless frontend gets them through Guillotine: in the shape
  the form's schema describes, so the frontend can start the form with them and validate them as they are.
*/

/**
 * The prepopulated values of the form's fields, normalized like submitted values: an array of texts for checkboxes,
 * and the first text for any other field, hidden fields included. A number or boolean becomes its text. Null,
 * undefined, empty strings, objects and arrays inside arrays are left out, and so is a field left without a value,
 * and a name that is not a field of the form.
 */
export function toPrepopulatedValues(schema: JSONSchema, values: Record<string, unknown>): NormalizedValues {
  return normalizeValues(
    schema,
    Object.keys(values).reduce<Record<string, string[]>>(
      (texts, name) => ({ ...texts, [name]: toTexts(values[name]) }),
      {},
    ),
  );
}

/** The values of one field as texts, in order */
function toTexts(value: unknown): string[] {
  return forceArray(value as unknown[])
    .map(toText)
    .filter((text): text is string => text !== undefined);
}

/** A string, or a number or boolean as its text, or else undefined */
function toText(value: unknown): string | undefined {
  return typeof value === "string" || typeof value === "number" || typeof value === "boolean"
    ? String(value)
    : undefined;
}
