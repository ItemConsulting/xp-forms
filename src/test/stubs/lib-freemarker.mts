/**
 * Test stub for `/lib/freemarker`. Templates are not rendered in the tests: `render` gives back the view and its
 * params as JSON, for a test that wants to look at what a controller would render.
 */
export function render(view: unknown, params: unknown): string {
  return JSON.stringify({ view, params });
}
