# Design

## Context

See proposal.md for why. The current code this builds on:

- **The review fragment** (`cms/form-fragments/form-page-review/form-page-review.ts`, from `add-integration-review-transform`) builds the listing as a pipeline:
  1. `toPageRows` makes one row per field, hidden fields included;
  2. `toVisibleRows` keeps the rows of the fields the user saw;
  3. `getReviewRows` calls the form type's `review`;
  4. `toListedRows` gives each row the key of its heading;
  5. `toReviewSections` groups the rows and makes the template's fields, with ids.

  The rows are pure data, and only step 3 calls XP.
- **The submit API** (`apis/submit/submit.ts`):
  - takes the form id from the path after `/no.item.forms:submit/`;
  - looks the form up, and answers 404 unless it is a form on the site the API is called on;
  - throws on a form that is not valid;
  - takes the values from `req.params`.

  `cms/site.yaml` mounts it, and Guillotine gives its URL as `submitUrl`, made with `apiUrl` from the form's site.
- **Answers:** the values reach `review` through `toSubmitParams(values, fields)`, which keeps only the form's fields. The texts of the default rows come from `resolveValues(values, fields)`.

## Goals / Non-Goals

**Goals:**

- One implementation of the listing, used by both the review page and the API, so they cannot drift apart.
- The API answers in the shape a frontend renders directly: sections in order, rows in order.

**Non-Goals:**

- Validation results. The frontend validates each page against the page's `validationSchema` from Guillotine, and the submit API validates again.
- A listing of the answers a visitor saved in the form-view part's session. The API only lists what is posted to it.
- A preview of the success page, or of where `post` would redirect.

## Decisions

### A POST API beside `submit`, not a Guillotine field

The answers are the visitor's personal data. A Guillotine field with the answers as an argument puts them in the query, which a frontend may send with GET, and which caches and logs keep. A POST with form parameters is the same as what the frontend already does for the submit API. It also lets the API reuse the submit API's request handling: the form id from the path, the site check, and `req.params` as `SubmittedValues`.

- *Alternative: `reviewRows(values: Json!)` on the form in Guillotine.* Rejected for the reasons above, and because Guillotine runs at the project's root, not on the site, so the form type would get another request than on the review page.

### The response is nested into sections

The API answers with `{ sections: [{ title, rows: [{ name?, label, texts }] }] }`, grouped exactly as the review page groups. A flat list with `section` on each row cannot tell two neighbouring pages with the same title apart: the default listing gives each page its own heading, by page index, and that key is not in the row. Nesting on the server keeps one grouping rule in one place.

Rows do not carry the raw `values`. The frontend already has them, since it posted them. The row's `name` is enough to link a row back to the page with its field.

- *Alternative: a flat list of rows with `section`, which the frontend groups.* Rejected: it loses the page boundary, and every frontend would have to reimplement the grouping.

### The pipeline moves to `lib/forms/review-listing.ts`

These parts move out of the fragment:

- the types `PageRow` and `ListedRow`;
- `toPageRows`, `toVisibleRows`, `toInputRows` and `toListedRows`;
- `toListingParams(content, values, locale)`, which gives both callers the same `{ content, values, locale, fields }`;
- `toResolvedPageRows(listing)`, which makes the page rows of a form from its submitted values, resolved to the texts shown for them;
- `toReviewInput(listing, visibleRows)`, the input of `review` (pure);
- a reading function, `getListedRows(listing, pageRows)`, which keeps the visible rows, calls `getReviewRows` with their input, and returns the listed rows;
- a generic grouping step, `toGroups(items)`. It takes a flat list of `{ key, title, item }` and returns `{ title, items }[]`, with neighbouring items that share a key under one title, the title of the first of them.

Each caller maps rows to its own item before grouping:

- **The fragment** gives each listed row an id first (`toRowIds` stays in the fragment, since ids are a template concern), then groups `{ id, label, texts }`. `toPostedFields` also stays in the fragment, since only the template posts.
- **The API** groups `{ name, label, texts }` items.

Grouping stays the last step for both, as CLAUDE.md asks.

- *Alternative: the API calls the fragment's `process` and parses the HTML.* No.
- *Alternative: keep `toReviewSections` returning template fields and map them back.* Rejected: the ids would leak into the API, and the API would depend on the template's types.

### The form lookup is shared with the submit API

`getFormIdFromPath` is generalized to take the API's name. The names live in the same module, `SUBMIT_API` and `REVIEW_API`, with `toApiKey` for the full key (`no.item.forms:review`) that Guillotine's URLs use. A reading function, `getFormOfSite(req, apiName)`, returns `{ content, site }` for a form on the site the API is called on, or `undefined`. Both APIs use it, and answer 404 for `undefined`. It lives in `lib/forms/api-form.ts`. The submit API's behaviour is unchanged. The valid check stays in each API, as a thrown error, so a form with errors gives a 500 in both, as today.

### What the API reads from the request

The API reads only `req.params`, which `toSubmitParams` and `toPageRows` reduce to the form's fields. That is how `_submissionId`, the honeypot field, the Turnstile token and any other parameter are ignored without the API naming them. The locale is the form's, from `getLocale({ content, site })`, as in the submit API. No phrases are localized, since the answer has no interface texts.

### `review` runs in the API's request

As with `post` through the submit API, `FormTypes.callMember` runs `review` in the form's context, with the API's request as the request. A `review` that looks at the request sees the API's path. The README says so, as it does for `post`.

### `reviewUrl` in Guillotine is made like `submitUrl`

`reviewUrl` is made with `apiUrl({ api: "review", path: formId, type: "absolute", baseUrl })` from the form's site, as `submitUrl` is. The two resolvers share a function that takes the API's name.

## Risks / Trade-offs

- [A slow `review` delays the answer] → Same as on the review page. The README's advice to keep `review` fast covers both.
- [Anyone can post to the API for any form on the site] → It only echoes back the posted answers in the form's display shape, and runs the form type's `review`, which must not have side effects ("display only" in the README). It reads nothing the visitor did not post. That is no more than the review page itself exposes.
- [The API runs `review` for each call, so a frontend that calls it on every keystroke loads the server] → The README says to call it once, when the visitor reaches the review step.
- [A frontend may still render the default listing itself, not from the API] → That keeps working. The API is opt-in.

## Migration Plan

Additive. Sites get the API when they update the application, since `cms/site.yaml` mounts it. To roll back, remove the API from `cms/site.yaml`; nothing is stored.
