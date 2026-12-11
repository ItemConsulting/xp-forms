# Spec Delta

## MODIFIED Requirements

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
