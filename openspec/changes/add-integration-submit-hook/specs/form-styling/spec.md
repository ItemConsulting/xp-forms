# Spec Delta

## MODIFIED Requirements

### Requirement: Error summary component

The error summary SHALL be rendered as Designsystemet's `ds-error-summary` element containing a heading, the message when there is one, and a `ds-list` of the errors, linked when they are on visible fields of the form. The form view SHALL load Designsystemet's web component for `ds-error-summary` on the page, and only that component. Loading it SHALL NOT conflict with a site that loads Designsystemet's web components itself. The summary SHALL remain usable when scripts are not run.

#### Scenario: Page with validation errors

- **WHEN** a form page is shown with validation errors
- **THEN** a `ds-error-summary` lists one link per error, each pointing to the failing field

#### Scenario: Message without a link

- **WHEN** the submitting page is shown again with a message from the integration's `post`
- **THEN** the `ds-error-summary` shows the message as text, before the list

#### Scenario: Site already loads Designsystemet's web components

- **WHEN** the site's own scripts have already registered `ds-error-summary`
- **THEN** the form view's script does not register it again and causes no error

#### Scenario: Scripts disabled

- **WHEN** the browser does not run scripts
- **THEN** the summary is still shown as a heading, the message if any, and the list of errors with their links
