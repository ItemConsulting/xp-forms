# turnstile Specification

## Purpose

Cloudflare Turnstile is the spam prevention mechanism a site can choose instead of the honeypot. This spec defines the widget, its keys, how a post is verified, what the visitor is told when verification fails, and how the browser script keeps the visitor from getting stuck. When Turnstile is used, and what a rejected post leaves unchanged, is specified in `spam-prevention`.

## Requirements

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

### Requirement: Keys

The Turnstile site key and secret key SHALL be taken from the site configuration, and from the application's configuration file (`turnstileSiteKey` and `turnstileSecretKey` in `no.item.forms.cfg`) when the site configuration has none. The secret key SHALL never be sent to the browser. When Turnstile is selected and a key is missing from both places, the form SHALL fail with an error instead of accepting unverified posts.

#### Scenario: Keys in the site configuration

- **WHEN** both the site configuration and the configuration file have keys
- **THEN** the keys from the site configuration are used

#### Scenario: Keys only in the configuration file

- **WHEN** the site configuration has no keys and the configuration file has
- **THEN** the keys from the configuration file are used

#### Scenario: No site key anywhere

- **WHEN** Turnstile is selected and no site key is configured
- **THEN** the form fails to render

### Requirement: Failure message

A post rejected by Turnstile SHALL get the same page back with a localized message saying the visitor could not be confirmed as a real person, so this attempt to send the form did not go through, that the answers are kept, and suggesting to reload and try again. It SHALL NOT claim that the form was not sent, since an earlier attempt with the same submission id may still finish. The response SHALL have HTTP status 400, so that the message is also shown on sites that use Turbo.

#### Scenario: Verification fails

- **WHEN** a post is rejected by Turnstile
- **THEN** the page is shown again with the Turnstile error message in the form's language, with status 400

#### Scenario: Verification fails on a site that uses Turbo

- **WHEN** the site loads Turbo and a post is rejected by Turnstile
- **THEN** the visitor sees the Turnstile error message, not Turbo's "Form responses must redirect to another location"

### Requirement: Submitting before Turnstile is ready

When a visitor submits a page before Turnstile has issued a token, the browser SHALL hold the submission, mark the submit button as busy, show a localized "verifying" status text, and send the form as soon as the token arrives. The visitor SHALL NOT have to submit twice.

#### Scenario: Fast visitor

- **WHEN** the visitor presses the submit button before the token is ready
- **THEN** the button is marked busy and the status text is shown, and the form is sent when the token arrives

#### Scenario: Token already present

- **WHEN** the visitor submits after the token has arrived
- **THEN** the form is sent immediately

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

### Requirement: Turbo navigation

On sites that use Turbo, the Turnstile widget SHALL be working on every protected page however the page was reached: a normal page load, moving between form pages, a page shown again with validation errors, and a page restored with the browser's back button.

#### Scenario: Moving to the next form page

- **WHEN** Turbo replaces page 1 with page 2
- **THEN** page 2 has a working Turnstile widget

#### Scenario: Page shown again with errors

- **WHEN** a posted page is shown again with validation errors
- **THEN** it has a working Turnstile widget

#### Scenario: Back button

- **WHEN** the visitor returns to a form page with the browser's back button
- **THEN** the page has a working Turnstile widget, not a dead one from the cache

### Requirement: Widget only visible when the visitor must act

The Turnstile widget SHALL only be visible once Turnstile needs the visitor to interact with it. Otherwise the widget and the empty "verifying" status SHALL take up no space in the form, while staying in the page so Turnstile can run its check and the status remains a live region for screen readers. This SHALL hold whether or not "Include default styles" is checked.

#### Scenario: Check passes without interaction

- **WHEN** Turnstile confirms the visitor without showing a challenge
- **THEN** no widget is visible and there is no empty gap where it is

#### Scenario: Interactive challenge

- **WHEN** Turnstile needs the visitor to solve a challenge
- **THEN** the widget is shown in the form, in its place among the fields, and stays there after the challenge is done without covering other content

#### Scenario: Default styles turned off

- **WHEN** `includeStyles` is unchecked and Turnstile confirms the visitor without a challenge
- **THEN** the widget still takes up no space

### Requirement: Script runs once per page

The Turnstile browser script SHALL run once per document, even when Turbo adds the script to the page again, so it does not fail or register its handlers twice.

#### Scenario: Turbo renders the script again

- **WHEN** Turbo renders a page or frame that includes the Turnstile script, and the script has already run
- **THEN** the script is not run again and no error is reported in the browser console
