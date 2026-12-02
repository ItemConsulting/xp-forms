import { find, forceArray } from "/lib/forms/arrays";
import type { PickSelected } from "/lib/forms/types";

/**
 * Returns an id generated from the part path.
 * @param {string | undefined} partPath The parts path. Needs to support undefined because of Fragments.
 */
export function partPathToId(partPath: string | undefined): string {
  return partPath ? partPath.substring(1).replace(/\//g, "-") : generateId();
}

export function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substring(2);
}

export function notNullOrUndefined<T>(val: T | null | undefined): val is T {
  return val !== null && val !== undefined;
}

export function notEmptyOrUndefined(str?: string | null): str is string {
  return str !== undefined && str !== null && str.length > 0;
}

export function isEmptyOrUndefined(str?: string | null): str is string {
  return str === undefined || str === null || str === "";
}

export function assertIsDefined<T>(value: T, name?: string): asserts value is NonNullable<T> {
  if (value === undefined || value === null) {
    throw new Error(`${name ?? value} is not defined`);
  }
}

export function objectKeys<Obj extends object>(obj: Obj): (keyof Obj)[] {
  return Object.keys(obj) as (keyof Obj)[];
}

// The flags XP's script engine knows, but for "g", which does not change whether a pattern matches
const CHECKED_FLAGS = ["i", "m"];

/** The regular expression of a pattern, and its flags that are checked, in a fixed order */
export type ParsedPattern = {
  source: string;
  flags: string;
};

/**
 * Reads a pattern the way an editor writes it: either between slashes, with flags after it, as in
 * "/^\\d+$/i", or as the bare regular expression.
 *
 * A text that starts with a slash is read as the expression between the first and the last slash. What
 * follows the last slash is read as flags, where the ones that can't be used are ignored. This is lenient
 * on purpose, so that patterns in existing forms keep working, like "/^\\d+$/ " with a space after it.
 *
 * Returns `undefined` if the pattern is not a valid regular expression.
 */
export function parsePattern(str: string): ParsedPattern | undefined {
  const text = str.trim();
  const lastSlash = text.lastIndexOf("/");
  const hasSlashes = text.charAt(0) === "/" && lastSlash > 1;
  const source = hasSlashes ? text.substring(1, lastSlash) : text;
  const writtenFlags = hasSlashes ? text.substring(lastSlash + 1) : "";
  const flags = CHECKED_FLAGS.filter((flag) => writtenFlags.indexOf(flag) !== -1).join("");

  try {
    new RegExp(source, flags);
    return { source, flags };
  } catch (_e) {
    return undefined;
  }
}

/** The pattern an editor has written as a regular expression, or `undefined` if it isn't a valid one */
export function stringToRegex(str: string): RegExp | undefined {
  const pattern = parsePattern(str);
  return pattern ? new RegExp(pattern.source, pattern.flags) : undefined;
}

export function getOptionIfPresent<OptionSet extends { _selected: string }, Selected extends OptionSet["_selected"]>(
  optionSet: OptionSet | OptionSet[] | undefined,
  selected: Selected,
): PickSelected<OptionSet, Selected> | undefined {
  return find(
    forceArray(optionSet),
    (option): option is PickSelected<OptionSet, Selected> => option._selected === selected,
  );
}

// No whitespace, and none of the characters that separate or group addresses in a mail header
const EMAIL_ADDRESS_PATTERN = /^[^\s@,;:<>()[\]"\\]+@[^\s@,;:<>()[\]"\\]+\.[^\s@,;:<>()[\]"\\]+$/;

/** Returns the value if it is a single string that looks like an email address, so it is safe to use in a mail header. */
export function toEmailAddress(value: unknown): string | undefined {
  const candidate = Array.isArray(value) ? value[0] : value;

  return typeof candidate === "string" && EMAIL_ADDRESS_PATTERN.test(candidate) && hasValidDots(candidate)
    ? candidate
    : undefined;
}

/** The mail library refuses an address where the part before or after the "@" starts or ends with a dot, or has two in a row */
function hasValidDots(address: string): boolean {
  return (
    address.indexOf("..") === -1 &&
    address.split("@").every((part) => part.charAt(0) !== "." && part.charAt(part.length - 1) !== ".")
  );
}
