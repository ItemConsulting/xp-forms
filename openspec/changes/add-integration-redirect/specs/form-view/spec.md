# Spec Delta

## ADDED Requirements

### Requirement: Destination after submission

After a successful submission the part SHALL redirect (HTTP 303) to the URL given by the form's integration, when the integration defines a redirect and it returns a URL. Otherwise it SHALL redirect to the success page. The destination SHALL be resolved before the submission event is emitted. The redirect SHALL work as a full browser navigation, including to another domain and on sites that use Turbo.

#### Scenario: Integration gives a URL

- **WHEN** a valid form is submitted and its integration's redirect returns a URL
- **THEN** the submission event is emitted, the saved answers are deleted and the user is redirected to that URL

#### Scenario: Form without integration

- **WHEN** a valid form without an integration is submitted
- **THEN** the user is redirected to the success page

#### Scenario: Integration without redirect

- **WHEN** a valid form is submitted and its integration defines no redirect
- **THEN** the user is redirected to the success page

#### Scenario: Redirect to another domain on a site that uses Turbo

- **WHEN** the site loads Turbo and the integration's redirect returns a URL on another domain
- **THEN** the browser navigates to that URL

#### Scenario: Resolving the destination fails

- **WHEN** the integration's redirect fails while a valid form is being submitted
- **THEN** no submission event is emitted and the saved answers are kept

#### Scenario: External flow returns to the success page

- **WHEN** the user was redirected to another site and later requests the form's success page by its page number
- **THEN** the success page is shown

## MODIFIED Requirements

### Requirement: Submitting the form

The last page before the success page SHALL submit the form: the review page when it is enabled, otherwise the last form page. On submission the part SHALL validate the fields of every form page again. If validation passes, it SHALL emit the submission event, delete the user's saved answers, and redirect (HTTP 303) to the destination after submission. If validation fails, the page SHALL be shown again with status 400 and the errors, and nothing is emitted.

#### Scenario: Valid submission from the review page

- **WHEN** the user submits the review page and all answers are valid
- **THEN** the submission event is emitted, the saved answers are deleted and the user is redirected to the destination after submission

#### Scenario: Form without review page

- **WHEN** the review page is disabled and the user submits a valid last form page
- **THEN** the form is submitted and the user is redirected to the destination after submission

#### Scenario: Invalid answer from an earlier page

- **WHEN** the submitting page is posted and a field on an earlier page fails validation
- **THEN** the form is not submitted and the errors are shown

### Requirement: Read-only preview of answers

The part SHALL be able to show a form's current values read-only, so an application can build a settings page that displays the current settings first and lets the user choose to edit them. When the part's "First page" setting is "Preview", or `page=0` is requested, the part SHALL show the values as a review without title or submit button, with "edit" links leading to page 1.

#### Scenario: Part configured with Preview as first page

- **WHEN** the form is requested without a `page` parameter and "First page" is "Preview"
- **THEN** the values are listed read-only with an edit link above and below

#### Scenario: Settings page shows the current settings

- **WHEN** the form's integration prepopulates the fields with the user's current settings and "First page" is "Preview"
- **THEN** the user sees their current settings read-only before any form is shown

#### Scenario: User chooses to edit

- **WHEN** the user follows an edit link from the preview
- **THEN** the first form page is shown with the current values filled in

#### Scenario: User saves the edited settings

- **WHEN** the user has edited the values and submits the form, and the integration defines no redirect
- **THEN** the form is submitted like any other form and the user ends on the success page, not back on the preview

#### Scenario: User saves and returns to the preview

- **WHEN** the user submits the edited values and the integration's redirect returns the form's URL with `page=0`
- **THEN** the user ends on the read-only preview showing the values the integration now prepopulates
