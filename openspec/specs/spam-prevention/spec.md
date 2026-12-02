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

Every page with a submit button, meaning each form page and the review page, SHALL include the selected mechanism, and every post of such a page SHALL be verified with it before any answers are saved or the form is submitted. Pages that cannot be posted, the read-only preview and the success page, SHALL NOT include it.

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
