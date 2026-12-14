# Tasks

## 1. Shaping the values

- [x] 1.1 Add `toPrepopulatedValues(fields, values)` in a new `src/main/resources/lib/forms/prepopulation.ts`: a pure, ES5-safe function (no `Object.assign`, `find` or `flatMap`; helpers from `/lib/forms/arrays`) that keeps only the names of the form's fields, gives checkboxes an array of strings and every other field (hidden included) its first value as a string, turns numbers and booleans into text, and leaves out null, undefined, empty strings, objects and nested arrays. Verify with `npm run check`.
- [x] 1.2 Add `src/test/prepopulation.test.mts` covering each scenario of "Prepopulated values in Guillotine" and "Shape of the prepopulated values" in `specs/form-guillotine/spec.md` (a name the form lacks, a hidden field, checkboxes from one value, a text field from several values, a number, null, an empty string, an object, `undefined` returned), and verify `npm test` passes.

## 2. The Guillotine field

- [x] 2.1 In `src/main/resources/guillotine/guillotine.ts`, add `prepopulatedValues: Json!` to `no_item_forms_Form` in its creation callback, with a comment for frontends (keys and shapes as in `validationSchema`, empty object when there is nothing, depends on the requesting user so it must not be cached or shared between visitors). Add its resolver: `{}` without an integration id; otherwise `getPrepopulationValues(integrationId, formId)` and `normalizeFields(form)` passed to `toPrepopulatedValues`. Keep the resolver free of shaping logic. Verify with `npm run check`.
- [x] 2.2 Catch an exception from `values()` in `ExtensionsBean.getPrepopulationValues`, as the `post` and `review` calls are caught there: log it, with its stack, naming the form type's id and the form's id, and give nothing, so that Guillotine gives `{}` and the form-view part shows the form without prepopulated values. Verify with `npm run check`, and in task 4.1.
- [x] 2.3 Document the field in the README's "Headless frontends" section: add `prepopulatedValues` to the list of changes to `data`'s form (not to the main example query, which can be cached: the field gets an example query of its own), explain its keys and shapes (the same as the normalized values validated against `validationSchema`), that values depending on the visitor need the visitor's identity on the Guillotine request, that it must be queried in a request that is not cached or shared between visitors (with a `cache: "no-store"` example), and to ask for it only on the form the visitor chose rather than on every form in `reachableForms`. Verify that the example query runs as written in task 4.1.
- [x] 2.4 Update the TSDoc of `values` in `packages/lib-forms/src/index.ts`: it also runs when a headless frontend reads the form's `prepopulatedValues` through Guillotine, as the user of that request, with the form and its site as the current content and site. Verify with `npm run check` (the `check:types:lib-forms` step).
- [x] 2.5 Add a changeset (minor for `xp-forms` only, since the types package follows the app's version) describing the new field, and verify `npx changeset status` lists `xp-forms`.

## 3. Checks

- [x] 3.1 Verify `npm run check`, `npm test`, `./gradlew build` and `openspec validate add-guillotine-prepopulation --strict` all pass.

## 4. Sandbox verification

- [x] 4.1 Deploy the build to the xp8testing sandbox with a temporary test integration and test forms (removed again afterwards), and query Guillotine (`com.enonic.app.guillotine`, installed there) on draft and master. Verify each scenario in `specs/form-guillotine/spec.md` and the Guillotine scenarios in `specs/form-integrations/spec.md`: the email form type's `name` and `email` with a logged-in user and missing anonymously; a name the form lacks left out; a hidden field included; checkboxes as an array; `{}` without an integration, with an integration without `values()`, and with a `values()` that returns undefined; a throwing `values()` gives `{}`, the rest of the answer, and a logged error; `getSiteConfig()` in `values()` reads the form's site; draft and master give the form on their branch; the README's example query runs as written; and a query without `prepopulatedValues` does not call `values()` (no log line from the test integration).
- [x] 4.2 Verify the `form-view` part still prepopulates the email form for a logged-in user, unchanged.

## Workflow follow-up

- Sync the delta specs and archive the change once it has been reviewed.
