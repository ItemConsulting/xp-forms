## MODIFIED Requirements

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
