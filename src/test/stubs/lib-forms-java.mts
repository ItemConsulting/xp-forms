/**
 * Test stub for `/lib/forms/java`, the forms application's Java calls, which need Nashorn. `newUuid` gives a fixed id,
 * and `sleep` returns at once.
 */
export function newUuid(): string {
  return "00000000-0000-4000-8000-000000000000";
}

export function sleep(): void {}
