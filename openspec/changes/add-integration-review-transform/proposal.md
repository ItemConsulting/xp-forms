# Proposal

## Why

The review page lists every visible field as its own row, one label and its answer, in form order ([#42](https://github.com/ItemConsulting/xp-forms/issues/42)). That is the wrong summary when the form asks for one thing through several fields, such as a date split into day, month and year, or when two fields hold the same thing, such as a prepopulated email and a typed one. The developer behind the integration knows how the answers belong together, but has no way to change what the user is asked to check.

## What Changes

- An integration definition gets an optional `review` function. It receives the answers as the review page would list them, as a flat list of rows that each name the section they are listed under, together with the submitted values, the form's locale and the form's id, and returns the rows to show instead.
- With it, a developer can combine several rows into one (for example day, month and year into one formatted date), drop rows (so one of two fields that hold the same data "wins"), relabel rows, reorder them, and move rows to another section or add and drop sections by changing the section a row names.
- The returned rows are used on both the review page and the read-only preview (`?page=0`).
- Display only: the values that are posted, validated, emitted in the submission event and saved are unchanged. Hidden inputs on the review page still carry every field's raw value.
- Answers returned by `review` are still written as text, never markup, and an empty answer still shows "not provided".
- When the integration has no `review` function, or it returns nothing (`undefined` or `null`), the review page lists the answers as today, so an integration can customize only some of its forms. When it throws or returns something unusable, the review page also lists the answers as today, and the error is logged. No existing integration changes behaviour.
- Headless frontends (Guillotine) are out of scope: they build their own review page.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `form-integrations`: the integration definition gains the optional `review` function, with new requirements for what it receives, what it may return, and what happens when it fails.
- `integration-types` (from `add-integration-types-package`): the definition type gains `review`, and the package exports its input and row types.
- `form-view`: the review page and the read-only preview list the rows returned by the integration's `review` function when there is one, grouped under their section titles; the submission is unaffected by it.

## Impact

- **Order of the integration changes**: `add-integration-types-package`, `add-integration-submit-hook`, `add-integration-redirect`, `add-integration-review-transform`. This change is applied last.
- **Integration API** (`FormExtensions` in `packages/lib-forms`, from `add-integration-types-package`): new optional member and its `ReviewRow`/`ReviewInput` types, backwards compatible.
- **Extension loader** (`ExtensionsBean.java`, `FormTypes.java`): a new call that invokes the integration's `review` function with an argument, through `FormTypes.callMember`, which `add-integration-submit-hook` adds for `post`.
- **Review fragment** (`form-page-review.ts`, `form-page-review.freemarker.ts`, `form-page-review.ftlh`): the answers are built as a flat list of rows, passed through the integration, grouped into sections, then rendered; the hidden inputs are built from a separate list of every field, so what `review` drops is still posted.
- **Overlap with `add-integration-submit-hook`**: both add a member to the integration definition. This change's MODIFIED "Integration definition" requirement lists both `post` and `review`, so it is archived after that change.
- **Built-in email integration**: unchanged; it defines no `review`.
- **README**: the "Registering a form type" section documents the new function with the date and "field wins" examples.
