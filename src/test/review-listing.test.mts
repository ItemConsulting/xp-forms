import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { ReviewRow } from "@item-enonic-types/lib-forms";
import type { FormPageForm } from "/cms/form-fragments";
import type { ContentForm } from "/lib/forms/contents";
import type { FormFieldNormalized } from "/lib/forms/json-schema";
import {
  type ListedRow,
  type PageRow,
  toGroups,
  toInputRows,
  toListedRows,
  toPageRows,
  toReviewInput,
  toReviewListing,
  toVisibleRows,
} from "/lib/forms/review-listing";

function page(title: string, fields: unknown[]): FormPageForm {
  return { title, fields } as unknown as FormPageForm;
}

const input = (label: string, name: string) => ({ _selected: "input", input: { label, name } });
const hidden = (name: string, value: string) => ({ _selected: "hidden", hidden: { name, value } });
const select = (label: string, name: string) => ({
  _selected: "select",
  select: { label, name, options: [{ text: "Norway", value: "no" }] },
});

const pages = [
  page("About you", [input("Name", "name"), select("Country", "country")]),
  page("Tracking", [hidden("source", "campaign")]),
];

// The listed rows grouped as the review page and the review API group them: each section's title and labels
const sectionsOf = (listed: ListedRow[]) =>
  toGroups(listed.map(({ row, key }) => ({ key, title: row.section, item: row.label }))).map((group) => [
    group.title,
    group.items,
  ]);

const values = { name: "Ann", country: "no", source: "campaign" };
const resolved = { name: "Ann", country: "Norway", source: "campaign" };

describe("toPageRows", () => {
  const rows = toPageRows(pages, values, resolved);

  it("lists every field in form order, with its page's title as its section", () => {
    assert.deepEqual(
      rows.map((row) => [row.section, row.name, row.pageIndex, row.hidden]),
      [
        ["About you", "name", 0, false],
        ["About you", "country", 0, false],
        ["Tracking", "source", 1, true],
      ],
    );
  });

  it("gives a choice field its raw value and its option's text", () => {
    const country = rows[1];

    assert.deepEqual([country.label, country.values, country.texts], ["Country", ["no"], ["Norway"]]);
  });

  it("gives a field without an answer no texts, so it shows the not provided text", () => {
    const [row] = toPageRows([page("About you", [input("Name", "name")])], {}, {});

    assert.deepEqual([row.values, row.texts], [[], []]);
  });
});

describe("a page with only hidden fields", () => {
  const rows = toPageRows(pages, values, resolved);

  it("has no section", () => {
    assert.deepEqual(sectionsOf(toListedRows(toVisibleRows(rows), undefined)), [["About you", ["Name", "Country"]]]);
  });

  it("gives review no row for the hidden field", () => {
    assert.deepEqual(
      toInputRows(toVisibleRows(rows)).map((row) => row.name),
      ["name", "country"],
    );
  });
});

describe("toInputRows", () => {
  it("gives review the rows without the page index and the hidden flag", () => {
    const [row] = toInputRows(toVisibleRows(toPageRows(pages, values, resolved)));

    assert.deepEqual(row, { section: "About you", name: "name", label: "Name", values: ["Ann"], texts: ["Ann"] });
  });
});

describe("the default listing", () => {
  it("keeps a heading for each page, also when two pages share a title", () => {
    const rows: PageRow[] = toPageRows(
      [page("Details", [input("Name", "name")]), page("Details", [input("City", "city")])],
      { name: "Ann", city: "Oslo" },
      { name: "Ann", city: "Oslo" },
    );
    assert.deepEqual(sectionsOf(toListedRows(toVisibleRows(rows), undefined)), [
      ["Details", ["Name"]],
      ["Details", ["City"]],
    ]);
  });
});

describe("grouping the rows from review", () => {
  const row = (section: string, label: string, name?: string): ReviewRow => ({ section, label, name, texts: [label] });
  // The default listing of a form with two pages
  const defaultRows: ReviewRow[] = [
    row("About you", "Email", "email"),
    row("About you", "Name", "name"),
    row("Contact", "Phone", "phone"),
  ];
  const titles = (rows: ReviewRow[]) => sectionsOf(toListedRows([], rows));

  it("lists neighbouring rows with the same section under one heading", () => {
    assert.deepEqual(titles([row("About you", "Name"), row("About you", "Email")]), [["About you", ["Name", "Email"]]]);
  });

  it("lists a row moved to another section under that heading", () => {
    // Email was the first row of "About you", and review moved it to the end of "Contact"
    const moved = defaultRows
      .filter((r) => r.name !== "email")
      .concat([{ ...defaultRows[0], section: "Contact" }]);

    assert.deepEqual(titles(moved), [
      ["About you", ["Name"]],
      ["Contact", ["Phone", "Email"]],
    ]);
  });

  it("adds a heading for a new section title", () => {
    assert.deepEqual(titles([row("About you", "Name"), row("Summary", "Total")]), [
      ["About you", ["Name"]],
      ["Summary", ["Total"]],
    ]);
  });

  it("has no heading for a page whose rows were all dropped", () => {
    const withoutContact = defaultRows.filter((r) => r.section !== "Contact");

    assert.deepEqual(titles(withoutContact), [["About you", ["Email", "Name"]]]);
  });

  it("gives A, B, A three headings", () => {
    assert.deepEqual(
      titles([row("A", "1"), row("B", "2"), row("A", "3")]).map(([title]) => title),
      ["A", "B", "A"],
    );
  });

  it("lists no sections for no rows", () => {
    assert.deepEqual(titles([]), []);
  });

  it("gives rows with the section '' a section without a title", () => {
    assert.deepEqual(titles([row("", "Note")]), [["", ["Note"]]]);
  });
});

describe("toReviewListing", () => {
  it("gives the rows from review in sections, without their raw values", () => {
    const rows: ReviewRow[] = [
      { section: "About you", name: "day", label: "Date of birth", values: ["12"], texts: ["12 March 1990"] },
      { section: "About you", name: "email", label: "Email", values: ["ann@example.com"], texts: ["ann@example.com"] },
    ];

    assert.deepEqual(toReviewListing(toListedRows([], rows)), {
      sections: [
        {
          title: "About you",
          rows: [
            { name: "day", label: "Date of birth", texts: ["12 March 1990"] },
            { name: "email", label: "Email", texts: ["ann@example.com"] },
          ],
        },
      ],
    });
  });

  it("gives a row without a name no name, also when review gave it as null", () => {
    const rows = [
      { section: "", label: "Note", texts: ["A"] },
      { section: "", name: null, label: "Other note", texts: ["B"] },
    ] as unknown as ReviewRow[];

    assert.deepEqual(toReviewListing(toListedRows([], rows)).sections[0].rows, [
      { label: "Note", texts: ["A"] },
      { label: "Other note", texts: ["B"] },
    ]);
  });

  it("gives an empty answer no texts", () => {
    const visible = toVisibleRows(toPageRows([page("Contact", [input("Phone", "phone")])], {}, {}));

    assert.deepEqual(toReviewListing(toListedRows(visible, undefined)).sections[0].rows, [
      { name: "phone", label: "Phone", texts: [] },
    ]);
  });

  it("gives no sections when review returned no rows", () => {
    assert.deepEqual(toReviewListing(toListedRows([], [])), { sections: [] });
  });

  it("gives the default rows of two pages with the same title a section each", () => {
    const visible = toVisibleRows(
      toPageRows(
        [page("Details", [input("Name", "name")]), page("Details", [input("City", "city")])],
        { name: "Ann", city: "Oslo" },
        { name: "Ann", city: "Oslo" },
      ),
    );

    assert.deepEqual(toReviewListing(toListedRows(visible, undefined)), {
      sections: [
        { title: "Details", rows: [{ name: "name", label: "Name", texts: ["Ann"] }] },
        { title: "Details", rows: [{ name: "city", label: "City", texts: ["Oslo"] }] },
      ],
    });
  });
});

describe("toReviewInput", () => {
  const listing = {
    content: { _id: "form-1", data: { pages } } as unknown as ContentForm,
    // Only the names of the fields decide which values review gets
    fields: ["name", "country", "source"].map((name) => ({ name })) as unknown as FormFieldNormalized[],
    values: { ...values, _submissionId: "3f0c8f2e-6a1d-4c39-9d43-2b7f4c1e8a90", website: "", page: "2" },
    locale: "en",
  };
  const input = toReviewInput(listing, toVisibleRows(toPageRows(pages, values, resolved)));

  it("gives review the value of a hidden field, but no row for it", () => {
    assert.equal(input.values.source, "campaign");
    assert.deepEqual(
      input.rows.map((row) => row.name),
      ["name", "country"],
    );
  });

  it("gives review no parameters that are not fields", () => {
    assert.deepEqual(Object.keys(input.values), ["name", "country", "source"]);
  });

  it("gives review the form's locale and id", () => {
    assert.deepEqual([input.locale, input.formId], ["en", "form-1"]);
  });
});

describe("toReviewListing with markup", () => {
  it("leaves markup in a label, a text and a section title as it is, for the frontend to escape", () => {
    const rows: ReviewRow[] = [{ section: "<b>About</b>", label: "<i>Address</i>", texts: ["<script>x</script>"] }];

    assert.deepEqual(toReviewListing(toListedRows([], rows)), {
      sections: [{ title: "<b>About</b>", rows: [{ label: "<i>Address</i>", texts: ["<script>x</script>"] }] }],
    });
  });
});
