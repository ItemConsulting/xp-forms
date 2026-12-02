import { difference, flatMap, intersection } from "/lib/forms/arrays";
import type { Integration } from "/lib/forms/extensions";
import type { JSONSchema } from "/lib/forms/json-schema";
import { localize } from "/lib/xp/i18n";

export type SchemaError = {
  errors: string[];
  warnings: string[];
};

type MissingValidation = [key: string, validationType: string];

const VALIDATION_TYPES = ["minLength", "maxLength", "minItems", "maxItems", "pattern"] as const;

export function compareSchemas(
  referenceSchema: JSONSchema,
  contentSchema: JSONSchema,
  locale: string,
  integration: Integration,
): SchemaError {
  const errors = difference(referenceSchema.required ?? [], contentSchema.required ?? []).map((key) => {
    const validationName = localize({
      key: "mixin.fieldPropsInput.validation.required",
      locale,
    });

    return localize({
      key: "adminValidation.validationMissing",
      values: [integration.displayName, key, validationName],
      locale,
    });
  });

  // A field in the form satisfies an optional property whether the editor made the field required or not
  const missingFields = difference(getOptionalKeys(referenceSchema), Object.keys(contentSchema.properties)).map(
    (key) => {
      return localize({
        key: "adminValidation.optionalFieldMissing",
        values: [integration.displayName, key],
        locale,
      });
    },
  );

  const missingValidations = getValidation(referenceSchema, contentSchema).map(([key, validationType]) => {
    const validationName = localize({
      key: `mixin.fieldPropsInput.validation.${validationType}`,
      locale,
    });

    return localize({
      key: "adminValidation.validationMissing",
      values: [integration.displayName, key, validationName],
      locale,
    });
  });

  return {
    errors,
    warnings: missingFields.concat(missingValidations),
  };
}

function getOptionalKeys(schema: JSONSchema): string[] {
  return difference(Object.keys(schema.properties), schema.required ?? []);
}

function getValidation(referenceSchema: JSONSchema, contentSchema: JSONSchema): MissingValidation[] {
  const commonKeys = intersection(Object.keys(referenceSchema.properties), Object.keys(contentSchema.properties));

  return flatMap(commonKeys, (key) => {
    const referenceValidation = onlyValidationTypes(getKeywords(referenceSchema, key));
    const contentValidation = getKeywords(contentSchema, key);

    return difference(referenceValidation, contentValidation).map((validationType) => [key, validationType]);
  });
}

/** The keywords of a property, where a pattern with flags ("regexp") counts as a pattern */
function getKeywords(schema: JSONSchema, key: string): string[] {
  return Object.keys(schema.properties[key]).map((keyword) => (keyword === "regexp" ? "pattern" : keyword));
}

function onlyValidationTypes(keys: string[]): string[] {
  return intersection(keys, VALIDATION_TYPES);
}
