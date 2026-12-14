# form-guillotine Specification

## Purpose

How a form is exposed through Guillotine, so that a headless frontend can render it, start it with the right values,
and send it, without the `form-view` part.

## Requirements

### Requirement: Prepopulated values in Guillotine

A form in Guillotine SHALL have a `prepopulatedValues` field: a JSON object with the values its integration's `values()` returns, keyed by field name, for fields of the form only. It SHALL never be null.

#### Scenario: Logged-in visitor's email form

- **WHEN** a frontend queries a form that uses the email integration, with the identity of a logged-in user
- **THEN** `prepopulatedValues` has `name` and `email` with that user's display name and email

#### Scenario: Value for a name the form does not have

- **WHEN** an integration's `values()` returns `{ "email": "a@example.com", "customerId": "123" }`, and the form has a field `email` but none named `customerId`
- **THEN** `prepopulatedValues` is `{ "email": "a@example.com" }`

#### Scenario: Hidden field

- **WHEN** an integration's `values()` returns a value for the name of a hidden field of the form
- **THEN** that value is in `prepopulatedValues`, as the `form-view` part would post it in place of the field's own value

### Requirement: Shape of the prepopulated values

Each value in `prepopulatedValues` SHALL have the shape the page's `validationSchema` describes for its field: an array of strings for checkboxes, a string for every other field. A number or boolean SHALL be given as its text. Null, undefined, empty strings and other values SHALL be left out, as SHALL a field left with no value.

#### Scenario: Checkboxes from a single value

- **WHEN** an integration's `values()` returns `{ "interests": "a" }`, and `interests` is checkboxes
- **THEN** `prepopulatedValues` has `"interests": ["a"]`

#### Scenario: Text field from several values

- **WHEN** an integration's `values()` returns `{ "name": ["Ann", "Bo"] }`, and `name` is a text field
- **THEN** `prepopulatedValues` has `"name": "Ann"`

#### Scenario: Number and missing value

- **WHEN** an integration's `values()` returns `{ "age": 42, "email": null }` for a form with text fields `age` and `email`
- **THEN** `prepopulatedValues` is `{ "age": "42" }`

### Requirement: Forms without prepopulated values

`prepopulatedValues` SHALL be an empty object when the form has no integration, when its integration is not installed or has no `values()`, and when `values()` returns something that is not an object, such as undefined.

#### Scenario: Form without an integration

- **WHEN** a frontend queries a form that has no integration
- **THEN** `prepopulatedValues` is `{}`

#### Scenario: Integration without values()

- **WHEN** a frontend queries a form whose integration has a `post` but no `values()`
- **THEN** `prepopulatedValues` is `{}`

### Requirement: Failing prepopulation

When the integration's `values()` throws, the error SHALL be logged with the form's id and the integration's id, and `prepopulatedValues` SHALL be an empty object. The rest of the query SHALL be answered as without the field.

#### Scenario: values() throws

- **WHEN** a frontend queries a form's `_id`, `data` and `prepopulatedValues`, and the integration's `values()` throws
- **THEN** the answer has the form's `_id` and `data`, `prepopulatedValues` is `{}`, and the error is in the server log

### Requirement: Prepopulation as the requesting user

`values()` SHALL run as the user of the Guillotine request, with the form as the current content and its nearest site as the current site. A value that depends on the visitor SHALL therefore only be there when the frontend queries Guillotine with the visitor's identity.

#### Scenario: Anonymous query

- **WHEN** a frontend's server queries a form that uses the email integration without a visitor's identity
- **THEN** `prepopulatedValues` has neither `name` nor `email`

#### Scenario: Site config of the form's site

- **WHEN** an integration's `values()` reads `getSiteConfig()` through Guillotine, which is served outside any site
- **THEN** it gets its configuration on the form's site

### Requirement: Prepopulated values on the queried branch

`values()` SHALL run on the branch Guillotine is queried on, so that `getContent()` in it gives the form as it is on that branch.

#### Scenario: Draft and master

- **WHEN** a form is changed on draft after it was published, and its integration's `values()` reads the form with `getContent()`
- **THEN** a query on draft runs `values()` with the draft form, and a query on master with the published form
