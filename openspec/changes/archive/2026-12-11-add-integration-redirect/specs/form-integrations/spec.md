# Spec Delta

## ADDED Requirements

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

## MODIFIED Requirements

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
