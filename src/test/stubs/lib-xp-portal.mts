/**
 * Test stub for the XP `/lib/xp/portal` library. `apiUrl` gives a JSON Schema its `$id`, and `getSiteConfig`,
 * `getSite`, `processHtml` and `pageUrl` are only imported, by code that is given the config in the tests, that looks
 * up content the tests do not have, or whose URLs are not tested.
 */
export function apiUrl(params: { api: string; params?: Record<string, string> }): string {
  return `/api/${params.api}?${new URLSearchParams(params.params).toString()}`;
}

export function getSite(): null {
  return null;
}

export function getSiteConfig(): null {
  return null;
}

export function processHtml(params: { value: string }): string {
  return params.value;
}

export function pageUrl(params: { path?: string; params?: Record<string, string> }): string {
  return `${params.path ?? ""}?${new URLSearchParams(params.params).toString()}`;
}
