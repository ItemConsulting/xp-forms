# field-validation Specification

## Purpose

Defines what each validation rule an editor can put on a form field accepts and rejects, and which error message the visitor gets. Which rules exist per field type is specified in `form-content-type`; when pages are validated and how errors are shown is specified in `form-view`.

## Requirements

### Requirement: Validation happens on submit

Fields SHALL be validated only when the visitor submits a page, never while they type or when they leave a field. The project follows Adam Silver's form design principles here: live validation interrupts and distracts, makes the page jump, does not work for groups of inputs, and gives screen reader users repeated announcements (https://adamsilver.io/blog/the-problem-with-live-validation-and-what-to-do-instead/).

#### Scenario: Visitor leaves a required field empty and moves on

- **WHEN** the visitor tabs out of an empty required field
- **THEN** no error is shown

#### Scenario: Visitor types an answer that is still too short

- **WHEN** the visitor has typed one character in a field with minimum length 3
- **THEN** no error is shown

#### Scenario: Visitor submits the page

- **WHEN** the visitor submits a page with invalid answers
- **THEN** all errors on the page are shown together

### Requirement: Validation happens on the server

Submitted values SHALL be validated on the server against the rules the editor enabled for each field, except an answered repeat (see `form-view`). The fields SHALL NOT carry browser validation attributes (`required`, `minlength`, `maxlength`, `pattern`), so that the browser never blocks a submission or shows its own messages, and every error is presented the same way: in the error summary and at the field. A field without rules SHALL accept any value, including none.

#### Scenario: Field without rules

- **WHEN** a field has no validation rules and is posted empty
- **THEN** no error is reported for the field

#### Scenario: Required field in the browser

- **WHEN** a required input field is rendered
- **THEN** it has `aria-required="true"` and no `required` attribute, and the browser lets the visitor submit it empty

#### Scenario: Rule broken

- **WHEN** a value that breaks a rule is posted
- **THEN** the server reports the error

#### Scenario: Answered repeat

- **WHEN** the submitting page is posted again, without scripts, with the submission id of a submission that succeeded, and an answer changed to one that breaks a rule
- **THEN** no error is reported, and the post gets the first submission's outcome

### Requirement: Required

The required rule SHALL reject a field with no value: a missing value, an empty text, or no selected option. Any other value SHALL pass.

#### Scenario: Empty text field

- **WHEN** a required input field is posted empty
- **THEN** the field has an error

#### Scenario: No option selected

- **WHEN** a required checkboxes, radio buttons or select field is posted with nothing selected
- **THEN** the field has an error

#### Scenario: Value given

- **WHEN** a required field is posted with the text `Kari`
- **THEN** the rule passes

### Requirement: Radio buttons are always required

A radio buttons field SHALL always have the required rule, whatever is stored on the field, because a visitor who has chosen an option cannot undo the choice. An editor who wants to allow no answer adds an option for it, such as "None". This SHALL also hold for forms saved before the rule was introduced, where required was not selected.

#### Scenario: Nothing chosen

- **WHEN** a page with a radio buttons field is posted with no option chosen
- **THEN** the field has the required error

#### Scenario: Form saved before the rule

- **WHEN** a radio buttons field was saved without required selected, and its page is posted with no option chosen
- **THEN** the field has the required error with the default message

#### Scenario: Custom message

- **WHEN** the editor has written an error message for the required rule of a radio buttons field
- **THEN** that message is shown when no option is chosen

### Requirement: Minimum length

The minimum length rule SHALL reject a text with fewer characters than the configured minimum. An empty value SHALL be rejected by this rule when the minimum is 1 or more, also when the field is not required.

#### Scenario: Text too short

- **WHEN** a field with minimum length 3 is posted with `ab`
- **THEN** the field has an error

#### Scenario: Text of exactly the minimum length

- **WHEN** a field with minimum length 3 is posted with `abc`
- **THEN** the rule passes

#### Scenario: Optional field left empty

- **WHEN** a field with minimum length 3 and no required rule is posted empty
- **THEN** the field has an error

### Requirement: Maximum length

The maximum length rule SHALL reject a text with more characters than the configured maximum. An empty value SHALL pass.

#### Scenario: Text too long

- **WHEN** a field with maximum length 5 is posted with `abcdef`
- **THEN** the field has an error

#### Scenario: Text of exactly the maximum length

- **WHEN** a field with maximum length 5 is posted with `abcde`
- **THEN** the rule passes

#### Scenario: Empty value

- **WHEN** a field with maximum length 5 is posted empty
- **THEN** the rule passes

### Requirement: Pattern

The pattern rule SHALL reject a text that does not match the configured regular expression. The text matches when the expression is found anywhere in it, so the editor anchors the expression to match the whole text. An empty value SHALL pass, leaving emptiness to the required rule.

#### Scenario: Value matches

- **WHEN** a field with the pattern `/^\d{4}$/` is posted with `0150`
- **THEN** the rule passes

#### Scenario: Value does not match

- **WHEN** a field with the pattern `/^\d{4}$/` is posted with `15`
- **THEN** the field has an error

#### Scenario: Unanchored expression

- **WHEN** a field with the pattern `/\d{4}/` is posted with `abc0150xyz`
- **THEN** the rule passes

#### Scenario: Empty value

- **WHEN** a field with a pattern and no required rule is posted empty
- **THEN** the rule passes

### Requirement: How a pattern is read

A pattern that starts with a slash SHALL be read as the expression between its first and last slash. What follows the last slash SHALL be read as flags: `i` and `m` take effect, and anything else is ignored. Any other text SHALL be read as a bare regular expression without flags. Whitespace around the pattern SHALL be ignored. The reading is lenient so that patterns in forms saved earlier keep working; new patterns have the shape Content Studio enforces (see `form-content-type`).

#### Scenario: Case-insensitive flag

- **WHEN** a field with the pattern `/^yes$/i` is posted with `YES`
- **THEN** the rule passes

#### Scenario: Several flags

- **WHEN** a field has the pattern `/^yes$/gim`
- **THEN** the expression is `^yes$`, matched case-insensitively and across lines

#### Scenario: Bare pattern

- **WHEN** a field saved with the pattern `^\d{4}$`, without slashes, is posted with `0150`
- **THEN** the rule passes, and `15` gives an error

#### Scenario: Trailing space

- **WHEN** a field saved with the pattern `/^\d{4}$/` followed by a space is posted with `0150`
- **THEN** the rule passes

#### Scenario: Unusable flags

- **WHEN** a field was saved with the pattern `/abc/x` or `/abc/ii`
- **THEN** the expression is `abc`; `x` is ignored and the repeated `i` counts once

### Requirement: Invalid pattern

A pattern that is not a valid regular expression SHALL be left out: the rule passes for every answer, and the page is shown and validated as if the rule were not enabled. It SHALL NOT make the page fail. Each time an answer would have been checked against such a pattern, a warning naming the field and the pattern SHALL be written to the server log.

#### Scenario: Broken expression

- **WHEN** a field with the pattern `/[a-/` is posted with any text
- **THEN** the page does not fail and the field has no pattern error

#### Scenario: Warning in the log

- **WHEN** a field named `reference` with the pattern `/[a-/` is posted with a text
- **THEN** the server log has a warning that names `reference` and `/[a-/` and says the rule is ignored

#### Scenario: Syntax the server does not know

- **WHEN** a field has a pattern that is valid in a browser but not on the server, such as one with a named group, and is posted with a text
- **THEN** the rule is ignored and the warning is logged

### Requirement: Minimum and maximum number of items

On a checkboxes field, the minimum items rule SHALL reject a selection with fewer options than the configured minimum, and the maximum items rule SHALL reject a selection with more options than the configured maximum. No selection SHALL count as zero options.

#### Scenario: Too few selected

- **WHEN** a field with minimum items 2 is posted with one option selected
- **THEN** the field has an error

#### Scenario: Too many selected

- **WHEN** a field with maximum items 2 is posted with three options selected
- **THEN** the field has an error

#### Scenario: Within the limits

- **WHEN** a field with minimum items 1 and maximum items 2 is posted with two options selected
- **THEN** both rules pass

#### Scenario: Nothing selected

- **WHEN** a field with minimum items 1 is posted with nothing selected
- **THEN** the field has an error

### Requirement: Every failing rule is reported

When a field breaks several rules, the visitor SHALL get one error message per failing rule, in the order required, minimum length, maximum length, pattern for text fields and required, minimum items, maximum items for checkboxes. Rules that pass SHALL NOT add a message.

#### Scenario: Empty required field with a minimum length

- **WHEN** a required field with minimum length 3 is posted empty
- **THEN** the field has two errors: the required message followed by the minimum length message

#### Scenario: One of two rules fails

- **WHEN** a required field with maximum length 5 is posted with `abcdef`
- **THEN** the field has only the maximum length error

### Requirement: Errors belong to their field

Each error SHALL be reported for the field whose rule failed, and fields that pass SHALL have no errors. Fields are identified by their name.

#### Scenario: Two fields, one invalid

- **WHEN** a page has the fields `name` and `email`, and only `email` breaks a rule
- **THEN** `email` has an error and `name` has none

### Requirement: Custom error message

When the editor has written an error message for a rule, that message SHALL be shown, unchanged, when the rule fails.

#### Scenario: Custom message on the required rule

- **WHEN** a required field with the error message "Tell us your name" is posted empty
- **THEN** the error shown is "Tell us your name"

### Requirement: Default error messages

When a rule has no custom message, a default message SHALL be shown in the form's language. The messages for minimum length, maximum length, minimum items and maximum items SHALL include the configured number, and the pattern message SHALL include the expression as the editor wrote it.

#### Scenario: Required, English form

- **WHEN** a required field without a custom message fails on an English form
- **THEN** the error is "Enter an answer"

#### Scenario: Minimum length, English form

- **WHEN** a field with minimum length 3 fails on an English form
- **THEN** the error is "Enter an answer with at least 3 characters"

#### Scenario: Minimum length, Norwegian form

- **WHEN** a field with minimum length 3 fails on a Norwegian form
- **THEN** the error is "Svaret må ha minst 3 tegn"

#### Scenario: Maximum items, English form

- **WHEN** a field with maximum items 2 fails on an English form
- **THEN** the error is "Select at most 2 items"

#### Scenario: Pattern, English form

- **WHEN** a field with the pattern `/^\d{4}$/` fails on an English form
- **THEN** the error is "Enter an answer that follows this pattern: /^\d{4}$/"
