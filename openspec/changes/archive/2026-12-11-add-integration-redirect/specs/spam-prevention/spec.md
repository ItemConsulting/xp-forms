# Spec Delta

## ADDED Requirements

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

## MODIFIED Requirements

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
