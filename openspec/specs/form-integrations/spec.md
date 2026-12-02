# form-integrations Specification

## Purpose

A form integration ("form type") is a receiver of form submissions that an XP application registers with the forms application. It tells editors which form types exist, describes the fields the receiver expects so that forms built by editors can be checked against it, can prepopulate fields, and handles the submission. The built-in email integration in `forms/forms.ts` is the reference example; its own behaviour is specified in `email-form-type`.

## Requirements

### Requirement: Registering integrations

An application that provides integrations SHALL have a script at `forms/forms.ts` in its resources (compiled to `forms/forms.js`) that exports a function named `extensions`. The function SHALL return one integration definition or an array of them. The forms application SHALL collect the integrations of every installed application that has this script.

#### Scenario: Application provides one integration

- **WHEN** an installed application's `forms/forms.js` exports `extensions` returning a single definition
- **THEN** that integration is available to editors

#### Scenario: Application provides several integrations

- **WHEN** `extensions` returns an array of definitions
- **THEN** every definition in the array is available as a separate integration

#### Scenario: Application without the script

- **WHEN** an installed application has no `forms/forms.js`
- **THEN** it contributes no integrations

### Requirement: Integration definition

Each integration definition SHALL be an object with a required `id` and `displayName`, and optionally a `description`, a `jsonSchema` (the reference schema) and a `values` function (prepopulation). The `id` SHALL be unique within the application.

#### Scenario: Minimal definition

- **WHEN** a definition has only `id` and `displayName`
- **THEN** the integration is selectable, forms using it are not checked against a schema and no fields are prepopulated

### Requirement: Integration identity

The forms application SHALL identify an integration by its full id, `<application key>:<id>`. This full id SHALL be what is stored on the form content and what is included in the submission event.

#### Scenario: Built-in email integration

- **WHEN** the application `no.item.forms` registers an integration with id `email`
- **THEN** its full id is `no.item.forms:email`

### Requirement: Request-aware registration

The `extensions` function SHALL receive the current request and SHALL run in the context of the current site with the providing application as the current application, so it can read its own site configuration and localize its texts. It MAY return different integrations for different sites.

#### Scenario: Integration enabled per site

- **WHEN** the built-in email form type is not enabled in a site's configuration
- **THEN** `extensions` returns no email integration for that site and editors cannot select it

#### Scenario: Localized display name

- **WHEN** `extensions` is called
- **THEN** the integration can resolve `displayName` and `description` in the locale of the request

#### Scenario: Extensions function throws

- **WHEN** an application's `extensions` function throws
- **THEN** a warning is logged, that application contributes no integrations, and other applications' integrations are unaffected

### Requirement: Selecting an integration

The forms application SHALL list every registered integration, with its full id, display name, description and providing application, in the "Form type" selector of the form content type.

#### Scenario: Editor opens the selector

- **WHEN** the editor opens "Form type" on a form
- **THEN** every integration registered for the current site is listed

### Requirement: Reference schema

An integration's `jsonSchema` SHALL be a JSON Schema (draft 2020-12) of type `object` describing the submitted values. Each property key SHALL be the name of a form field. Properties SHALL be of type `string`, or of type `array` for multiple-choice fields. The schema MAY list `required` properties and MAY use the validation keywords `minLength`, `maxLength`, `pattern`, `minItems` and `maxItems`.

#### Scenario: Email reference schema

- **WHEN** the email integration declares string properties `name` (with `minLength` 3), `email` and `subject`, all required
- **THEN** forms using the integration are expected to have required fields named `name`, `email` and `subject`

### Requirement: Prepopulating fields

An integration's `values` function SHALL return an object mapping field names to values. The forms application SHALL use these as the initial values of the matching fields for forms using the integration. Values the user has entered SHALL take precedence over prepopulated values.

#### Scenario: Logged-in user opens an email form

- **WHEN** a logged-in user opens a form using the email integration
- **THEN** the `name` and `email` fields are filled in with the user's display name and email

#### Scenario: User overrides a prepopulated value

- **WHEN** the user changes a prepopulated value and submits the page
- **THEN** the user's value is kept

### Requirement: Handling submissions

The application providing an integration SHALL handle submissions by listening, in its `main.ts`, for the `custom.form.submit` event with `localOnly: true`, and SHALL act only on events whose `integration.id` is the full id of one of its own integrations. The event data contains the site id, form id, branch, user key, integration, field definitions and submitted values.

#### Scenario: Submission for the application's own integration

- **WHEN** a form using `no.item.forms:email` is submitted
- **THEN** the forms application's listener handles the event

#### Scenario: Submission for another integration

- **WHEN** a form using another application's integration is submitted
- **THEN** the listener ignores the event

### Requirement: Schema of an editor's form

The forms application SHALL derive a JSON Schema from each form: one property per field keyed by the field's name, with the field's label as description. Input and textarea fields SHALL be strings carrying their `minLength`, `maxLength` and `pattern` rules; checkboxes SHALL be arrays of strings carrying their `minItems` and `maxItems` rules; all other fields SHALL be strings. Fields with the required rule, and every radio buttons field, SHALL be listed in `required`.

#### Scenario: Required input with minimum length

- **WHEN** a form has a required input field named `name` with minimum length 3
- **THEN** the form's schema has a string property `name` with `minLength` 3, and `name` is listed in `required`

#### Scenario: Radio buttons field

- **WHEN** a form has a radio buttons field named `contact`
- **THEN** `contact` is listed in `required`

#### Scenario: Schema is requested from the service

- **WHEN** the `json-schema` service is requested with the id of a form
- **THEN** the form's schema is returned as JSON

#### Scenario: Id is not a form

- **WHEN** the `json-schema` service is requested with a missing id or the id of other content
- **THEN** the response is 404

### Requirement: Patterns in the schema

A field's pattern SHALL be given in the form's schema as the bare regular expression, without the slashes the editor writes around it, so that a JSON Schema validator reads it as the form does. A pattern without flags SHALL be the `pattern` keyword. A pattern with the flags `i` or `m` SHALL be the `regexp` keyword instead, as an object with `pattern` and `flags`, the way the `regexp` keyword of ajv-keywords reads it. A pattern that is not a valid regular expression SHALL be left out.

#### Scenario: Pattern without flags

- **WHEN** a field has the pattern `/^\d{4}$/`
- **THEN** its schema property has `pattern` with the value `^\d{4}$`

#### Scenario: Pattern with a flag

- **WHEN** a field has the pattern `/^yes$/i`
- **THEN** its schema property has `regexp` with `pattern` `^yes$` and `flags` `i`, and no `pattern` keyword

#### Scenario: Invalid pattern

- **WHEN** a field has the pattern `/[a-/`
- **THEN** its schema property has neither `pattern` nor `regexp`

### Requirement: Checking a form against its integration

When a form's integration has a reference schema, the forms application SHALL compare the form's schema with it and report errors and warnings in the form's locale, each naming the integration and the field.

#### Scenario: Required field is missing or not required

- **WHEN** the reference schema requires `subject` and the form has no required field named `subject`
- **THEN** an error says the form type requires a field named `subject` with "required" selected

#### Scenario: Optional field is missing

- **WHEN** the reference schema has an optional property `phone` and the form has no field named `phone`
- **THEN** a warning says the form type requires an optional field named `phone`

#### Scenario: Optional field is required in the form

- **WHEN** the reference schema has an optional property `contact` and the form has a field named `contact` that is required, such as radio buttons
- **THEN** no warning is reported for `contact`

#### Scenario: Validation rule is missing

- **WHEN** the reference schema has `minLength` on `name` and the form's `name` field has no minimum length rule
- **THEN** a warning says the field `name` needs "minimum length" selected

#### Scenario: Pattern with flags in the form

- **WHEN** the reference schema has `pattern` on a property and the form's field has a pattern with flags
- **THEN** no warning is reported, since `regexp` counts as a pattern

#### Scenario: Form satisfies the schema

- **WHEN** every required and optional property and validation keyword of the reference schema has a counterpart in the form
- **THEN** no errors or warnings are reported

### Requirement: Consequences of a failed check

Errors and warnings from the check SHALL be shown to the editor above the form in preview and edit mode. A form with errors SHALL NOT be served in live mode. Warnings SHALL NOT prevent the form from being served.

#### Scenario: Form with an error is published

- **WHEN** a visitor requests a form whose check reports an error
- **THEN** the form fails to render

#### Scenario: Form with only warnings

- **WHEN** a visitor requests a form whose check reports only warnings
- **THEN** the form is rendered and can be submitted
