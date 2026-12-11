# Spec Delta

## ADDED Requirements

### Requirement: Submit hook

When a valid form is submitted, the forms application SHALL call the `post` function of the form's integration, if it has one, once, synchronously, before the submission event is emitted and before the user is redirected. It SHALL be called with the integration's application as the current application and the form's site in the request.

#### Scenario: Form with an integration that has post

- **WHEN** a valid form using an integration with a `post` function is submitted
- **THEN** `post` is called once, and the submission event is emitted only after it returns

#### Scenario: Invalid form

- **WHEN** a form is submitted with an answer that fails validation
- **THEN** `post` is not called

#### Scenario: Integration without post

- **WHEN** a valid form using an integration without a `post` function is submitted
- **THEN** the submission event is emitted and the user is redirected as before

#### Scenario: Integration not found

- **WHEN** a valid form names an integration that cannot be found when it is submitted, because its application is not installed
- **THEN** no `post` is called, and the form is submitted as one without an integration

### Requirement: Form context of the integration's functions

Every function of an integration definition (`extensions`, `values`, `post` and any later member function) SHALL run with the form as the current content and its nearest site as the current site, so that `getContent()`, `getSite()` and `getSiteConfig()` return the form, its site and the application's configuration there, wherever the form is shown or submitted. Without a saved form the user can read, or without a site, the request's content or site SHALL stay.

#### Scenario: Submit hook reads the form

- **WHEN** an integration's `post` calls `getContent()` while a form is submitted on the form's page, in a form picker or through the headless submit API
- **THEN** it gets the form content, with the form's id

#### Scenario: Prepopulation reads the form

- **WHEN** an integration's `values()` calls `getContent()` and `getSiteConfig()` while a form is shown in a form picker
- **THEN** it gets the form content and its own configuration on the form's site, not the picker's page

#### Scenario: Form check on save

- **WHEN** an editor saves a form that names an integration, and its `extensions` calls `getContent()` while the form is checked
- **THEN** it gets the form as stored before this save, without the editor's unsaved changes

### Requirement: Submit hook request

The `post` function SHALL receive a request shaped like an XP controller's request: the request the form was submitted in (the page's request in the part, the API's request in the headless submit API), with `params` holding the form's values, and a `form` object holding the id of the form's nearest site (the request's site for a form outside any site), form id, branch, user key if any, the integration, the field definitions and the submitted values with option texts.

#### Scenario: Reading the request

- **WHEN** the form is submitted by a logged-in user
- **THEN** `post` receives the request's method, cookies and headers, and `form.userKey` is the user's key

#### Scenario: Headless frontend

- **WHEN** a frontend posts the form's values to the submit API
- **THEN** `post` receives the request to the API, with `params` and `form` built the same way as in the part

### Requirement: Values in the submit hook request

The `params` of the request given to `post` SHALL hold the raw value of every field of the form that `form.values` has, from every page, with option values rather than texts: an empty text is left out, and in the part a checkboxes field with every option unchecked is an empty list (the submit API cannot receive an empty list, so there it is left out). It SHALL hold no other parameter, so `params` and `form.values` have the same keys.

#### Scenario: Reading the values

- **WHEN** the user selected the option with value `no` and text "Norway" in the field `country`, and submitted the form
- **THEN** `post` receives `params.country` as `no` and `form.values.country` as "Norway"

#### Scenario: Values from an earlier page

- **WHEN** a form without a review page has `email` on page 1, and the user submits page 2
- **THEN** `post` receives `params.email` with the value entered on page 1

#### Scenario: Parameters that are not fields

- **WHEN** the form is submitted with the honeypot field, a Turnstile token and the page number among the posted parameters
- **THEN** none of them is in `params`, and `params` and `form.values` have the same keys

### Requirement: Submit hook response

The `post` function SHALL return a response shaped like an XP controller's response, or nothing. A missing response, or a `status` from 200 to 399 (or no `status`), SHALL mean the submission succeeded. A `status` from 400 to 599 SHALL mean it failed. On failure, `body` MAY hold a `message` for the user and `errors`, a list of messages per field name. On success, `body` SHALL be ignored.

#### Scenario: Function returns nothing

- **WHEN** `post` returns `undefined`
- **THEN** the submission succeeds

#### Scenario: Success with a text body

- **WHEN** `post` returns `{ status: 200, body: "OK" }`
- **THEN** the submission succeeds

#### Scenario: Success with a status

- **WHEN** `post` returns `{ status: 201 }`
- **THEN** the submission succeeds

#### Scenario: API refuses the answers

- **WHEN** `post` returns `{ status: 400, body: { errors: { email: ["This email address is already registered"] } } }`
- **THEN** the submission fails with that error on the field `email`

#### Scenario: API is unavailable

- **WHEN** `post` returns `{ status: 503, body: { message: "The service is unavailable. Try again later." } }`
- **THEN** the submission fails with that message

### Requirement: General message for a failure without details

When `post` fails with a readable response that has neither a message nor field errors, the submission SHALL fail with the general localized message, as when `post` throws. An empty message SHALL count as no message.

#### Scenario: Failure without a message or errors

- **WHEN** `post` returns `{ status: 400 }`
- **THEN** the submission fails with the general localized message, and nothing is logged

#### Scenario: Empty message

- **WHEN** `post` returns `{ status: 400, body: { message: "" } }`
- **THEN** the submission fails with the general localized message, in the part and in the submit API alike

### Requirement: Submit hook failure

When `post` fails, the forms application SHALL NOT emit the submission event and SHALL keep the user's answers. When `post` throws, or returns a response it cannot read (a status that is not a whole number from 200 to 599, a failure body that is not an object, a non-string message, or errors not given as lists of strings per field), the submission SHALL fail with a general localized message, and the error SHALL be logged with the integration's id.

#### Scenario: Function throws

- **WHEN** `post` throws while a valid form is being submitted
- **THEN** no submission event is emitted, the answers are kept, the user sees the general message and the error is logged

#### Scenario: Unreadable response

- **WHEN** `post` returns `{ status: "ok" }`, `{ status: 404.5 }` or `{ status: 400, body: { errors: { email: "taken" } } }`
- **THEN** the submission fails with the general message and the error is logged

#### Scenario: Headless frontend gets the failure

- **WHEN** a frontend posts to the submit API and `post` returns `{ status: 409, body: { message: "Already registered" } }`
- **THEN** the API answers with status 409 and the body `{ "status": "failed", "message": "Already registered" }`, and no submission event is emitted

#### Scenario: Headless frontend and a throwing hook

- **WHEN** a frontend posts to the submit API and `post` throws
- **THEN** the API answers with status 500 and `{ "status": "failed", "message": <the general message> }`

## MODIFIED Requirements

### Requirement: Request-aware registration

The `extensions` function SHALL receive the current request and SHALL run with the providing application as the current application, in the context of the form's site when it is called for a form, and otherwise of the current site, so it can read its own site configuration and localize its texts. It MAY return different integrations for different sites.

#### Scenario: Integration enabled per site

- **WHEN** the built-in email form type is not enabled in a site's configuration
- **THEN** `extensions` returns no email integration for that site and editors cannot select it

#### Scenario: Localized display name

- **WHEN** `extensions` is called
- **THEN** the integration can resolve `displayName` and `description` in the locale of the request

#### Scenario: Extensions function throws

- **WHEN** an application's `extensions` function throws
- **THEN** a warning is logged, that application contributes no integrations, and other applications' integrations are unaffected

#### Scenario: Form shown on another site

- **WHEN** a form picker on one site shows a form from another site
- **THEN** `extensions` reads its configuration on the form's site

### Requirement: Integration definition

Each integration definition SHALL be an object with a required `id` and `displayName`, and optionally a `description`, a `jsonSchema` (the reference schema), a `values` function (prepopulation) and a `post` function (handling the submission). The `id` SHALL be unique within the application.

#### Scenario: Minimal definition

- **WHEN** a definition has only `id` and `displayName`
- **THEN** the integration is selectable, forms using it are not checked against a schema, no fields are prepopulated and submissions are only announced by the submission event

### Requirement: Handling submissions

An integration SHALL handle the submissions of its forms in its `post` function. The forms application SHALL still emit the `custom.form.submit` event after a successful submission, for applications that only need to be told about it; a listener SHALL use `localOnly: true` and act only on events whose `integration.id` is the full id of one of its own integrations. The event data contains the site id, form id, branch, user key, integration, field definitions and submitted values.

#### Scenario: Submission for the application's own integration

- **WHEN** a form using `no.item.forms:email` is submitted
- **THEN** the forms application's `post` function handles the submission, and the event is emitted afterwards

#### Scenario: Submission for another integration

- **WHEN** a form using another application's integration is submitted
- **THEN** only that application's `post` function is called, and the forms application's `post` function is not

#### Scenario: Failed submission is not announced

- **WHEN** an integration's `post` fails
- **THEN** no `custom.form.submit` event is emitted for that submission
