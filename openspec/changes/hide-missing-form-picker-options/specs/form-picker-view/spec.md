# Spec Delta

## MODIFIED Requirements

### Requirement: Choices are kept in the URL

Each choice SHALL be sent as a GET query parameter: `_form` for the first form picker, then `_form-1`, `_form-2` and so on for each nested one. The names start with `_`, which a field name made from a label never does, so they can't clash with the fields of the chosen form. The value of a choice SHALL be derived from the option's text. Opening a URL with these parameters SHALL show the same choices, the same nested form pickers and the same form, while the chosen options are shown.

#### Scenario: Shared link

- **WHEN** a visitor opens a link with `?_form=parking&_form-1=resident-parking`
- **THEN** the option "Parking" is checked in the first form picker, the nested form picker is shown with "Resident parking" checked, and what that option points to is shown below

#### Scenario: Chosen form with a field labelled "Form"

- **WHEN** the chosen form has a field labelled "Form", and the visitor fills it in and posts page 1
- **THEN** the field's value is validated and kept like any other field's, and the choice in the form picker doesn't change

#### Scenario: Unknown value

- **WHEN** a query parameter has a value that matches no option of its form picker
- **THEN** no option is checked in that form picker and nothing is shown below it

#### Scenario: Link from preview to an unpublished form

- **WHEN** a link copied in preview chooses an option whose form is not published, and it is opened on the live site
- **THEN** no option is checked in that form picker and nothing is shown below it

### Requirement: Options as radio buttons

A form picker's options SHALL be shown as one required group of radio buttons, with the form picker's label as its legend, or "Choose form" in the visitor's language when it has none. Options without a text or a target SHALL NOT be shown. An option whose target is not a form or a form picker that exists on the branch being shown and can be read (not published yet, unpublished, archived or deleted) SHALL NOT be shown either.

#### Scenario: Default label

- **WHEN** a form picker without a label is shown in Norwegian
- **THEN** the legend of the radio buttons is "Velg skjema"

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

### Requirement: Each option can be chosen

The value of each option SHALL be unique within its form picker. When several options' texts give the same value, every option after the first SHALL get its position in the list added to the value. Values SHALL be worked out from the options that have a text and a target, before options with a missing target are left out, so an option's value does not change when another option is hidden or shown again.

#### Scenario: Options with texts that give the same value

- **WHEN** a form picker has the options "Car (private)" first and "Car, private" third, and the visitor chooses "Car, private"
- **THEN** the URL has `_form=car-private-3`, "Car, private" is checked, and what it points to is shown below

#### Scenario: Option before it hidden

- **WHEN** a form picker has the options "Car (private)", "Boat" and "Car, private", and "Car (private)" is hidden because its target is missing
- **THEN** "Car, private" still has the value `car-private-3`, and a link with `_form=car-private-3` checks it
