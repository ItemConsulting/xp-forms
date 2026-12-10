# Spec Delta

## ADDED Requirements

### Requirement: Radio group without a legend for form pickers saved without a label

A form picker saved before its label was required, and without a label, SHALL be shown with a radio group that has no legend. This is a stated exception to "every group a legend" in `form-design-principles` ("Principles specified elsewhere"): no text is invented for a missing question, and the content gets a label the next time it is edited, since it can no longer be saved as valid without one.

#### Scenario: Old form picker without a label

- **WHEN** a form picker saved without a label before this change is shown
- **THEN** its radio group has no `<legend>` element

## MODIFIED Requirements

### Requirement: Options as radio buttons

A form picker's options SHALL be shown as one required group of radio buttons, with the form picker's label as its legend. There SHALL be no default label: a form picker without a label SHALL show its radio buttons without a legend. Options without a text or a target SHALL NOT be shown. An option whose target is not a form or a form picker that exists on the branch being shown and can be read (not published yet, unpublished, archived or deleted) SHALL NOT be shown either.

#### Scenario: Default label

- **WHEN** a form picker saved before the label was required, and without a label, is shown in Norwegian
- **THEN** there is no default: its radio buttons are shown without a legend, and "Velg skjema" is not shown

#### Scenario: Editor's label

- **WHEN** a form picker has the label "What do you want to apply for?"
- **THEN** that is the legend of the radio buttons

#### Scenario: Target not published

- **WHEN** a published form picker is shown on the live site, and one of its options points to a form that has never been published
- **THEN** that option is not shown, and the other options are

#### Scenario: Target not published, in preview

- **WHEN** the same form picker is shown in preview or in Content Studio
- **THEN** the option pointing to the unpublished form is shown

#### Scenario: Target deleted

- **WHEN** an option of a nested form picker points to a form that has been deleted or archived
- **THEN** that option is not shown in the nested form picker

#### Scenario: Link to a hidden option

- **WHEN** a visitor opens a link whose `_form` value belongs to an option that is hidden because its target is missing
- **THEN** no option is checked in that form picker and nothing is shown below it

### Requirement: Names shown to editors

The part's display name, description, the labels, help texts and options of its settings, and the button text shown to visitors, SHALL be localized in English, Norwegian, Danish, Finnish and Swedish.

#### Scenario: Visitor on a Swedish site

- **WHEN** a form picker is shown on a site in Swedish
- **THEN** the button is "Välj"

#### Scenario: Editor in Norwegian

- **WHEN** an editor whose Content Studio is in Norwegian opens the part's settings
- **THEN** the heading level setting, its help text and its options are shown in Norwegian
