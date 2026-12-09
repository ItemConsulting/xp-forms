# Spec Delta

## MODIFIED Requirements

### Requirement: Label of the options

A form picker SHALL have a required label, the question shown above its radio buttons. Its help text SHALL tell the editor what the label is for, and SHALL NOT mention a default.

#### Scenario: Label left empty

- **WHEN** an editor saves a form picker without a label
- **THEN** Content Studio marks the label as required, and the content is invalid and cannot be published until a label is given

#### Scenario: Label given

- **WHEN** an editor saves a form picker with the label "What do you want to apply for?"
- **THEN** the content is valid
