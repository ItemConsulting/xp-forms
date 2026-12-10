import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { ContentForm, ContentFormPicker } from "/lib/forms/contents";
import {
  getFormParams,
  getParamName,
  getPartId,
  getReachable,
  type LookupPickerContent,
  MAX_DEPTH,
  type PickerConfig,
  resolvePickerChain,
  toAvailableOptions,
  toHiddenValues,
  toPickerConfig,
  toPickerLevel,
  toPickerOptions,
} from "/lib/forms/form-picker";

function formPicker(id: string, forms: ContentFormPicker["data"]["forms"], label?: string): ContentFormPicker {
  return { _id: id, type: "no.item.forms:form-picker", displayName: id, data: { forms, label } } as ContentFormPicker;
}

function form(id: string): ContentForm {
  return { _id: id, type: "no.item.forms:form", displayName: id, data: {} } as ContentForm;
}

/** A lookup over these contents, by id */
function lookupFrom(contents: Array<ContentForm | ContentFormPicker>): LookupPickerContent {
  return (key) => contents.filter((content) => content._id === key)[0] ?? null;
}

/*
 * root: "Parking" → picker "parking" ("Resident parking" → form "resident", "Visitor parking" → form "visitor")
 *       "Pets"    → form "pets"
 * other: "Boats" → form "boats"
 */
const parkingPicker = formPicker(
  "parking",
  [
    { text: "Resident parking", contentId: "resident" },
    { text: "Visitor parking", contentId: "visitor" },
  ],
  "Which permit?",
);
const rootPicker = formPicker("root", [
  { text: "Parking", contentId: "parking" },
  { text: "Pets", contentId: "pets" },
]);
const otherPicker = formPicker("other", [{ text: "Boats", contentId: "boats" }]);
const lookup = lookupFrom([rootPicker, parkingPicker, otherPicker, form("resident"), form("visitor"), form("pets")]);
const rootConfig: PickerConfig = toPickerConfig(rootPicker, "<p>Intro</p>", "Root title");

function selectedNames(params: Record<string, string>): Array<string | undefined> {
  return resolvePickerChain(rootConfig, params, lookup).pickers.map((picker) => picker.selectedOption?.name);
}

describe("getParamName", () => {
  it("is _form at the top, and _form-<depth> below", () => {
    assert.equal(getParamName(0), "_form");
    assert.equal(getParamName(1), "_form-1");
    assert.equal(getParamName(2), "_form-2");
  });
});

describe("getFormParams", () => {
  it("strips the form pickers' params", () => {
    assert.deepEqual(getFormParams({ _form: "parking", "_form-1": "resident", "_form-12": "x", name: "Kari" }), {
      name: "Kari",
    });
  });

  it("keeps fields named like the params without the prefix", () => {
    assert.deepEqual(getFormParams({ form: "a", "form-1": "b", "_form-x": "c", "x_form": "d" }), {
      form: "a",
      "form-1": "b",
      "_form-x": "c",
      x_form: "d",
    });
  });

  it("doesn't change the params it is given", () => {
    const params = { _form: "parking", name: "Kari" };
    getFormParams(params);
    assert.deepEqual(params, { _form: "parking", name: "Kari" });
  });
});

describe("toPickerOptions", () => {
  it("names each option from its text", () => {
    assert.deepEqual(toPickerOptions(rootConfig), [
      { text: "Parking", contentId: "parking", name: "parking" },
      { text: "Pets", contentId: "pets", name: "pets" },
    ]);
  });

  it("adds the position to options whose texts give the same name, except the first", () => {
    const config = toPickerConfig(
      formPicker("p", [
        { text: "Car (private)", contentId: "a" },
        { text: "Boat", contentId: "b" },
        { text: "Car, private", contentId: "c" },
      ]),
    );

    assert.deepEqual(
      toPickerOptions(config).map((option) => option.name),
      ["car-private", "boat", "car-private-3"],
    );
  });

  it("leaves out options without a text or a content", () => {
    const config = toPickerConfig(
      formPicker("p", [
        { text: "", contentId: "a" },
        { text: "B", contentId: "" },
        { text: "C", contentId: "c" },
      ]),
    );

    assert.deepEqual(
      toPickerOptions(config).map((option) => option.contentId),
      ["c"],
    );
  });
});

describe("toPickerConfig", () => {
  it("uses the default title only when the form picker has none", () => {
    assert.equal(toPickerConfig(rootPicker, undefined, "Default").title, "Default");
    assert.equal(
      toPickerConfig({ ...rootPicker, data: { ...rootPicker.data, title: "Own" } }, undefined, "Default").title,
      "Own",
    );
  });
});

describe("resolvePickerChain", () => {
  it("shows only the top picker when nothing is chosen", () => {
    const chain = resolvePickerChain(rootConfig, {}, lookup);
    assert.deepEqual(selectedNames({}), [undefined]);
    assert.equal(chain.form, undefined);
  });

  it("follows the choices down to a form", () => {
    const chain = resolvePickerChain(rootConfig, { _form: "parking", "_form-1": "visitor-parking" }, lookup);

    assert.deepEqual(
      chain.pickers.map((picker) => picker.selectedOption?.name),
      ["parking", "visitor-parking"],
    );
    assert.equal(chain.pickers[1].config.label, "Which permit?");
    assert.equal(chain.pickers[1].config.title, undefined);
    assert.equal(chain.form?._id, "visitor");
  });

  it("ignores an unknown value", () => {
    const chain = resolvePickerChain(rootConfig, { _form: "unknown" }, lookup);
    assert.deepEqual(selectedNames({ _form: "unknown" }), [undefined]);
    assert.equal(chain.form, undefined);
  });

  it("ignores a value from another picker", () => {
    const chain = resolvePickerChain(rootConfig, { _form: "parking", "_form-1": "boats" }, lookup);
    assert.deepEqual(selectedNames({ _form: "parking", "_form-1": "boats" }), ["parking", undefined]);
    assert.equal(chain.form, undefined);
  });

  it("ignores the choices below when an earlier choice points to a form", () => {
    const chain = resolvePickerChain(rootConfig, { _form: "pets", "_form-1": "visitor-parking" }, lookup);
    assert.deepEqual(selectedNames({ _form: "pets", "_form-1": "visitor-parking" }), ["pets"]);
    assert.equal(chain.form?._id, "pets");
  });

  it("stops at the depth limit when form pickers point to each other", () => {
    const loop = formPicker("loop", [{ text: "Again", contentId: "loop" }]);
    const params = Array.apply(null, Array(MAX_DEPTH + 5)).reduce<Record<string, string>>(
      (acc, _, depth) => ({ ...acc, [getParamName(depth)]: "again" }),
      {},
    );
    const chain = resolvePickerChain(toPickerConfig(loop), params, lookupFrom([loop]));

    assert.equal(chain.pickers.length, MAX_DEPTH + 1);
    assert.equal(chain.form, undefined);
  });

  it("ignores an option whose content is missing", () => {
    const chain = resolvePickerChain(rootConfig, { _form: "parking" }, lookupFrom([]));
    assert.equal(chain.pickers.length, 1);
    assert.equal(chain.pickers[0].selectedOption, undefined);
    assert.equal(chain.form, undefined);
  });

  it("leaves out options whose content is missing", () => {
    const chain = resolvePickerChain(rootConfig, {}, lookupFrom([form("pets")]));
    assert.deepEqual(
      chain.pickers[0].options.map((option) => option.name),
      ["pets"],
    );
  });

  it("leaves out options whose content is neither a form nor a form picker", () => {
    const article = { _id: "parking", type: "portal:site", displayName: "parking", data: {} } as unknown as ContentForm;
    const chain = resolvePickerChain(rootConfig, { _form: "parking" }, lookupFrom([article, form("pets")]));

    assert.deepEqual(
      chain.pickers[0].options.map((option) => option.name),
      ["pets"],
    );
    assert.equal(chain.pickers[0].selectedOption, undefined);
  });

  it("keeps the names of the options when an option before them is hidden", () => {
    const config = toPickerConfig(
      formPicker("p", [
        { text: "Car (private)", contentId: "a" },
        { text: "Boat", contentId: "b" },
        { text: "Car, private", contentId: "c" },
      ]),
    );
    const chain = resolvePickerChain(config, { _form: "car-private-3" }, lookupFrom([form("b"), form("c")]));

    assert.deepEqual(
      chain.pickers[0].options.map((option) => option.name),
      ["boat", "car-private-3"],
    );
    assert.equal(chain.pickers[0].selectedOption?.text, "Car, private");
    assert.equal(chain.form?._id, "c");
  });

  it("selects nothing and shows nothing below for a link to a hidden option", () => {
    const chain = resolvePickerChain(rootConfig, { _form: "parking", "_form-1": "resident-parking" }, lookupFrom([form("pets")]));

    assert.equal(chain.pickers.length, 1);
    assert.equal(chain.pickers[0].selectedOption, undefined);
    assert.equal(chain.form, undefined);
  });

  it("leaves out a missing option in a nested form picker", () => {
    const chain = resolvePickerChain(
      rootConfig,
      { _form: "parking" },
      lookupFrom([parkingPicker, form("visitor"), form("pets")]),
    );

    assert.deepEqual(
      chain.pickers[1].options.map((option) => option.name),
      ["visitor-parking"],
    );
  });
});

describe("toAvailableOptions", () => {
  it("keeps the options whose content is a form or a form picker", () => {
    const options = toPickerOptions(rootConfig);
    assert.deepEqual(toAvailableOptions(options, lookup), options);
    assert.deepEqual(toAvailableOptions(options, lookupFrom([])), []);
  });
});

describe("toHiddenValues", () => {
  it("has the choices of the given pickers", () => {
    const { pickers } = resolvePickerChain(rootConfig, { _form: "parking", "_form-1": "resident-parking" }, lookup);

    assert.deepEqual(toHiddenValues(pickers), [
      { name: "_form", value: "parking" },
      { name: "_form-1", value: "resident-parking" },
    ]);
  });
});

describe("toPickerLevel", () => {
  it("nests the pickers, with the choices above as hidden values, and the form view in the last one", () => {
    const { pickers } = resolvePickerChain(rootConfig, { _form: "parking", "_form-1": "resident-parking" }, lookup);
    const level = toPickerLevel(pickers, "main-0", "<form></form>");

    assert.equal(level.title, "Root title");
    assert.equal(level.text, "<p>Intro</p>");
    assert.equal(level.frameId, "main-0-picker-frame");
    assert.deepEqual(level.hiddenValues, []);
    assert.equal(level.field.id, "main-0-picker-level-0");
    assert.equal(level.field.name, "_form");
    assert.deepEqual(
      level.field.options.map((option) => option.checked),
      [true, false],
    );
    assert.equal(level.formView, undefined);

    assert.equal(level.next?.frameId, "main-0-picker-frame-1");
    assert.equal(level.next?.field.name, "_form-1");
    assert.deepEqual(level.next?.hiddenValues, [{ name: "_form", value: "parking" }]);
    assert.equal(level.next?.formView, "<form></form>");
    assert.equal(level.next?.next, undefined);
  });

  it("clears the levels below when an earlier choice changes", () => {
    // The form for a level only sends the choices above it, so changing the top choice sends no "_form-1"
    const { pickers } = resolvePickerChain(rootConfig, { _form: "pets" }, lookup);
    const level = toPickerLevel(pickers, "main-0", "<form></form>");

    assert.equal(level.next, undefined);
    assert.equal(level.formView, "<form></form>");
  });
});

describe("getPartId", () => {
  it("is made from the part's path, or from the form picker in a fragment (no path)", () => {
    assert.equal(getPartId("/main/0", "root"), "main-0");
    assert.equal(getPartId(undefined, "root"), "form-picker-root");
    assert.equal(getPartId(undefined, "root"), getPartId(undefined, "root"));
  });
});

describe("getReachable", () => {
  it("lists the form picker, the form pickers below it and their forms, each once", () => {
    const shared = formPicker("shared", [{ text: "Pets", contentId: "pets" }]);
    const top = formPicker("top", [
      { text: "Parking", contentId: "parking" },
      { text: "Shared", contentId: "shared" },
      { text: "Pets", contentId: "pets" },
      { text: "Gone", contentId: "deleted" },
    ]);
    const reachable = getReachable(
      top,
      lookupFrom([top, parkingPicker, shared, form("resident"), form("visitor"), form("pets")]),
    );

    assert.deepEqual(
      reachable.formPickers.map((content) => content._id),
      ["top", "parking", "shared"],
    );
    assert.deepEqual(
      reachable.forms.map((content) => content._id),
      ["pets", "resident", "visitor"],
    );
  });

  it("does not list a missing form picker, or the forms only reachable through it", () => {
    const top = formPicker("top", [
      { text: "Parking", contentId: "parking" },
      { text: "Pets", contentId: "pets" },
    ]);
    const reachable = getReachable(top, lookupFrom([top, form("resident"), form("visitor"), form("pets")]));

    assert.deepEqual(
      reachable.formPickers.map((content) => content._id),
      ["top"],
    );
    assert.deepEqual(
      reachable.forms.map((content) => content._id),
      ["pets"],
    );
  });

  it("ends when form pickers point to each other", () => {
    const a = formPicker("a", [{ text: "B", contentId: "b" }]);
    const b = formPicker("b", [{ text: "A", contentId: "a" }]);

    assert.deepEqual(
      getReachable(a, lookupFrom([a, b])).formPickers.map((content) => content._id),
      ["a", "b"],
    );
  });

  it("does not follow the choices in a form picker at the last level", () => {
    const chain = Array.from({ length: MAX_DEPTH + 2 }, (_, index) =>
      formPicker(`p${index}`, [{ text: "Next", contentId: `p${index + 1}` }]),
    );
    const reachable = getReachable(chain[0], lookupFrom(chain));

    // The form pickers at depth 0 to MAX_DEPTH can be shown
    assert.equal(reachable.formPickers.length, MAX_DEPTH + 1);
  });
});
