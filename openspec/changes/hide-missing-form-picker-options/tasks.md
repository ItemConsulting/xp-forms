# Tasks

## 1. Shared option logic

- [ ] 1.1 Add a pure `toAvailableOptions(options, lookup)` to `lib/forms/form-picker.ts` that keeps the options whose target the lookup returns as a `form` or `form-picker` (design.md "The lookup decides, not `exists`"), and use it in `resolvePickerChain` on the result of `toPickerOptions(config)`, so the picker's `options` and the search for `selectedOption` both use only available options; `toPickerOptions` keeps naming as today (from the options that have a text and a target) (design.md "Name first, then filter"). Keep the functions top-level and ES5, as CLAUDE.md asks. Verified by `npm test` passing with new tests in `src/test/form-picker.test.mts`: an option whose target is missing is not among a picker's `options`; an option whose target is neither a form nor a form picker is left out; with "Car (private)", "Boat" and "Car, private" and the first target missing, "Car, private" keeps the name `car-private-3` and `_form=car-private-3` selects it; a link to a hidden option's value selects nothing and shows nothing below; and the existing test "ignores an option whose content is missing" updated to also check that no option is selected.
- [ ] 1.2 Check that `getReachable` still skips targets the lookup does not find, as the `form-picker-guillotine` requirement "Reachable form pickers and forms in Guillotine" states. Verified by a test in `src/test/form-picker.test.mts` where a nested form picker is missing: neither it nor the forms only reachable through it are listed.

## 2. Guillotine

- [ ] 2.1 In `guillotine/guillotine.ts`, have the `forms` resolver of the form picker data return `toAvailableOptions(toPickerOptions({ forms: env.source.forms }), lookupPickerContent)`, and update the comment above the field to say that options whose target is missing on the branch are left out. Verified by `npm run check` passing and, in a sandbox, a Guillotine query of a published form picker with one option pointing to an unpublished form: the option is missing from `data.forms` on master, present on draft, and the other options have the same `name` on both.

## 3. Integration check

- [ ] 3.1 In a sandbox, with the `form-picker-view` part on a published page and a published form picker with three options, where one points to an unpublished form and one to a form that is then deleted: confirm that the live site shows only the remaining option, preview shows the unpublished one too, a link with the hidden option's value checks nothing, and a nested form picker leaves out its missing option. Verified in the browser on master and in preview.
- [ ] 3.2 Since the form picker has not been released (it is in the pending `.changeset/form-picker.md` and `.changeset/form-picker-guillotine.md`, not in `CHANGELOG.md`), add a sentence to each of those two changesets instead of a new one: options whose form or form picker is not published, or has been deleted, are left out, on the site and in Guillotine's `forms` (in `form-picker-guillotine.md`, put it before the closing sentence "The texts are in the form picker's language"). For a changeset that has already been released by then (its text is in `CHANGELOG.md`), add a new patch changeset for that part instead. Then run `npm run check`, `npm test`, `./gradlew build` and `openspec validate hide-missing-form-picker-options --strict`. Verified by all passing.

## Workflow follow-up

- Archive after review; the deltas create `form-picker-guillotine` and modify "Choices are kept in the URL", "Options as radio buttons" and "Each option can be chosen" in `form-picker-view`.
