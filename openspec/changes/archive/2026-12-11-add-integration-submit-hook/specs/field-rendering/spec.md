# Spec Delta

## ADDED Requirements

### Requirement: Messages without a link in the error summary

The error summary SHALL also show a message that is not tied to a field, such as one from the integration's `post`, first and without a link. An error for a name that is not a visible field of the form, such as the Turnstile error or an error for a hidden field, SHALL be listed without a link, since there is no field on the page for a link to lead to. These are the only entries in the summary without a link. A page with only such a message SHALL still have a summary.

#### Scenario: Message from the integration

- **WHEN** a page is shown again because the integration's `post` failed with a message and no field errors
- **THEN** the error summary shows the message without a link

#### Scenario: Error for a name that is not a field

- **WHEN** the integration's `post` returns an error for `orderId`, which is not a field of the form
- **THEN** the error summary lists that error without a link

#### Scenario: Turnstile error without a link

- **WHEN** a page is shown again because the Turnstile check failed
- **THEN** the error summary lists the Turnstile error without a link

#### Scenario: Error for a hidden field

- **WHEN** the integration's `post` returns an error for the hidden field `source`
- **THEN** the error summary lists that error without a link

## MODIFIED Requirements

### Requirement: Error summary

A page shown with errors SHALL have an error summary before its title, and after the back link when the page has one: a localized heading ("There is a problem" in English) and a list with one entry per error message, a link for each error on a visible field of the form. Each link SHALL lead to the failing field: to the control for text inputs, textareas and selects, and to the first option for checkboxes and radio buttons. A page without errors or a message SHALL have no summary.

#### Scenario: Two fields with errors

- **WHEN** a page is shown with errors on the inputs `name` and `email`
- **THEN** the summary lists both messages, and each link leads to its input

#### Scenario: Checkboxes field with an error

- **WHEN** a page is shown with an error on a checkboxes or radio buttons field
- **THEN** the link in the summary moves focus to the field's first option

#### Scenario: No errors

- **WHEN** a page is shown without errors
- **THEN** no error summary is rendered

#### Scenario: Same place on every page

- **WHEN** a form page and the review page are each shown with an error
- **THEN** on both, the back link comes first, then the error summary, then the page title

### Requirement: Error summary links on the review page

On the review page, and on the last form page when it submits the form, a failing field may be on another form page, so each link in the error summary SHALL lead to the form page that has the failing field, and to the field on that page. On the last form page, a link to one of its own fields SHALL stay on the page, so the answers typed there are not lost.

#### Scenario: Error on a field of the first page

- **WHEN** the review page is shown with an error on the field `name` of form page 1
- **THEN** the link in the summary opens form page 1 with the `name` field as its target

#### Scenario: Error on a field of the submitting page itself

- **WHEN** a one-page form opened at its URL without `?page=1`, or a form in the form picker, is shown again with an error on one of its fields
- **THEN** the link in the summary moves to the field on the same page, without loading another page

#### Scenario: Error from the integration on the last form page

- **WHEN** a form without a review page is submitted from page 3, and the integration's `post` returns an error for `email` on page 1
- **THEN** the link in the summary on page 3 opens form page 1 with the `email` field as its target

### Requirement: Focus moves to the error summary

When a page is shown with errors or a message in the error summary, keyboard focus SHALL move to the error summary, so that keyboard and screen reader users are told about them without having to find them. The summary SHALL be announced as a group named by its heading. This SHALL also hold when the page is replaced by Turbo instead of a full page load.

#### Scenario: Page comes back with errors

- **WHEN** a posted page is shown again with validation errors
- **THEN** focus is on the error summary, and a screen reader announces "There is a problem" as the group's name

#### Scenario: Integration refuses the submission

- **WHEN** the submitting page is shown again because the integration's `post` failed
- **THEN** focus is on the error summary

#### Scenario: Page without errors

- **WHEN** a page is shown without errors
- **THEN** focus is not moved
