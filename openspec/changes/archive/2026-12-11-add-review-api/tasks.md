# Tasks

## 1. Shared listing

- [x] 1.1 Move the row pipeline out of `cms/form-fragments/form-page-review/form-page-review.ts` into a new `src/main/resources/lib/forms/review-listing.ts`. Move `PageRow`, `ListedRow`, `toPageRows`, `toVisibleRows`, `toInputRows` and `toListedRows`. Add `toListingParams`, `toResolvedPageRows`, `toReviewInput` and `getListedRows(listing, pageRows)`, which keeps the visible rows, calls `getReviewRows` with their input, and passes the result to `toListedRows`. Add a generic `toGroups(items)` that turns a flat list of `{ key, title, item }` into `{ title, items }[]`, putting neighbouring items with the same key under the title of the first of them. Keep the CLAUDE.md rules: top-level functions, no mutation, ES5 helpers. Verify with `npm run check`.
- [x] 1.2 Make the fragment use the shared module. It keeps `toPostedFields` and `toRowIds`, gives each listed row its id, and builds the template's sections with `toGroups`. Move the pipeline tests from `src/test/form-page-review.test.mts` to a new `src/test/review-listing.test.mts`, rewritten for `toGroups`: neighbours share a heading, a moved row, a dropped page, A/B/A, `[]`, the section `""`, and two pages with the same title. Keep the fragment's own tests for posted fields and ids. Verify that `npm test` passes and that the Storybook review stories render unchanged.

## 2. The review API

- [x] 2.1 Add `src/main/resources/lib/forms/api-form.ts` with `getFormIdFromPath(path, apiName)` and `getFormOfSite(req, apiName)`, which returns `{ content, site }` or `undefined`. Move that logic out of `apis/submit/submit.ts`, and make the submit API use it with unchanged behaviour. Unit-test `getFormIdFromPath` (no segment, an encoded id, extra segments after the id) in `src/test/api-form.test.mts`. Verify with `npm test` and `npm run check`.
- [x] 2.2 Add `src/main/resources/apis/review/review.yaml` (allowed for `role:system.everyone`, like submit) and `review.ts`, which exports only `POST`:
  - 404 when `getFormOfSite` gives nothing;
  - throw when the form is not valid;
  - build the listing with `getListedRows`, then group it into `{ sections: [{ title, rows: [{ name?, label, texts }] }] }` with a pure `toReviewListing(listedRows)` in `review-listing.ts`;
  - answer 200 with `application/json` and `Cache-Control: no-store`.

  No validation, spam prevention, submission id, saving, `post` or event, and no `localize`. Add `"review"` to the `apis` of `cms/site.yaml`. Verify with `npm run check` and `./gradlew build`.
- [x] 2.3 Unit-test `toReviewListing` in `src/test/review-listing.test.mts`: rows from `review` without `values` in the output, a row without a name having no `name`, an empty answer giving `texts: []`, `[]` giving `{ sections: [] }`, and the default rows of two same-titled pages giving two sections. Verify with `npm test`.

## 3. Guillotine and docs

- [x] 3.1 In `src/main/resources/guillotine/guillotine.ts`, add `reviewUrl: String!` to the form beside `submitUrl`, with a comment for frontends. Make both resolvers use one function that takes the API's name. Verify with `npm run check`.
- [x] 3.2 In the README's "Headless frontends" section, add a subsection on building the review page. Cover:
  - posting the answers of every page to `reviewUrl` once the visitor reaches the review step, with a `fetch` example;
  - the response shape;
  - that rows are text to escape, a line break starts a new line, and an empty `texts` list needs the frontend's own "not provided" text;
  - that the API validates nothing and sends nothing;
  - that `review` sees the API's request;
  - calling it once per review step, not on every change.

  Add `reviewUrl` to the list of fields and to the example query, and mention in the "Customizing the review page" section that `review` also shapes the review API's answer. Verify by running the example query and `fetch` in task 4.1.
- [x] 3.3 Add a changeset (minor for `xp-forms` only, since the types package follows the app's version) describing the API and `reviewUrl`. Verify that `npx changeset status` lists `xp-forms`.

## 4. Verification

- [x] 4.1 In the xp8testing sandbox, with a temporary test app whose form type has a `review` that combines a date (as in the README), and a form without a form type:
  - query `reviewUrl` through Guillotine;
  - post answers to it and check the sections and rows against the FreeMarker review page for the same answers;
  - check 404 for a form on another site and for an unknown id;
  - check that a GET gets no listing;
  - check that `review` throwing gives the default listing and a logged error;
  - check that posting `_submissionId` to the review API and then to the submit API is handled as a first submission;
  - check that the log has no errors otherwise.

  Clean up the sandbox afterwards.
- [x] 4.2 Verify that `npm run check`, `npm test`, `./gradlew build` and `openspec validate add-review-api --strict` all pass.

## Workflow follow-up

- Apply after `add-integration-review-transform`, which this change builds on, and archive it after that change.
