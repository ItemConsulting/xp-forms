# turnstile Specification

## Purpose

Cloudflare Turnstile is the spam prevention mechanism a site can choose instead of the honeypot. This spec defines the widget, its keys, how a post is verified, what the visitor is told when verification fails, and how the browser script keeps the visitor from getting stuck. When Turnstile is used, and what a rejected post leaves unchanged, is specified in `spam-prevention`.

## Requirements

### Requirement: Turnstile widget

With the Turnstile mechanism, each protected page SHALL show a Cloudflare Turnstile widget, and the page SHALL load Cloudflare's Turnstile script. A post SHALL pass verification only when its Turnstile token is confirmed by Cloudflare using the secret key.

#### Scenario: Human passes the check

- **WHEN** Turnstile has issued a token and the visitor posts the page
- **THEN** the token is confirmed and the post passes verification

#### Scenario: Post without a token

- **WHEN** a page is posted with no Turnstile token
- **THEN** the post fails verification

#### Scenario: Each page needs its own token

- **WHEN** the visitor moves from page 1 to page 2
- **THEN** page 2 shows a new widget and its post is verified with a new token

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

A post rejected by Turnstile SHALL get the same page back with a localized message saying the visitor could not be confirmed as a real person and that the form was not sent, and suggesting to reload and try again.

#### Scenario: Verification fails

- **WHEN** a post is rejected by Turnstile
- **THEN** the page is shown again with the Turnstile error message in the form's language

### Requirement: Submitting before Turnstile is ready

When a visitor submits a page before Turnstile has issued a token, the browser SHALL hold the submission, mark the submit button as busy, show a localized "verifying" status text, and send the form as soon as the token arrives. The visitor SHALL NOT have to submit twice.

#### Scenario: Fast visitor

- **WHEN** the visitor presses the submit button before the token is ready
- **THEN** the button is marked busy and the status text is shown, and the form is sent when the token arrives

#### Scenario: Token already present

- **WHEN** the visitor submits after the token has arrived
- **THEN** the form is sent immediately

### Requirement: The visitor is never left stuck

When Turnstile reports an error, or issues no token within 10 seconds of a held submission, the browser SHALL send the form without a token so that the server answers with the Turnstile failure message. The 10-second limit SHALL NOT apply while Turnstile is showing the visitor an interactive challenge.

#### Scenario: Turnstile does not answer

- **WHEN** a submission has been held for 10 seconds without a token
- **THEN** the form is sent without a token and the visitor sees the Turnstile failure message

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
