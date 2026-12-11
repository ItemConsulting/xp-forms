# Proposal

## Why

A form type's `review` function decides what the FreeMarker review page lists. It can combine day, month and year into one date, keep only one of two fields that hold the same thing, relabel rows and move them between sections. A headless frontend that renders the form from Guillotine builds its own review page from the fields it queried. It never sees what `review` returns, so the same form looks different on the two kinds of sites, and the developer has to write the form type's display logic twice.

Guillotine cannot give the rows: they depend on the visitor's answers, which only the frontend holds until it posts them to the submit API. The frontend has to send the answers in. A POST, as the submit API takes, keeps them out of URLs and caches.

## What Changes

- A new `review` API, mounted on the site beside `submit`, at `.../_/no.item.forms:review/<formId>`. A frontend posts the answers of every page to it as form parameters, as it posts them to the submit API.
- It answers with the review listing as JSON: the sections in order, each with its title and its rows (name, label and the texts shown). These are exactly the rows the FreeMarker review page would list for the same answers: the form type's `review` applied, or else the default listing of the visible fields, grouped the same way.
- It is display only. It does not validate the answers, check spam prevention, look at the submission id, save anything, call `post` or emit an event. It answers with what the answers would look like.
- It gives no interface texts: no "not provided" text, no title and no button text. A row without texts is left for the frontend to fill with its own text. The review page's title and button text are already in Guillotine.
- The same checks as the submit API decide which form can be reviewed: the form must be on the site the API is called on (404 otherwise), and it must be valid.
- Guillotine gets `reviewUrl` on the form, beside `submitUrl`.
- The rows are built by the same code as the FreeMarker review page. The pipeline moves out of the review fragment into a shared module.
- README: how a headless frontend builds its review page from the API.

This change builds on `add-integration-review-transform`, which adds `review` and the rows it works on. It is applied after that change.

## Capabilities

### New Capabilities

- `form-review-api`: the API a headless frontend posts a form's answers to, to get the review listing the FreeMarker review page would show, and the URL of it in Guillotine.

### Modified Capabilities

None. The rows `review` gets and returns, and how they are grouped, are those of `add-integration-review-transform`. This change makes them available to another caller.

## Impact

- New: `src/main/resources/apis/review/review.ts` and `review.yaml`, and `review` in the `apis` of `cms/site.yaml`.
- New: a shared module, `lib/forms/review-listing.ts`, with the row pipeline taken from `cms/form-fragments/form-page-review/form-page-review.ts`. The fragment keeps what only the template needs (the posted fields and the row ids).
- The submit API's form lookup (the form id from the path, and the form being on the site) is shared with the new API.
- `guillotine/guillotine.ts`: `reviewUrl` on the form.
- README, unit tests and a changeset.
- No change for forms rendered by the form-view part, for existing headless frontends, or for form types.
