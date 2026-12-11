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

Each integration definition SHALL be an object with a required `id` and `displayName`, and optionally a `description`, a `jsonSchema` (the reference schema), a `values` function (prepopulation) and a `post` function (handling the submission). The `id` SHALL be unique within the application.

#### Scenario: Minimal definition

- **WHEN** a definition has only `id` and `displayName`
- **THEN** the integration is selectable, forms using it are not checked against a schema, no fields are prepopulated and submissions are only announced by the submission event

### Requirement: Integration identity

The forms application SHALL identify an integration by its full id, `<application key>:<id>`. This full id SHALL be what is stored on the form content and what is included in the submission event.

#### Scenario: Built-in email integration

- **WHEN** the application `no.item.forms` registers an integration with id `email`
- **THEN** its full id is `no.item.forms:email`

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

An integration SHALL handle the submissions of its forms in its `post` function. The forms application SHALL still emit the `custom.form.submit` event after a successful submission, for applications that only need to be told about it; a listener SHALL use `localOnly: true` and act only on events whose `integration.id` is the full id of one of its own integrations. The event data contains the submission id, site id, form id, branch, user key, integration, field definitions and values.

#### Scenario: Submission for the application's own integration

- **WHEN** a form using `no.item.forms:email` is submitted
- **THEN** the forms application's `post` function handles the submission, and the event is emitted afterwards

#### Scenario: Submission for another integration

- **WHEN** a form using another application's integration is submitted
- **THEN** only that application's `post` function is called, and the forms application's `post` function is not

#### Scenario: Failed submission is not announced

- **WHEN** an integration's `post` fails
- **THEN** no `custom.form.submit` event is emitted for that submission

#### Scenario: Listener recognises the submission

- **WHEN** a listener receives the event for a submission
- **THEN** the event data has the same submission id as `post`'s `req.form.submissionId` for that submission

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

### Requirement: Submit hook

When a valid form is submitted, the forms application SHALL call the `post` function of the form's integration, if it has one, once for each new attempt of a submission id, as "One submission per submission id" in `form-view` describes, synchronously, before the submission event is emitted and before the user is redirected. It SHALL be called with the integration's application as the current application and the form's site in the request.

#### Scenario: Form with an integration that has post

- **WHEN** a valid form using an integration with a `post` function is submitted
- **THEN** `post` is called once, and the submission event is emitted only after it returns

#### Scenario: Repeat of a successful submission

- **WHEN** the same submission id is submitted again after its first submission succeeded
- **THEN** `post` is not called again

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

### Requirement: Redirect after submission

When an integration's `post` function succeeds and its response has a `redirect`, the user SHALL be sent to that URL after submitting, in place of the success page. The URL SHALL be either an absolute `http` or `https` URL with a host, which may be on another domain, or a path starting with a single `/` with no backslash, whitespace or control character. A missing, `null` or empty `redirect` SHALL mean the success page. When `post` fails, `redirect` SHALL be ignored.

#### Scenario: Settings integration returns to the read-only preview

- **WHEN** `post` saves the values and returns `{ redirect: <the form's URL with page=0> }`
- **THEN** after submitting, the user sees the read-only preview of the form's values

#### Scenario: Payment integration sends the user to another domain

- **WHEN** `post` creates a payment and returns `{ redirect: "https://pay.example.com/session/123" }`
- **THEN** after submitting, the user is sent to that URL

#### Scenario: No redirect in the response

- **WHEN** `post` returns `undefined`, `{ status: 200 }` or `{ redirect: "" }`
- **THEN** the user is sent to the success page

#### Scenario: Destination depends on the submission

- **WHEN** `post` builds the URL from data it created for the submission, such as an order id
- **THEN** the user is sent to the URL built for their submission

#### Scenario: Failed submission with a redirect

- **WHEN** `post` returns `{ status: 400, redirect: "https://pay.example.com", body: { message: "Card refused" } }`
- **THEN** the user is not redirected and sees the message on the submitting page

#### Scenario: Headless frontend gets the URL

- **WHEN** a frontend posts to the submit API and `post` returns `{ redirect: "https://pay.example.com/session/123" }`
- **THEN** the API answers with status 200 and `{ "status": "submitted", "redirect": "https://pay.example.com/session/123" }`

#### Scenario: Headless frontend gets a path

- **WHEN** a frontend posts to the submit API and `post` returns `{ redirect: "/settings?page=0" }`
- **THEN** the API answers with `{ "status": "submitted", "redirect": "/settings?page=0" }`, unchanged, and the frontend decides what the path is relative to

### Requirement: Unusable redirect

When `post` succeeds with a `redirect` that is not a usable URL, the submission SHALL fail as when `post` throws: no submission event is emitted, the user's answers are kept, the user sees the general failure message, and the error is logged with the integration's id.

#### Scenario: Script URL

- **WHEN** `post` returns `{ redirect: "javascript:alert(1)" }`
- **THEN** the form is not submitted, the user sees the general message and the error is logged

#### Scenario: Relative or protocol-relative URL

- **WHEN** `post` returns `{ redirect: "thanks" }` or `{ redirect: "//evil.example" }`
- **THEN** the form is not submitted and the error is logged

### Requirement: Submission id in the hook

The request given to `post` SHALL include the form's submission id in `form.submissionId`, and SHALL NOT include it among `params` or `form.values`.

#### Scenario: Same form submitted twice

- **WHEN** the same filled-in form is submitted twice and the first `post` succeeded
- **THEN** `post` is called once, with that submission id

#### Scenario: Retry after a failure

- **WHEN** the first `post` for a submission failed, for example because a system it calls timed out, and the user submits again
- **THEN** `post` is called again with the same `form.submissionId`, so the integration can pass it on as an idempotency key and find out whether the first attempt reached the receiver

#### Scenario: Id is not a value

- **WHEN** `post` reads `req.params` and `req.form.values`
- **THEN** neither contains `_submissionId`
