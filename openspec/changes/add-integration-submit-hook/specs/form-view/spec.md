# Spec Delta

## ADDED Requirements

### Requirement: Answers kept after a failed submission

When the integration's `post` fails, the answers posted from the submitting page SHALL be saved with the other saved answers, so they are still there when the user follows an error link to an earlier page and comes back.

#### Scenario: User fixes an earlier page and comes back

- **WHEN** `post` fails with an error for a field on page 1, after the user submitted page 3 of a form without a review page, and the user follows the link to page 1, fixes it and goes on to page 3
- **THEN** page 3 shows the answers the user gave there before

### Requirement: Failed submission

When the integration's `post` function fails, the part SHALL show the submitting page again with the user's answers kept, and with a status of 400 or higher. The integration's message SHALL be shown in the error summary as a message without a link, and each error for a visible field SHALL be shown in the error summary, linking to the field on its form page; other errors are listed without a link. Nothing SHALL be emitted and nothing deleted.

#### Scenario: API refuses an answer from an earlier page

- **WHEN** the user submits the review page and `post` returns status 400 with the error "This email address is already registered" for `email`, which is on page 1
- **THEN** the review page is shown again with that error in the error summary, linking to the `email` field on page 1

#### Scenario: Form without a review page

- **WHEN** the review page is disabled, the user submits page 3, and `post` returns status 400 with an error for `email`, which is on page 1
- **THEN** page 3 is shown again with that error in the error summary, linking to the `email` field on page 1

#### Scenario: Service unavailable

- **WHEN** the user submits the form and `post` returns status 503 with the message "The service is unavailable. Try again later."
- **THEN** the submitting page is shown again with status 503, the message is in the error summary, and the user can submit again without re-entering anything

#### Scenario: Hook throws

- **WHEN** the user submits the form and `post` throws
- **THEN** the submitting page is shown again with status 500 and the localized general failure message

#### Scenario: Site that uses Turbo

- **WHEN** the site loads Turbo and `post` fails
- **THEN** the submitting page is shown with the error summary, not Turbo's "Form responses must redirect to another location"

#### Scenario: Message from the integration contains markup

- **WHEN** `post` returns the message `<b>Try again</b>`
- **THEN** the page shows that text literally, and no element is created from it

## MODIFIED Requirements

### Requirement: Submission event

When a submission succeeds (validation passes and the integration's `post`, if any, succeeds), the part SHALL emit a non-distributed `form.submit` event containing the id of the form's nearest site (the request's site for a form outside any site), the form's content id, the branch, the logged-in user's key if any, the selected integration if any, the form's field definitions, and the submitted values. Values of choice fields SHALL be the selected options' texts.

#### Scenario: Anonymous visitor submits

- **WHEN** a visitor who is not logged in submits the form
- **THEN** the event is emitted without a user key

#### Scenario: Integration refuses the submission

- **WHEN** the integration's `post` fails
- **THEN** no event is emitted

### Requirement: Submitting the form

The last page before the success page SHALL submit the form: the review page when it is enabled, otherwise the last form page. On submission the part SHALL validate the fields of every form page again. If validation passes and the integration's `post` function, if any, succeeds, it SHALL emit the submission event, delete the user's saved answers, and redirect (HTTP 303) to the success page. If validation fails, the page SHALL be shown again with status 400 and the errors, and nothing is emitted.

#### Scenario: Valid submission from the review page

- **WHEN** the user submits the review page and all answers are valid
- **THEN** the submission event is emitted, the saved answers are deleted and the user is redirected to the success page

#### Scenario: Form without review page

- **WHEN** the review page is disabled and the user submits a valid last form page
- **THEN** the form is submitted and the user is redirected to the success page

#### Scenario: Invalid answer from an earlier page

- **WHEN** the submitting page is posted and a field on an earlier page fails validation
- **THEN** the form is not submitted and the errors are shown

#### Scenario: Integration handles the submission

- **WHEN** the user submits a valid form whose integration's `post` succeeds
- **THEN** `post` is called before the event is emitted, and the user is redirected to the success page

#### Scenario: Integration refuses the submission

- **WHEN** the user submits a valid form whose integration's `post` fails
- **THEN** no event is emitted, the saved answers are kept and the user is not redirected
