# Spec Delta

## ADDED Requirements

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

## MODIFIED Requirements

### Requirement: Failure message

A post rejected by Turnstile SHALL get the same page back with a localized message saying the visitor could not be confirmed as a real person and that the form was not sent, and suggesting to reload and try again. The response SHALL have HTTP status 400, so that the message is also shown on sites that use Turbo.

#### Scenario: Verification fails

- **WHEN** a post is rejected by Turnstile
- **THEN** the page is shown again with the Turnstile error message in the form's language, with status 400

#### Scenario: Verification fails on a site that uses Turbo

- **WHEN** the site loads Turbo and a post is rejected by Turnstile
- **THEN** the visitor sees the Turnstile error message, not Turbo's "Form responses must redirect to another location"
