# Spec Delta

## MODIFIED Requirements

### Requirement: Errors on the first page

A first page that fails validation or spam prevention SHALL be shown again inside the form picker, with the visitor's choices kept, the submitted values preserved, the error summary and the field errors, and HTTP status 400. When the first page submits the form and the integration's `post` fails, it SHALL be shown again inside the form picker in the same way, with the hook's messages in the error summary and the hook's status.

#### Scenario: Required field left empty

- **WHEN** the visitor submits page 1 of the chosen form with a required field empty
- **THEN** the form picker is shown again with the same choices, and page 1 shows the error for that field, with status 400

#### Scenario: Turnstile rejects the post

- **WHEN** Turnstile rejects the post of page 1 of the chosen form
- **THEN** page 1 is shown again inside the form picker with the Turnstile failure message

#### Scenario: Integration refuses a one-page form

- **WHEN** the chosen form has one page and no review page, and its integration's `post` returns status 409 with a message
- **THEN** the form picker is shown again with the same choices, page 1 shows the message in the error summary with the values kept, and the status is 409
