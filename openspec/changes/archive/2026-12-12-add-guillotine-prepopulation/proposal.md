# Proposal

## Why

A form shown by the `form-view` part starts with the values its integration's `values()` returns, such as the
logged-in user's name and email in the email form type, or the saved settings an integration lets the user change. A
headless frontend that reads the form through Guillotine has no way to get these values, so the same form starts
empty there, and an integration that edits saved data (show the saved values, change them, send) cannot be built
headless at all. This is the one thing a headless frontend lacks that it cannot make up for itself: the frontend
supplies its own texts, and keeps its own state between pages.

## What Changes

- A form in Guillotine (`no_item_forms_Form`) gets a field with the prepopulated values: what its integration's
  `values()` returns, keyed by field name, for the fields of the form only, with each value in the shape the page's
  `validationSchema` describes (a string, or an array of strings for checkboxes). It is an empty object for a form
  without an integration, with an integration that has no `values()` or is not installed, and when `values()` returns
  nothing usable.
- `values()` runs as it does for the `form-view` part: with the form as the current content and its site as the
  current site, and as the user of the request it runs in. Through Guillotine that is the user of the GraphQL
  request, so a value that depends on the visitor (such as the email form type's name and email) is only there when
  the frontend queries Guillotine with the visitor's identity.
- A `values()` that throws is logged, and the field is an empty object, so the rest of the form can still be read. The
  `form-view` part then shows the form without prepopulated values, where it used to fail the page.
- The README's "Headless frontends" section and the TSDoc of `values` in `@item-enonic-types/lib-forms` explain the
  field, that it depends on the visitor, and that it must therefore not be cached or shared between visitors.
- No other change to the `form-view` part, and none to the submit API or the integration's contract: `values()` keeps its signature.

## Capabilities

### New Capabilities

- `form-guillotine`: how a form is exposed through Guillotine to a headless frontend. This change adds its first
  requirement, the prepopulated values. The form's other Guillotine fields (`submitUrl`, `spamPrevention`,
  `validationSchema`) exist but are not specified yet, and are left to a later change.

### Modified Capabilities

- `form-integrations`: "Prepopulating fields" names Guillotine as a second place the values are used, and "Form
  context of the integration's functions" gets a scenario for `values()` run through Guillotine.

## Impact

- `src/main/resources/guillotine/guillotine.ts`: a new field and resolver on `no_item_forms_Form`, using the existing
  `getPrepopulationValues` in `lib/forms/extensions.ts` and the field list from `normalizeFields`.
- `lib/forms/`: a pure function that shapes the values for the form's fields, with unit tests in `src/test/`.
- No Java change: the integration is already called with the form's context when the request is outside any site.
- Docs: README and `packages/lib-forms/src/index.ts`; a changeset for `xp-forms` (the types package follows the app's version).
- GraphQL schema: an added field only, so existing queries keep working.
