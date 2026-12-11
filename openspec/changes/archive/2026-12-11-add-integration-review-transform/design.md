# Design

## Context

See proposal.md for why. The facts that shape the approach:

- `form-page-review.ts` builds the template data in one go. For each form page it lists `getFieldSummaries(page, pageId)`, and for each field it attaches `values` (raw, from the submitted values) and `valuesResolved` (option texts, from `resolveValues`). Hidden fields are in the list with `hidden: true`; the template leaves them out of the listing.
- The template writes the hidden `<input>`s that post the answers by looping over the same `sections[].fields[].values`. If a transform dropped a row from the listing, that answer would no longer be posted.
- The same fragment renders the review page and the read-only preview (`isPreviewReviewPage`), and in Content Studio edit mode it is rendered with every other page.
- An integration lives in another application. The forms application reaches it only through `ExtensionsBean.java` → `FormTypes.java`, which runs that application's `forms/forms.js` with the form's site and locale in the request and reads members of the returned definition. Each bean call runs `extensions(req)` again.
- The integration changes are applied in this order: `add-integration-types-package`, `add-integration-submit-hook`, `add-integration-redirect`, this change. So the contract types live in `packages/lib-forms`, and `add-integration-submit-hook` has already added `post(req)`, the first member function called with an argument, together with `FormTypes.callMember(id, formId, name, argument)` and a record of which argument form crosses intact into the integration's script context.
- Server code follows the functional rules in `CLAUDE.md`: flat data through the pipeline, nest last, no mutation, ES5 only.

## Goals / Non-Goals

**Goals:**

- One optional function on the integration definition decides what the review page and the read-only preview list.
- What is posted, validated, saved and emitted is exactly what it is today, whatever `review` returns.
- A failing `review` never stops the user from submitting.

**Non-Goals:**

- Exposing the customized listing through Guillotine.
- Letting editors configure combining or precedence on the form content.
- Rich content in a row (links, markup, images). Rows are text.
- Changing the error summary on the review page; its links still lead to the fields on their form pages.

## Decisions

### `review(input)` is a member function of the definition

It sits beside `values()` and `post()` on `FormExtension` in `packages/lib-forms`, with its types exported from the package:

```ts
type ReviewRow = {
  section: string;               // the heading the row is listed under; the page title by default
  name?: string;                 // always set on input rows
  label: string;
  values?: string[];             // raw values; always set on input rows
  texts: string[];               // what is shown
};
type ReviewInput = {
  rows: ReviewRow[];             // as the review page would list them, in order
  values: SubmittedValues;       // the values of the form's fields, hidden fields included (toSubmitParams); no _submissionId, page, honeypot or Turnstile token
  locale: string;                // the form's language, for formatting
  formId: string;
};
review?: (input: ReviewInput) => ReviewRow[] | null | undefined;
```

`values` on a row are the raw values (`12`, `no`), `texts` what is shown (`12`, `Norway`). A returned row needs `section`, `label` and `texts`; `name`, when given, must be a string (it is used for the row's id); `values` is ignored when listing; both are only kept so the developer can return input rows unchanged.

- *Alternative: nested sections (`{ title, rows }[]`).* Rejected: the developer would have to walk and rebuild a tree to combine or drop rows, and moving a row to another heading means taking it out of one array and putting it into another. A flat list is a plain `filter`/`map`/`reduce`, follows the "prefer flat data, nest last" rule in CLAUDE.md, and the nesting is done once, by the fragment, after `review`.
- *Alternative: separate `combine` and `precedence` options (declarative).* Rejected: the issue's date example needs formatting code anyway, and one function covers both cases plus relabelling and reordering.
- *Alternative: a function per row.* Rejected: combining needs several rows at once.

### The input is the default listing, without hidden fields

`rows` holds one row per visible field, in form order, with `section` set to the title of the field's page. Rows for hidden fields are not in it, so a page with only hidden fields contributes nothing, matching what the user would see. `input.values` is the saved and posted values reduced to the form's field names with `toSubmitParams` from `add-integration-submit-hook`, so the honeypot field, a used Turnstile token and other parameters that are not fields never reach `review`. Hidden values are still reachable through `input.values`, for example to combine a hidden `currency` with a visible `amount`.

### Rows are grouped into sections last

After `review`, neighbouring rows with the same `section` are listed under one heading with that title, in the order returned. A heading exists only for a run of at least one row, so:

- dropping every row of a page removes its heading (and the "page with only hidden fields" rule holds after the transform too);
- giving rows a new `section` value adds a heading;
- changing a row's `section` moves it under another heading, as long as it is placed next to that heading's rows;
- returning `[]` lists no answers; the title, back link and submit button remain;
- a run of rows whose `section` is `""` is listed without a heading, rather than under an empty heading element. Page titles are required on the form content, so this only happens when `review` returns such rows.

- *Alternative: group all rows with the same `section`, wherever they are.* Rejected: it reorders what the developer returned, and makes it impossible to repeat a heading on purpose.

### The posted values are decoupled from the listing

The hidden `<input>`s are built from a separate flat list, `postedFields: { name, values }[]`, taken from the default listing before `review` runs (hidden fields included, same order as today). The template loops over `postedFields` for the inputs and over `sections` only for the `<dl>`. This is what makes the change display-only, and it keeps today's posting behaviour byte for byte.

The `_submissionId` hidden input from `add-integration-redirect` is not a field, so it is not in `postedFields`: the template keeps writing it as its own input beside them, unchanged. The form's `data-turbo="false"` attribute and the `PageReview` flag that sets it (from the integration's `hasPost`), and the `data-submit-once` attribute, which every review page has, also come from that change and stay as they are. It is also not in `input.values`, since `add-integration-redirect` strips it from the values before the review listing.

- *Alternative: post from `values` (the submitted values map).* Would also post values for fields no longer on the form. Not this change's business.

### The fragment becomes a pipeline

`process` in `form-page-review.ts` is split along the CLAUDE.md lines:

1. `toPageRows(pages, values, resolvedValues)` → a flat list of rows tagged with their page index and `hidden` (pure).
2. `toPostedFields(rows)` → the hidden inputs (pure).
3. `toVisibleRows(rows)` → the rows of the fields the user saw, hidden fields left out (pure), and `toInputRows(rows)` → the same as `ReviewRow`s, without the page index and `hidden`, as `review` gets them (pure).
4. `getReviewRows(integrationId, formId, input)` → calls the integration, returns `undefined` when there is none, it returns nothing or it fails (the only XP call; in `lib/forms/extensions.ts`).
5. `toCheckedRows(returned)` → validates the shape: `undefined` for `null` or `undefined` (use the default, log nothing), `{ rows }` when usable, and `{ problem }` on anything else, which the caller logs with the integration id (pure, unit-tested).
6. `toListedRows(visibleRows, reviewRows)` → the rows to list, each with the key of its heading (pure): checked rows from `review` take their `section` as the key; without them, the visible rows from step 3 take their page index, so each page keeps its own heading as today. `getListedRows` in the fragment makes the call of step 4 and passes its result here.
7. `toReviewSections(listedRows, pageId)` → the rows nested into sections, neighbouring rows with the same key under one heading, as described above (pure); the only nesting step.
8. Build `PageReview` from the sections.

The template's `Field` becomes `{ id, label, texts }`. `pageId` is the review page's own id (`${partId}-page-${reviewPageNumber}`), as today, not the page the field came from, so rows returned by `review` need no page. `id` is `${pageId}-${name}` when the row has a name and the name is unique among the listed rows, as today, otherwise `${pageId}-row-${index}`, so `<dt>` ids stay unique for rows without a name and for rows `review` gives the same name. (A form with a field name used twice fails the form check, `FormChecks.checkDuplicateNames`, so it is not a case this change handles.)

The error summary does not depend on these ids. On the review page, `errorLinks` maps every field name of the form to the field on its form page, so field errors never link into the listing. The fallback anchor `#<pageId>-<key>` is only used for keys that are not fields (the Turnstile error), which have no row. Since `add-integration-submit-hook` (applied before this change), those are rendered without a link anyway.

### The bean gets `getReviewRows(id, formId, input)`

It calls `review` inside the `PortalRequestAccessor.callWith` that runs `extensions(req)`, as `values` and `post` are called since `add-integration-submit-hook`: find the definition by full id, check that `review` is a function, call it with the input, and return `{ result }` with what it returned, or `null`. The result is wrapped so that whatever `review` returned (a list, but also a string or a number) reaches `toCheckedRows` as it is, to be rejected there with a problem. Exceptions are caught and logged with the integration id, and the bean returns `null`, as it does when `review` returns `undefined` or `null`. The TypeScript side treats `null` as "use the default" without logging again; only a non-null result that `toCheckedRows` rejects (its `problem`) is logged there. The call goes through `FormTypes.callMember(id, formId, "review", argument)`, where `argument` is a builder that ignores the request and locale and returns `input` in the form recorded by `add-integration-submit-hook` task 1.1 for arguments that cross into the integration's app, added by `add-integration-submit-hook`, so `review` runs in the form's context like the other member functions (`getContent()` is the form), so the argument crosses contexts the way that change settled.

### Validation of the returned value

`undefined` or `null` means "no customization": the default listing is used and nothing is logged. That is what the return type allows, and it lets an integration customize only some forms (for example by `input.formId`) and return nothing for the rest.

Usable: an array of objects, each with a string `section` (empty allowed, see below), a non-empty string `label`, an array of strings `texts`, and a `name` that is a string when it is given. Anything else rejects the whole result and is logged with the integration id, so the user never sees a half-customized page. A row with `texts: []` is valid and shows "not provided". An empty array is valid and lists no answers.

- *Alternative: drop only the bad rows.* Rejected: if the combined date row were the bad one, the page would show neither the date nor the three fields it replaced.

### Escaping is unchanged

Rows go through the same template path as today (FreeMarker auto-escaping in `.ftlh`, `\n` split into `<br>`), so labels, titles and texts from `review` are text.

## Risks / Trade-offs

- **`review` runs `extensions(req)` again** on every review page and preview render, adding one more run of the integration's script per request (on top of `getFormType` and `getPrepopulationValues`). → Accepted; same cost model as `values()`. A later change can resolve the definition once per request.
- **The user checks something other than what is sent.** A combined date shows "12 March 1990" while `day`, `month`, `year` are sent. → That is the point of the feature; the README states that `review` must not change meaning, only presentation.
- **Changing the `PageReview`/`Field` types breaks custom templates** that override `form-page-review.ftlh`. → None are supported today; mention in the changeset.
- **`add-integration-submit-hook` also modifies the "Integration definition" requirement** (it adds `post`). → This change is applied and archived after it, so its MODIFIED block already lists both `post` and `review`, and its "Minimal definition" scenario merges both outcomes.
- **Two neighbouring pages with the same title are listed under one heading** after grouping, where today they get one heading each. → Rare, and the developer can tell them apart by changing `section` in `review`. Forms without a `review` function keep one heading per page, because the default listing is grouped by page, not by title.
- **A slow `review`** (for example one that fetches labels from an API) delays the review page. → Documented; same trade-off as `values()`.

## Migration Plan

Additive. Integrations without `review` get the same page as today (apart from the internal template data shape). Deploy the forms application first; integrations adopt `review` when they need it. Rolling back makes `review` ignored.
