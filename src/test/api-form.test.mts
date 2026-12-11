import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { getFormIdFromPath } from "/lib/forms/api-form";

describe("getFormIdFromPath", () => {
  it("gives the segment after the API's name", () => {
    assert.equal(getFormIdFromPath("/site/item/master/my-site/_/no.item.forms:review/abc-123", "review"), "abc-123");
  });

  it("gives nothing when the path has no segment after the API's name", () => {
    assert.equal(getFormIdFromPath("/site/item/master/my-site/_/no.item.forms:review/", "review"), undefined);
    assert.equal(getFormIdFromPath("/site/item/master/my-site/_/no.item.forms:review", "review"), undefined);
  });

  it("decodes an encoded id", () => {
    assert.equal(getFormIdFromPath("/_/no.item.forms:submit/a%20b", "submit"), "a b");
  });

  it("ignores segments after the id", () => {
    assert.equal(getFormIdFromPath("/_/no.item.forms:submit/abc/extra", "submit"), "abc");
  });

  it("gives nothing for another API's path", () => {
    assert.equal(getFormIdFromPath("/_/no.item.forms:submit/abc", "review"), undefined);
  });
});
