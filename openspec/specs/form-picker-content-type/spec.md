# form-picker-content-type Specification

## Purpose

The `form-picker` content type is where an editor defines a question with radio-button options that each lead to a form or to another form picker. How a form picker is shown to visitors is specified in `form-picker-view`.

## Requirements

### Requirement: Title and text

A form picker SHALL have an optional title (single line) and an optional text (rich text). They are shown above the options when the form picker is the first one shown.

#### Scenario: Editor fills in both

- **WHEN** an editor writes a title and a text in a form picker
- **THEN** both are saved with the content

#### Scenario: Editor leaves both empty

- **WHEN** an editor saves a form picker without a title and a text
- **THEN** the content is valid

### Requirement: Label of the options

A form picker SHALL have a required label, the question shown above its radio buttons. Its help text SHALL tell the editor what the label is for, and SHALL NOT mention a default.

#### Scenario: Label left empty

- **WHEN** an editor saves a form picker without a label
- **THEN** Content Studio marks the label as required, and the content is invalid and cannot be published until a label is given

#### Scenario: Label given

- **WHEN** an editor saves a form picker with the label "What do you want to apply for?"
- **THEN** the content is valid

### Requirement: Options

A form picker SHALL have a list of options with at least one entry. Each option SHALL have a text, shown next to its radio button, and SHALL point to one content. Both are required.

#### Scenario: Form picker without options

- **WHEN** an editor tries to save a form picker with no options
- **THEN** Content Studio reports the content as invalid

#### Scenario: Option without a target

- **WHEN** an editor adds an option with a text but no content
- **THEN** Content Studio reports the content as invalid

### Requirement: What an option can point to

An option SHALL be able to point only to a `form` content or to a `form-picker` content. The content selector SHALL offer no other content types.

#### Scenario: Option points to a form

- **WHEN** an editor selects a `form` content for an option
- **THEN** the option leads to that form

#### Scenario: Option points to another form picker

- **WHEN** an editor selects a `form-picker` content for an option
- **THEN** the option leads to that form picker's options

#### Scenario: Other content types

- **WHEN** an editor opens the content selector of an option
- **THEN** only `form` and `form-picker` contents can be selected

### Requirement: Names shown to editors

The content type's display name, description, field labels and help texts SHALL be localized in every language the application supports (English, Norwegian, Danish, Finnish and Swedish). Each phrase key SHALL be defined once per language.

#### Scenario: Content Studio in Norwegian

- **WHEN** an editor uses Content Studio in Norwegian
- **THEN** the content type is called "Skjemavelger", and its fields have Norwegian labels and help texts
