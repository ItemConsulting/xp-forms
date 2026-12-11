/*
  The `redirect` an integration's `post` can return, and the redirect that is passed on to the user after a submission.
*/

/** The value with `redirect` set, or the value as it is when there is none */
export function withRedirect<Value extends object>(
  value: Value,
  redirect: string | undefined,
): Value & { redirect?: string } {
  return redirect === undefined ? value : { ...value, redirect };
}

/** Whether the text has a control character, such as a line feed, which would reach the Location header */
function hasControlCharacter(text: string): boolean {
  return text.split("").some((character) => character.charCodeAt(0) < 32 || character.charCodeAt(0) === 127);
}

/** A usable `redirect`, none (the success page), or why it cannot be used */
export type RedirectUrl = { ok: true; url?: string } | { ok: false; problem: string };

// Whitespace or a backslash, which a usable URL has nowhere: browsers read "/\host" and "/" followed by a tab and
// "/host" as "//host"
const WHITESPACE_OR_BACKSLASH = /[\s\\]/;

// An absolute http or https URL with a host, in any case
const ABSOLUTE_URL = /^https?:\/\/[^/?#]+/i;

/**
 * Reads the `redirect` of a successful `post`. `undefined`, `null` and `""` mean the success page. A usable URL is an
 * absolute `http` or `https` URL with a host, or a path that starts with a single `/`; neither may have whitespace, a
 * backslash or a control character. Anything else, such as a relative URL, a `javascript:` URL or a protocol-relative
 * `//host`, cannot be used.
 */
export function toRedirectUrl(value: unknown): RedirectUrl {
  if (value === undefined || value === null || value === "") {
    return { ok: true };
  }

  const isUsable =
    typeof value === "string" &&
    !WHITESPACE_OR_BACKSLASH.test(value) &&
    !hasControlCharacter(value) &&
    (ABSOLUTE_URL.test(value) || (value.charAt(0) === "/" && value.charAt(1) !== "/"));

  return isUsable
    ? { ok: true, url: value }
    : { ok: false, problem: `redirect ${JSON.stringify(value)} is not a usable URL` };
}
