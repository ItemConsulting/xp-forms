/*
  The package declares the keywords of the reference schema itself, so that it has no dependencies. This type test
  keeps each of them a real keyword of JSON Schema draft 2020-12: a key that is not one, such as a misspelled
  `minLenght`, does not compile here. `json-schema-typed` is a devDependency of the repository's root, and nothing
  here is published.
*/
import type { JSONSchema } from "json-schema-typed/draft-2020-12";
import type { ReferenceProperty, ReferenceSchema } from "./index";

type Keyword = keyof JSONSchema.Interface;

/** Compiles only when every name in `Names` is a keyword of draft 2020-12 */
type Keywords<Names extends Keyword> = Names;

// Each variant on its own: `keyof` on the union would give only the keys they share
type StringProperty = Extract<ReferenceProperty, { type: "string" }>;
type ArrayProperty = Extract<ReferenceProperty, { type: "array" }>;

export type SchemaKeywords = Keywords<keyof ReferenceSchema>;
export type StringPropertyKeywords = Keywords<keyof StringProperty>;
export type ArrayPropertyKeywords = Keywords<keyof ArrayProperty>;
export type ItemsKeywords = Keywords<keyof ArrayProperty["items"]>;
