# Design

## Context

The `label` field of `form-picker.yaml` has `occurrences.min: 0`. When it is empty, the default "Choose form" is used:

- In `form-picker-view.ftlh`: `level.field.label!portal.localize("part.formPickerView.label")`, passed to the shared `input-radiobuttons.ftlh` macro, which always renders `<legend class="ds-label">${field.label}</legend>`.
- In `guillotine/guillotine.ts`: the `label` field of the form picker data is overridden as `nonNull(GraphQLString)`, and its resolver returns `env.source.label ?? localize({ key: "part.formPickerView.label", … })`.

`lib/forms/form-picker.ts` passes `formPicker.data.label` through as it is, so it is `undefined` when the content has none. `InputRadioButtons.label` in `input-radiobuttons.freemarker.ts` is a required `string`.

XP checks `occurrences.min` when content is saved and published: content without the value is marked invalid in Content Studio and cannot be published. It does not touch content that already exists, so published form pickers without a label keep being served until someone edits them.

## Goals / Non-Goals

**Goals:**
- Every form picker an editor saves from now on as valid has a label.
- No text is ever invented for a missing label, on the site or in Guillotine.

**Non-Goals:**
- Migrating existing content, or refusing to render a form picker without a label. Such content shows its radio buttons without a legend until it is edited.
- Making any other form picker field required.

## Decisions

### No legend for a missing label

`input-radiobuttons.ftlh` renders the `<legend>` only when `field.label?has_content`, and `InputRadioButtons.label` becomes optional. Form fields always pass a label (their own label is required in the form content type), so they are unaffected; only a form picker saved before this change reaches the empty case. The form picker template passes `level.field` as it is, with no `+ { "label": … }` fallback.

- *Alternative: render an empty `<legend>`.* Rejected: an empty legend gives an empty accessible name and shows an empty label row.
- *Alternative: keep `label` required in the fragment and branch in the form picker template.* Rejected: the fragment is the one place that renders the legend.

### Guillotine serves the stored value

The `label` override in `OBJECT_TYPE_FORM_PICKER_DATA` and the `label` resolver with the fallback are removed. Guillotine's generated type for a `TextLine` is a nullable `String` whatever its `occurrences.min` (task 3.1 checks the schema), resolved from the stored data, which is what the spec asks for. The comment describing the default goes with them.

The non-null `label` has not been released: the form picker's Guillotine fields are still in the pending changeset `form-picker-guillotine.md`, which says its label has "Choose form" filled in when the editor gave none. That changeset is reworded rather than a breaking change announced on top of it.

### The phrase is removed, the help text reworded

`part.formPickerView.label` is used only by the two fallbacks (and as the example in `CLAUDE.md`), so it is removed from all six phrase files. `contentType.formPicker.labelHelpText` loses its "Defaults to …" sentence in every language, and keeps the example question.

## Risks / Trade-offs

- **A radio group without a legend has no accessible name.** → It only happens for content saved before this change; the label is required on the next save. The changeset says the label is required, so site owners know to give older form pickers one.
- **Headless frontends built against an unreleased snapshot with `label: String!`.** → They must handle `null`; nothing released promised otherwise.
- **The generated `FormPicker.label` becomes `string` after task 1.1, but content saved earlier still has none.** → `PickerConfig.label` in `lib/forms/form-picker.ts` stays optional, with a comment saying why, and the template checks `?has_content`.
- **An editor opens an old form picker for an unrelated edit.** → Content Studio shows the label as required, and the content cannot be published until a label is given. That is the intended way existing content gets labels.
