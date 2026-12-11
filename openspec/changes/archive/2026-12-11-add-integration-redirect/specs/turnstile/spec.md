# Spec Delta

## MODIFIED Requirements

### Requirement: Turnstile widget

With the Turnstile mechanism, each protected page SHALL show a Cloudflare Turnstile widget, and the page SHALL load Cloudflare's Turnstile script. A post SHALL pass verification only when its Turnstile token is confirmed by Cloudflare using the secret key. An answered repeat (one that gets an earlier outcome, or whose wait for it times out, as `form-view` defines it) and a post of the submitting page with invalid answers are not verified, as `spam-prevention` describes.

#### Scenario: Human passes the check

- **WHEN** Turnstile has issued a token and the visitor posts the page
- **THEN** the token is confirmed and the post passes verification

#### Scenario: Post without a token

- **WHEN** a page that does not submit, or the submitting page with valid answers that is not an answered repeat, is posted with no Turnstile token
- **THEN** the post fails verification

#### Scenario: Each page needs its own token

- **WHEN** the visitor moves from page 1 to page 2
- **THEN** page 2 shows a new widget and its post is verified with a new token

#### Scenario: Double click after a success

- **WHEN** the submitting page is posted twice with the same token, and the first post succeeded
- **THEN** the second post is not verified, and gets the first post's outcome

### Requirement: Failure message

A post rejected by Turnstile SHALL get the same page back with a localized message saying the visitor could not be confirmed as a real person, so this attempt to send the form did not go through, that the answers are kept, and suggesting to reload and try again. It SHALL NOT claim that the form was not sent, since an earlier attempt with the same submission id may still finish. The response SHALL have HTTP status 400, so that the message is also shown on sites that use Turbo.

#### Scenario: Verification fails

- **WHEN** a post is rejected by Turnstile
- **THEN** the page is shown again with the Turnstile error message in the form's language, with status 400

#### Scenario: Verification fails on a site that uses Turbo

- **WHEN** the site loads Turbo and a post is rejected by Turnstile
- **THEN** the visitor sees the Turnstile error message, not Turbo's "Form responses must redirect to another location"

### Requirement: The visitor is never left stuck

When Turnstile reports an error, or issues no token within 10 seconds of a held submission, the browser SHALL send the form without a token so that the server answers with the Turnstile failure message, or, on the submitting page with invalid answers, with the validation errors. The 10-second limit SHALL NOT apply while Turnstile is showing the visitor an interactive challenge.

#### Scenario: Turnstile does not answer

- **WHEN** a submission has been held for 10 seconds without a token
- **THEN** the form is sent without a token and the visitor sees the Turnstile failure message

#### Scenario: Turnstile does not answer on an invalid submitting page

- **WHEN** a submission of the submitting page with an invalid answer has been held for 10 seconds without a token
- **THEN** the form is sent without a token and the visitor sees the validation errors

#### Scenario: Interactive challenge

- **WHEN** Turnstile shows an interactive challenge while a submission is held
- **THEN** the submission is not timed out while the visitor solves it
