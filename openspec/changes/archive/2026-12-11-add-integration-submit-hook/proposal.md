# Proposal

## Why

Integrations handle a submission by listening for the `custom.form.submit` event, after the user has already been redirected to the success page. When the integration forwards the answers to an API and the API refuses them (a validation rule the form does not know, a duplicate, the service being down), there is no way to tell the user: the success page has been shown and the answers have been deleted. The same holds for the built-in email type: when the mail server refuses the email, the submission is lost silently. Integrations need to handle the submission inside the request, and be able to answer with a failure the user sees.

## What Changes

- An integration definition gets an optional `post(req)` function, shaped like an XP controller's `post` export. It is called synchronously when a valid form is submitted, after validation and spam prevention, and before the submission event, deleting the saved answers or redirecting. It is the primary way to handle a submission.
- `req` is like an XP request: the request the form was posted in (the page's request in the part, the API's request in the headless submit API), with `params` holding the raw values of every field of the form that has a value (the same keys as the values in `form`), from every page, and nothing else (no page number, honeypot or Turnstile token), plus a `form` object with what the event carries today (site id, form id, branch, user key, integration, field definitions and the values with option texts).
- It returns a response like an XP controller does: `status`, `redirect` and `body`. A 2xx or 3xx status (or no response) means the submission succeeded. A 4xx or 5xx status means it failed, and `body` can carry a message for the user and errors keyed by field name.
- On failure the user stays on the submitting page: the message and field errors are shown in the error summary (field errors link to their fields), the answers are kept, and no event is emitted. If `post` throws, the user sees a general failure message instead.
- On success the `custom.form.submit` event is still emitted, after `post`, for listeners that only need to know about the submission. It is no longer the recommended way for an integration to handle its own submissions.
- Every function of an integration definition in `forms/forms.ts` (`extensions(req)`, `values()` and `post(req)`) runs in the context of the form: `getContent()` from `/lib/xp/portal` returns the form content, `getSite()` the form's site and `getSiteConfig()` the integration's application config there, also in a form picker, in the headless submit API and in the form check on save. Today `getContent()` returns whatever page is being viewed (the picker's page, or nothing in the API), and `values()` runs outside that context.
- The headless submit API calls `post` too, and answers a failure with the hook's status and `{ status: "failed", message, errors }`.
- The built-in email form type sends its email in `post` instead of in an event listener, so a missing setting or a refused email is shown to the user instead of being lost. The forms application no longer listens for its own event: the listener in `main.ts`, including its special case for `no.ege.www:email`, is removed. **BREAKING** for the application behind `no.ege.www:email`, which relied on that listener to have its emails sent and must add its own `post` (or listener) before upgrading.
- The response type includes `redirect`, as an XP response does, for where the user is sent after a successful submission. It replaces the separate `redirect(submission)` function planned in `add-integration-redirect`. This change only reserves the member: until `add-integration-redirect` is applied on top of it, a returned `redirect` is ignored and the user goes to the success page (see Impact).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `form-integrations`: the definition gains `post`; a new requirement that the definition's functions run in the form's context (`getContent()` is the form), and "Request-aware registration" names the form's site; new requirements for its request, its response and its failures; "Handling submissions" makes `post` the primary way and the event secondary.
- `form-view`: submitting calls the integration's `post` before emitting the event; a failed submission keeps the user on the submitting page with the integration's messages.
- `field-rendering`: the error summary can show a message without a link and errors for names that are not fields, links errors on the last form page to their form pages, and gets focus after a failed `post`.
- `form-styling`: the `ds-error-summary` holds that message before its list.
- `form-picker-view`: a one-page form chosen in the picker that the integration's `post` refuses is shown again inside the picker with the hook's messages and status.
- `integration-types` (from `add-integration-types-package`): the definition type gains `post`, and the package exports its request and response types.
- `email-form-type`: the email is sent in the request that submits the form, before the submission event, instead of by an event listener; missing settings and a refused email are reported to the user.

## Impact

- **Order of the integration changes**: `add-integration-types-package`, `add-integration-submit-hook`, `add-integration-redirect`, `add-integration-review-transform`. This change comes after the types package and before the other two.
- **Integration API** (`FormExtensions` in `packages/lib-forms`, from `add-integration-types-package`): new optional `post` member and its request/response types. Additive.
- **Extension loader** (`ExtensionsBean.java`, `FormTypes.java`): a call that runs the integration's `post` with a request object in the integration's application context; the temporary request every call runs in carries the form content, and `values()` moves inside it.
- **Submit paths**: `form-view.ts` (submit branch) and `apis/submit/submit.ts` call `post` before `sendFormEvent`; `SubmitResult` of the submit API gains a `failed` variant (documented in the README's headless section).
- **Error summary** (`error-summary.ts`/`.ftlh`): can show a general message that is not tied to a field.
- **Built-in email type**: `forms/forms.ts` (`post` sends the email and reports failures; `handleEmailForm` and `EmailFormData` are replaced by unexported top-level functions that `post` delegates to), `main.ts` (removed, since its only content is the listener).
- **`add-integration-review-transform`** (applied after `add-integration-redirect`): reuses the bean helper this change adds for calling a member function with an argument, and its MODIFIED "Integration definition" requirement lists both `post` and `review`.
- **`add-integration-redirect`** (not implemented, applied after this change): revised to build on `post`. It implements `redirect` in `post`'s response (URL rules, Turbo opt-out based on `hasPost`), and adds the submission id to `post`'s request and to the event.
- **README**: "Registering a form type" documents `post`; "Listening for form submissions" explains that the event is for observers and that integrations should use `post`.
