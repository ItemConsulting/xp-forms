# form-design-principles Specification

## Purpose

States the form design principles that hold for every form the app renders, whatever an editor configures. The app follows the principles of Adam Silver (https://adamsilver.io/blog/form-design-from-zero-to-hero-all-in-one-blog-post/). The specs `field-rendering`, `field-validation` and `form-view` describe the field types and pages that exist today; this spec states the rules that also bind any field type, page or button added later.

Principles about wording and judgement, such as asking only what is needed or writing clear error messages, depend on the editor and are not requirements here. They are kept as guidance in the project's `form-design-*` skills.

## Requirements

### Requirement: Principles apply to everything the app renders

Every field type, page and button the app renders SHALL follow the requirements of this spec, including ones added after this spec was written. A change that needs an exception SHALL state the exception and its reason in the spec of the capability it belongs to.

#### Scenario: A new field type is added

- **WHEN** a field type is added to the app
- **THEN** it follows every requirement of this spec, or its own spec names the requirement it departs from and why

### Requirement: Principles specified elsewhere

The following principles SHALL hold; `field-validation` and `field-rendering` specify them in detail and are authoritative. Answers are validated only on submit and only on the server. Every control has a visible label and every group a legend. Help text sits between label and control. Errors are shown in a summary and at each field, and focus moves to the summary. Optional fields are marked and required fields are not.

#### Scenario: A new field type with an error

- **WHEN** a page with a field of a newly added type is posted with an invalid answer
- **THEN** the error is found by the server after the post, and is shown both in the error summary and at the field, as `field-validation` and `field-rendering` specify for the existing types

### Requirement: The submit button is always enabled

The submit button of a page SHALL never be rendered disabled, and no script of the app SHALL disable it, whatever the state of the answers. A visitor finds out what is missing by submitting and reading the errors.

#### Scenario: Page with empty required fields

- **WHEN** a form page with required fields is shown and nothing has been filled in
- **THEN** the submit button is enabled, and pressing it posts the page and returns the errors

#### Scenario: Waiting for Turnstile

- **WHEN** the visitor submits before Cloudflare Turnstile has issued its token
- **THEN** the button is marked busy with `aria-busy` while the submission is held, and is not disabled

### Requirement: Input is never cut off

No control SHALL carry a `maxlength` attribute or otherwise stop the visitor from typing or pasting. A maximum length SHALL be enforced as a validation error on submit, so that an answer that is too long is kept and reported, never silently shortened.

#### Scenario: Pasting a long answer

- **WHEN** the visitor pastes 200 characters into a field whose maximum length is 100
- **THEN** all 200 characters are in the field, and posting the page shows the field again with the full answer and the maximum length error

### Requirement: Placeholders never carry information the visitor needs

The app SHALL never set a placeholder of its own, and SHALL never use a placeholder in place of a label or of help text. A placeholder SHALL appear only when an editor has written one for a text input or a textarea, and then in addition to the visible label.

#### Scenario: Field without a placeholder from the editor

- **WHEN** a text input is rendered and the editor has not written a placeholder
- **THEN** the input has no `placeholder` attribute

#### Scenario: Field with a placeholder from the editor

- **WHEN** a text input is rendered and the editor has written a placeholder
- **THEN** the input has the placeholder, and its visible label and its help text are rendered as for any other field

### Requirement: One column

The fields of a page SHALL be stacked in a single column, in the order the editor placed them. The app SHALL NOT place two fields side by side. The options of a checkboxes or radio buttons field SHALL likewise be stacked, one per line.

#### Scenario: Page with several fields

- **WHEN** a form page with four fields is shown
- **THEN** the four fields follow each other from top to bottom, each on lines of its own

#### Scenario: Without the default stylesheet

- **WHEN** the site has turned off the app's default stylesheet
- **THEN** the markup still has every field in a block of its own, with no wrapper that groups fields into rows

### Requirement: Back link before the questions

When a page has a previous page, the link back to it SHALL be rendered as a link, before the page title and the fields. It SHALL NOT be placed beside the submit button.

#### Scenario: Second page of a form

- **WHEN** the second page of a form is shown
- **THEN** the "Back" link comes before the page title in the page, and the only control after the fields is the submit button

#### Scenario: First page of a form

- **WHEN** the first page of a form is shown
- **THEN** there is no back link

### Requirement: One primary button, below the fields

A page that is posted SHALL have exactly one submit button. It SHALL come after the last field, and with the app's default stylesheet it SHALL be aligned with the start edge of the fields (the left edge in left-to-right languages), never the opposite edge and never stretched to the full width.

#### Scenario: Form page

- **WHEN** a form page is shown with the default stylesheet
- **THEN** the submit button is the last control of the form, and its left edge is in line with the left edge of the fields

#### Scenario: Review page

- **WHEN** the review page is shown
- **THEN** it has one submit button, placed after the answers

### Requirement: Forms work without JavaScript

With honeypot spam prevention, a visitor SHALL be able to complete a form with JavaScript unavailable: every page is rendered by the server, posted as an ordinary form post, and validated by the server, and moving between pages uses links and redirects. Scripts SHALL only improve on this. Cloudflare Turnstile is the stated exception, since it needs script to issue its token (see `turnstile`).

#### Scenario: Completing a form without script

- **WHEN** a visitor with JavaScript turned off fills in and posts every page of a form that uses the honeypot
- **THEN** the form is submitted and the success page is shown, or the page the integration's `post` redirects to

#### Scenario: Errors without script

- **WHEN** a visitor with JavaScript turned off posts a page with an invalid answer
- **THEN** the page is shown again with the error summary and the field errors; only the move of focus to the summary is missing

#### Scenario: Turnstile without script

- **WHEN** a visitor with JavaScript turned off posts a page of a form that uses Turnstile, other than the submitting page with an invalid answer or an answered repeat
- **THEN** the post has no token and the server answers with the Turnstile failure message

#### Scenario: Submitting page with an invalid answer, without script

- **WHEN** a visitor with JavaScript turned off posts the submitting page of a form that uses Turnstile with an invalid answer
- **THEN** the page is shown again with the field errors only, since the Turnstile check runs only on valid answers when submitting

### Requirement: Errors are not conveyed by colour alone

An error SHALL always be expressed in text and in markup, so that it is understood without seeing colour: as a message in the error summary, as a message at the field, and as `aria-invalid="true"` on the control. Colour SHALL only add emphasis.

#### Scenario: Page without styles

- **WHEN** a page with an invalid answer is shown and no stylesheet is loaded
- **THEN** the visitor can still read which field has an error and what is wrong, in the summary and at the field
