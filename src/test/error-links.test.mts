import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { type FormPageFields, toErrorLinks } from "/lib/forms/error-links";

const pages: FormPageFields[] = [
  {
    url: "/form?page=1",
    fields: [
      { name: "name", id: "part-page-1-name" },
      { name: "email", id: "part-page-1-email" },
    ],
  },
  { url: "/form?page=2", fields: [{ name: "comment", id: "part-page-2-comment" }] },
];

describe("toErrorLinks", () => {
  it("links each field to its anchor on its form page", () => {
    assert.deepEqual(toErrorLinks(pages), {
      name: "/form?page=1#part-page-1-name",
      email: "/form?page=1#part-page-1-email",
      comment: "/form?page=2#part-page-2-comment",
    });
  });

  it("leaves out the fields of the page itself, which keep their anchor on the page", () => {
    assert.deepEqual(toErrorLinks(pages, 2), {
      name: "/form?page=1#part-page-1-name",
      email: "/form?page=1#part-page-1-email",
    });
  });

  it("gives no links for a form without pages", () => {
    assert.deepEqual(toErrorLinks([]), {});
  });
});
