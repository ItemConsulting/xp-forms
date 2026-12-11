import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { type PageRedirectParams, shouldRedirectToFirstPage } from "/lib/forms/page-redirect";

// A form with three form pages and a review page: page 4 is the review page and page 5 the success page
const params: PageRedirectParams = {
  method: "GET",
  mode: "live",
  embedded: false,
  pageNumber: 3,
  totalPages: 5,
  hasSavedAnswers: false,
};

describe("shouldRedirectToFirstPage", () => {
  it("redirects page 3 without saved answers", () => {
    assert.equal(shouldRedirectToFirstPage(params), true);
  });

  it("redirects the review page without saved answers", () => {
    assert.equal(shouldRedirectToFirstPage({ ...params, pageNumber: 4 }), true);
  });

  it("shows page 3 with saved answers", () => {
    assert.equal(shouldRedirectToFirstPage({ ...params, hasSavedAnswers: true }), false);
  });

  it("never redirects page 1, which the preview's edit link goes to, whatever the First page setting", () => {
    // With "First page" at "Form" or at "Preview", page 1 is requested as page=1
    assert.equal(shouldRedirectToFirstPage({ ...params, pageNumber: 1 }), false);
  });

  it("shows the success page and the read-only preview", () => {
    assert.equal(shouldRedirectToFirstPage({ ...params, pageNumber: 5 }), false);
    assert.equal(shouldRedirectToFirstPage({ ...params, pageNumber: 0 }), false);
    assert.equal(shouldRedirectToFirstPage({ ...params, pageNumber: -1 }), false);
  });

  it("leaves posts, Content Studio's edit mode and the form picker alone", () => {
    assert.equal(shouldRedirectToFirstPage({ ...params, method: "POST" }), false);
    assert.equal(shouldRedirectToFirstPage({ ...params, mode: "edit" }), false);
    assert.equal(shouldRedirectToFirstPage({ ...params, embedded: true }), false);
  });
});
