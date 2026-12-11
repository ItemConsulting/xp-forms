import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { FormPageForm } from "/cms/form-fragments";
import { toPostedFields, toReviewSections, toRowIds } from "/cms/form-fragments/form-page-review/form-page-review";
import { toListedRows, toPageRows, toVisibleRows } from "/lib/forms/review-listing";

function page(title: string, fields: unknown[]): FormPageForm {
  return { title, fields } as unknown as FormPageForm;
}

const input = (label: string, name: string) => ({ _selected: "input", input: { label, name } });
const hidden = (name: string, value: string) => ({ _selected: "hidden", hidden: { name, value } });

const pages = [page("About you", [input("Name", "name")]), page("Tracking", [hidden("source", "campaign")])];
const values = { name: "Ann", source: "campaign" };

describe("toPostedFields", () => {
  it("posts every field, also one on a page with only hidden fields", () => {
    assert.deepEqual(toPostedFields(toPageRows(pages, values, values)), [
      { name: "name", values: ["Ann"] },
      { name: "source", values: ["campaign"] },
    ]);
  });
});

describe("toReviewSections", () => {
  it("gives the template a section per heading, each field with the id of its term", () => {
    const listed = toListedRows(toVisibleRows(toPageRows(pages, values, values)), undefined);

    assert.deepEqual(toReviewSections(listed, "p-page-3"), [
      { title: "About you", fields: [{ id: "p-page-3-name", label: "Name", texts: ["Ann"] }] },
    ]);
  });
});

describe("toRowIds", () => {
  it("makes the id of a named row from its name, prefixed with the review page's id", () => {
    assert.deepEqual(toRowIds([{ section: "", name: "email", label: "Email", texts: [] }], "p-page-3"), [
      "p-page-3-email",
    ]);
  });

  it("makes the id of an unnamed row from its position", () => {
    assert.deepEqual(
      toRowIds(
        [
          { section: "", name: "email", label: "Email", texts: [] },
          { section: "", label: "Date of birth", texts: [] },
        ],
        "p-page-3",
      ),
      ["p-page-3-email", "p-page-3-row-1"],
    );
  });

  it("makes the ids of two rows with the same name from their positions", () => {
    assert.deepEqual(
      toRowIds(
        [
          { section: "", name: "email", label: "Email", texts: [] },
          { section: "", name: "email", label: "Email again", texts: [] },
        ],
        "p-page-3",
      ),
      ["p-page-3-row-0", "p-page-3-row-1"],
    );
  });
});
