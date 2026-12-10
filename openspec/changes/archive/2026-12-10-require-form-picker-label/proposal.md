# Proposal

## Why

A form picker's label is the question its radio buttons answer, such as "What do you want to apply for?". Today it is optional, and when it is left empty the visitor sees the generic "Choose form". That fallback hides a missing question: the editor is never asked for one, and visitors get a legend that says nothing about the choice. The label should be written by the editor for every form picker.

## What Changes

- The `label` field of the `form-picker` content type is required (`occurrences.min: 1`). Content Studio does not let an editor save a form picker as valid, or publish it, without a label. The help text no longer mentions a default.
- There is no fallback label anywhere. The phrase `part.formPickerView.label` ("Choose form" and its translations) is removed.
- A form picker saved before this change without a label is still served: the part shows its radio buttons without a legend, and Guillotine's `label` is `null`. It gets a label the next time an editor edits and publishes it, since it can then no longer be saved as valid without one.
- The Guillotine field `label` of a form picker's data is a nullable `String`, `null` for a form picker without a label, instead of the non-null `String!` with "Choose form" filled in. Neither the form picker nor its Guillotine fields have been released yet (they are in the pending changesets `form-picker.md` and `form-picker-guillotine.md`), so this is not a breaking change for any release; the pending changesets are reworded instead of adding a new one.

## Capabilities

### New Capabilities

(none)

### Modified Capabilities

- `form-picker-content-type`: "Label of the options" makes the label required, without a default.
- `form-picker-view`: "Options as radio buttons" uses the label as the legend with no default, and shows no legend for a form picker saved without one; "Names shown to editors" no longer lists a default label; a new requirement states that a missing legend on such old form pickers is an exception to `form-design-principles`.
- `form-picker-guillotine` (created by `hide-missing-form-picker-options`): a new requirement for the `label` field.

## Impact

- `cms/content-types/form-picker/form-picker.yaml`: `label` gets `occurrences.min: 1` and a new help text.
- `cms/parts/form-picker-view/form-picker-view.ftlh` and `.freemarker.ts`: no fallback to the phrase; a radio group whose label is empty renders without a `<legend>`.
- `cms/form-fragments/input-radiobuttons/input-radiobuttons.ftlh`: renders the `<legend>` only when the label has content (form fields always have a label, so nothing changes for them).
- `guillotine/guillotine.ts`: the `label` override and its resolver with the fallback are removed, so Guillotine's generated nullable `String` is served.
- `i18n/phrases*.properties` (six files): `part.formPickerView.label` removed, `contentType.formPicker.labelHelpText` reworded.
- Existing content is not migrated.
- `.changeset/form-picker.md` and `.changeset/form-picker-guillotine.md`: reworded (required label; `label` without a filled-in default).
- `CLAUDE.md`: its localization example uses `part.formPickerView.label`, which is removed; the example is changed to another phrase.
- `form-picker-view.stories.ts` and `input-radiobuttons.stories.ts`: labels added where they model a form picker, and the story template tolerates a missing label.
- **Order:** this change modifies "Options as radio buttons", which `hide-missing-form-picker-options` also modifies, "Names shown to editors", which `add-form-picker-heading-level` also modifies, and the `form-picker-guillotine` capability that `hide-missing-form-picker-options` creates. It is written on top of both and must be archived after them.
