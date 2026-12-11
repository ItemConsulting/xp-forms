/**
 * Test stub for the XP `/lib/xp/auth` library. `getUser` is only imported, by code that sends the submission event,
 * which the tests do not reach: nobody is logged in.
 */
export function getUser(): null {
  return null;
}
