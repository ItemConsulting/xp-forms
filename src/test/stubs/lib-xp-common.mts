/**
 * Test stub for the XP `/lib/xp/common` library.
 *
 * `sanitize` follows the steps of XP's `NamePrettyfier` for ASCII text: lower case, some characters (also "_") become
 * "-", spaces become "-", other characters are removed, repeated "-" are collapsed, and "-", "." and "_" are trimmed
 * from both ends. Diacritics are not transcribed, so tests should use ASCII text.
 */
export function sanitize(text: string): string {
  const name = text
    .toLowerCase()
    .replace(/[$&|:;#/\\<>"*+,=@%{}[\]`~^_]/g, "-")
    .replace(/\s/g, "-")
    .replace(/[^a-z0-9.-]/g, "")
    .replace(/-{2,}/g, "-")
    .replace(/-?\.-?/g, ".")
    .replace(/^[.\-_]+/, "")
    .replace(/[.\-_]+$/, "");

  return name || "page";
}
