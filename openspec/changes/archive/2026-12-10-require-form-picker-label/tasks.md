# Tasks

Apply after `hide-missing-form-picker-options` and `add-form-picker-heading-level` (proposal.md "Order").

## 0. Setup

- [x] 0.1 Before deploying any task of this change, in a sandbox running the app as it is, create and publish a form picker without a label, and export it (or note its id) for the checks in 3.1 and 4.1. Verified by the form picker existing on master without a label.

## 1. Content type

- [x] 1.1 In `cms/content-types/form-picker/form-picker.yaml`, set the `label` field's `occurrences.min` to 1, and change its help text to "The question shown above the radio buttons, for example \"What do you want to apply for?\"". Reword `contentType.formPicker.labelHelpText` the same way in all six `i18n/phrases*.properties` files, dropping the sentence about the default. Verified by `./gradlew build` passing (the generated `FormPicker` type then has a required `label`) and, in a sandbox, saving a new form picker without a label being marked invalid and not publishable, and with a label being valid.

## 2. No fallback on the site

- [x] 2.1 In `cms/form-fragments/input-radiobuttons/input-radiobuttons.ftlh`, render the `<legend>` only when `field.label?has_content`, and make `label` optional in `InputRadioButtons` (`input-radiobuttons.freemarker.ts`). In `cms/parts/form-picker-view/form-picker-view.ftlh`, pass `level.field` to `RadioButtons.render` without the `portal.localize("part.formPickerView.label")` fallback, and in `form-picker-view.freemarker.ts` replace `Omit<InputRadioButtons, "label"> & { label?: string }` with `InputRadioButtons` and remove the comment about the default; keep `PickerConfig.label` in `lib/forms/form-picker.ts` optional, with a comment that content saved before the label was required may have none (design.md "No legend for a missing label"). Change `CLAUDE.md`'s localization example, which uses that phrase, to an illustrative one such as `${submitButtonText!portal.localize("part.formView.submit")}` (no template has such a fallback once this one is gone; `form-page-form.ts` still localizes the submit button in TypeScript, and moving that is not part of this change). In the stories, change the template in `input-radiobuttons.stories.ts` to `"label": label!` and `"helpText": helpText!` (an undefined variable fails FreeMarker, and `npm run check` does not type-check stories), and give every form picker in `form-picker-view.stories.ts` a `label` (today the top picker of `formPickerView` and the nested level of `nestedFormPickerView` rely on the default), including the h1 and h2 stories `add-form-picker-heading-level` adds. Verified by `npm run check` and `npm test` passing, a story in `input-radiobuttons.stories.ts` for a group without a label (no `<legend>`), the existing stories showing their legends.

## 3. No fallback in Guillotine

- [x] 3.1 In `guillotine/guillotine.ts`, remove the `label` entry of `params.modifyFields` in `OBJECT_TYPE_FORM_PICKER_DATA` and the `label` resolver that falls back to the phrase (design.md "Guillotine serves the stored value"). Then, with both fallbacks gone, remove `part.formPickerView.label` from all six phrase files. Verified by `npm run check` passing, `grep -rn "part.formPickerView.label" src` finding nothing, the schema showing `data.label` as `String` (not `String!`), and, in a sandbox, a Guillotine query of a form picker with a label returning it, and of the form picker from task 0.1 returning `label: null`.

## 4. Integration check

- [x] 4.1 In the sandbox, with the form picker from task 0.1, confirm the part shows its radio buttons without a legend and without "Choose form", that a form picker with a label shows it as the legend, and that opening the old form picker in Content Studio marks the label as required. Verified in the browser.
- [x] 4.2 Reword the pending changesets instead of adding one, since the form picker has not been released (design.md "Guillotine serves the stored value"): in `.changeset/form-picker-guillotine.md`, replace "its label with \"Choose form\" filled in when the editor gave none" with the label as the editor wrote it (`null` when missing), and change the sentence "The texts are in the form picker's language" (wherever it is after `hide-missing-form-picker-options` added its sentence) to say that `submitButtonText` is in the form picker's language; in `.changeset/form-picker.md`, add that each form picker has a required label, the question shown above its options. Handle each changeset on its own: if one has already been released by then (its text is in `CHANGELOG.md`), leave it and add a new changeset for its part instead; for `form-picker-guillotine.md`, name the `label` change as breaking, as `minor` while in beta pre mode (`.changeset/pre.json`) and `major` after a stable release. Run `npm run check`, `npm test`, `./gradlew build` and `openspec validate require-form-picker-label --strict`. Verified by all passing.

## Workflow follow-up

- Archive after `hide-missing-form-picker-options` and `add-form-picker-heading-level`. The delta modifies "Label of the options" in `form-picker-content-type`, "Options as radio buttons" and "Names shown to editors" in `form-picker-view`, adds "Radio group without a legend for form pickers saved without a label" to `form-picker-view`, and adds "Label in Guillotine" to `form-picker-guillotine`.
