/**
 * Test stub for the XP `/lib/xp/grid` library. A module may get its map when it loads, but the tests call only its pure
 * functions, so a test that reaches the map fails loudly.
 */
export function getMap(name: string): Record<string, () => never> {
  const unavailable = (method: string) => () => {
    throw new Error(`The grid map ${name} (${method}) is not available in the tests`);
  };

  return { get: unavailable("get"), set: unavailable("set"), delete: unavailable("delete"), modify: unavailable("modify") };
}
