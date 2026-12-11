/**
 * Test stub for the XP `/lib/xp/event` library. `send` is only imported, by code that sends the submission event,
 * which the tests do not reach, so it fails loudly if one does.
 */
export function send(): never {
  throw new Error("send() from /lib/xp/event is not available in the tests");
}
