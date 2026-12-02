# Spec Delta

## ADDED Requirements

### Requirement: Redirect after submission

An integration's `redirect` function SHALL receive the submission (site id, form id, branch, user key, integration, field definitions and submitted values) and SHALL return the URL the user is sent to after submitting, in place of the success page. The URL SHALL be either an absolute `http` or `https` URL, which may be on another domain, or a path starting with `/`. Returning nothing SHALL mean that the success page is used.

#### Scenario: Settings integration returns to the read-only preview

- **WHEN** the `redirect` function returns the form's URL with `page=0`
- **THEN** after submitting, the user sees the read-only preview of the form's values

#### Scenario: Payment integration sends the user to another domain

- **WHEN** the `redirect` function returns `https://pay.example.com/session/123`
- **THEN** after submitting, the user is sent to that URL

#### Scenario: Function returns nothing

- **WHEN** the `redirect` function returns `undefined`, `null` or an empty string
- **THEN** the user is sent to the success page

#### Scenario: Destination depends on the submission

- **WHEN** the `redirect` function builds the URL from the submitted values
- **THEN** the user is sent to the URL built for their submission

### Requirement: Redirect failure

When an integration's `redirect` function throws, or returns a value that is not a usable URL, the forms application SHALL NOT submit the form: no submission event is emitted, the user's saved answers are kept, and the request fails with an error that is logged with the integration's id.

#### Scenario: Function throws

- **WHEN** the `redirect` function throws while a valid form is being submitted
- **THEN** no submission event is emitted and the user's answers are still saved

#### Scenario: Unusable URL

- **WHEN** the `redirect` function returns `javascript:alert(1)` or a relative path such as `thanks`
- **THEN** the form is not submitted and the error is logged

## MODIFIED Requirements

### Requirement: Integration definition

Each integration definition SHALL be an object with a required `id` and `displayName`, and optionally a `description`, a `jsonSchema` (the reference schema), a `values` function (prepopulation) and a `redirect` function (destination after submission). The `id` SHALL be unique within the application.

#### Scenario: Minimal definition

- **WHEN** a definition has only `id` and `displayName`
- **THEN** the integration is selectable, forms using it are not checked against a schema, no fields are prepopulated and the user ends on the success page after submitting
