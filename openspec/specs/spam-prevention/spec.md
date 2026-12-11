# spam-prevention Specification

## Purpose

Keeps automated submissions out of forms. Spam prevention is always on: a site uses a honeypot field by default or can choose Cloudflare Turnstile, and every page of a form that can be posted is protected by it. This spec covers what the two mechanisms have in common; each mechanism is specified in `honeypot` and `turnstile`.

## Requirements

### Requirement: Choosing a mechanism

Spam prevention SHALL be mandatory. The site configuration SHALL require exactly one mechanism to be selected, "Honeypot" or "Cloudflare turnstile", with "Honeypot" selected by default. The selection SHALL apply to every form on the site.

#### Scenario: New site

- **WHEN** the application is added to a site and the configuration is not changed
- **THEN** "Honeypot" is selected and every form on the site is protected by the honeypot field

#### Scenario: Turnstile selected

- **WHEN** "Cloudflare turnstile" is selected in the site configuration
- **THEN** every form on the site is protected by Turnstile

#### Scenario: Selection removed

- **WHEN** the administrator deselects the mechanism without selecting another
- **THEN** the site configuration is invalid

### Requirement: Every posted page is protected

Every page with a submit button, meaning each form page and the review page, SHALL include the selected mechanism, and every post of such a page SHALL be verified with it before any answers are saved or the form is submitted. With Turnstile there are two exceptions, described in "Repeated submissions are not verified with Turnstile again" and "Turnstile only on valid answers when submitting". Pages that cannot be posted, the read-only preview and the success page, SHALL NOT include it.

#### Scenario: First page of a three-page form

- **WHEN** a visitor posts page 1
- **THEN** the post is verified before the answers are saved

#### Scenario: Review page

- **WHEN** the review page is shown
- **THEN** it includes the selected mechanism, and posting it is verified before the form is submitted

#### Scenario: Success page

- **WHEN** the success page is shown
- **THEN** it includes no spam prevention mechanism

### Requirement: Rejected posts change nothing

When a post fails verification, the application SHALL NOT save the posted answers, advance to the next page, or submit the form. The same page SHALL be shown again.

#### Scenario: Bot posts the last page

- **WHEN** a post of the submitting page fails verification
- **THEN** no submission event is emitted and the visitor's saved answers are left as they were

### Requirement: Repeated submissions are not verified with Turnstile again

A post that gets the outcome of an earlier submission with the same id, replayed or after waiting for it, SHALL NOT be verified with Turnstile again, since its token has been used; nor SHALL a post whose wait times out, which gets the general failure message. A repeat handled as a new attempt (one that finds a `failed` record when it claims the id, a claim older than 60 seconds, or a released claim) SHALL be verified as any new post. The honeypot SHALL still be checked on every post.

#### Scenario: Repeat with a used Turnstile token

- **WHEN** a submitting page is posted again with the same submission id and Turnstile token as a submission that succeeded
- **THEN** the token is not verified again, and the post gets the first submission's outcome

#### Scenario: Repeat that fills in the honeypot

- **WHEN** a post repeats a submission id that succeeded, with the honeypot field filled in
- **THEN** the post is rejected by the honeypot as any other: the part gives the same page back, and the submit API its usual answer to a bot, `{ "status": "submitted" }`

#### Scenario: Retry after a failure

- **WHEN** a submission failed, and the user submits the page shown again, with a new Turnstile token and the same submission id
- **THEN** the new token is verified before `post` is called again

#### Scenario: First post fails while the repeat waits

- **WHEN** a repeat is waiting and the first submission's `post` fails
- **THEN** the repeat gets that failure replayed and is not verified with Turnstile, since it is not a new attempt

### Requirement: Turnstile only on valid answers when submitting

On the submitting page, a post SHALL be verified with Turnstile only when its answers pass validation, as the submit API already does, so that a token is not used up on answers that are sent again. Pages that do not submit SHALL keep verifying every post.

#### Scenario: Invalid answers on the submitting page

- **WHEN** the submitting page is posted with an invalid answer on a site with Turnstile
- **THEN** the page is shown with the validation errors, and the Turnstile token is not sent to Cloudflare
