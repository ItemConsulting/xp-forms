# Spec Delta

## ADDED Requirements

### Requirement: Label in Guillotine

A form picker's `data.label` field SHALL be the label the editor wrote, as stored. It SHALL be nullable, and SHALL be `null` for a form picker without a label. There SHALL be no default text.

#### Scenario: Label given

- **WHEN** a frontend queries a form picker with the label "What do you want to apply for?"
- **THEN** `data.label` is "What do you want to apply for?"

#### Scenario: Form picker saved without a label

- **WHEN** a frontend queries a form picker saved before the label was required, and without a label
- **THEN** `data.label` is `null`, not "Choose form"
