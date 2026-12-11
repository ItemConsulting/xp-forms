# Spec Delta

## ADDED Requirements

### Requirement: Repeated submission of the first page

When the first page of the chosen form submits it, and the post is a repeat that waits for the first submission with the same id, and that first submission fails or the wait times out, the page SHALL be shown again inside the form picker with the visitor's choices kept, the posted values shown again, the failure message in the error summary, and the status of that outcome: the first submission's status when it failed, 500 when the wait times out.

#### Scenario: Repeat of a one-page form times out

- **WHEN** the chosen form has one page and no review page, and its page 1 is posted again while the first submission with that id is still running after 10 seconds
- **THEN** the form picker is shown again with the same choices, page 1 shows the general failure message with the posted values, and the status is 500

#### Scenario: First one-page submission fails while the repeat waits

- **WHEN** a repeat of page 1 of a one-page form in a form picker waits for the first submission with the same id, and that submission's `post` then fails with status 409
- **THEN** the form picker is shown again with the same choices, page 1 shows the same message, and the status is 409

## MODIFIED Requirements

### Requirement: First page of the chosen form

When the chosen option points to a form, the first page of that form SHALL be shown below the question, without the page's title and text and without the editor alerts of the form view. The rest of the form SHALL be shown by the form's own content.

#### Scenario: Form chosen

- **WHEN** the visitor chooses an option that points to a form with three pages
- **THEN** the fields and submit button of page 1 are shown below the question, and no back link is shown

#### Scenario: Valid first page

- **WHEN** the visitor submits a valid page 1 of the chosen form
- **THEN** the answers are saved and the browser navigates to page 2 on the form's content, replacing the whole web page

#### Scenario: Back from page 2

- **WHEN** the visitor follows the back link on page 2 of the form's content
- **THEN** page 1 is shown on the form's content, not the form picker

#### Scenario: Form with one page

- **WHEN** the chosen form has one page and no review page, and the visitor submits it valid
- **THEN** the form is sent and the browser navigates to the destination after submission: the integration's `redirect` when its `post` gives one, otherwise the success page on the form's content
