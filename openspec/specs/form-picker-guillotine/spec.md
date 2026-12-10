# form-picker-guillotine Specification

## Purpose

How a form picker is exposed through Guillotine, so a headless frontend can show its options and follow the visitor's choices to the right form itself.

## Requirements

### Requirement: Form picker options in Guillotine

A form picker's `data.forms` field SHALL list only the options that have a text and a target, and whose target is a form or a form picker that exists on the queried branch and can be read. Each option SHALL have its text, its target's content id and its value (`name`), the same value the `form-picker-view` part uses for it.

#### Scenario: Unpublished form on master

- **WHEN** a frontend queries a published form picker on master, and one option points to a form that has never been published
- **THEN** that option is not in `data.forms`, and the other options are

#### Scenario: Unpublished form on draft

- **WHEN** the same form picker is queried on draft
- **THEN** the option pointing to the unpublished form is in `data.forms`

#### Scenario: Deleted target

- **WHEN** an option points to a form picker that has been deleted or archived
- **THEN** that option is not in `data.forms`

#### Scenario: Values are the site's values

- **WHEN** a form picker has the options "Car (private)", "Boat" and "Car, private", and "Boat" points to a form that is missing on the branch
- **THEN** `data.forms` has "Car (private)" with the value `car-private` and "Car, private" with the value `car-private-3`, as on the site

### Requirement: Reachable form pickers and forms in Guillotine

A form picker's `reachableFormPickers` and `reachableForms` SHALL list only content that exists on the queried branch and can be read: the form picker itself first, then the form pickers and forms that can be reached through its options, each once. An option whose target is missing SHALL NOT be followed.

#### Scenario: Missing nested form picker

- **WHEN** an option points to a form picker that is missing on the branch, and that form picker's own options point to forms that exist
- **THEN** neither that form picker nor the forms only reachable through it are listed

#### Scenario: Unpublished form on master

- **WHEN** a frontend queries `reachableForms` on master, and one option points to a form that has never been published
- **THEN** that form is not listed, and every form that is published and reachable is

### Requirement: Label in Guillotine

A form picker's `data.label` field SHALL be the label the editor wrote, as stored. It SHALL be nullable, and SHALL be `null` for a form picker without a label. There SHALL be no default text.

#### Scenario: Label given

- **WHEN** a frontend queries a form picker with the label "What do you want to apply for?"
- **THEN** `data.label` is "What do you want to apply for?"

#### Scenario: Form picker saved without a label

- **WHEN** a frontend queries a form picker saved before the label was required, and without a label
- **THEN** `data.label` is `null`, not "Choose form"
