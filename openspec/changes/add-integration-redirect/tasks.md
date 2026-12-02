# Tasks

## 1. Settle the two unknowns

- [ ] 1.1 In a local sandbox, call a member function of another application's definition from `ExtensionsBean` with an object argument, and record in design.md which form of argument arrives intact (nested `fields` array and `values` map readable in the receiving script). Verified by a log line from the receiving function showing a field name and a value.
- [ ] 1.2 Check whether `lib-event` `send` with `distributed: false` runs local listeners before returning (read the XP event publisher source for the project's `xpVersion`, or log timestamps in the email listener and after `sendEvent`). Record the answer in design.md under the first risk. Verified by the recorded evidence.

## 2. Integration API

- [ ] 2.1 Add optional `redirect?: (submission: FormEvent<SubmittedValues>) => string | undefined` to `FormExtensions` in `lib/forms/extensions.ts` and expose `hasRedirect` on `Integration`. Verified by `npm run check:types:server` passing.
- [ ] 2.2 Add `getRedirectUrl(id, submission)` to `ExtensionsBean.java`, following `getPrepopulationValues`, using the argument form chosen in 1.1; return `null` when the member is missing or not a function. Add `hasRedirect` to `IntegrationsMapper`. Verified by `./gradlew build` passing.
- [ ] 2.3 Add `getRedirectUrl(id, submission)` to `lib/forms/extensions.ts`: returns `undefined` for no value, the URL when it is absolute `http`/`https` or starts with a single `/`, and throws otherwise, naming the integration id. Put the URL check in a pure function. Verified by a new `src/test/extensions.test.mts` covering: `https://` URL, `/path`, `undefined`, `null`, `""`, `javascript:` URL, relative `thanks`, protocol-relative `//host` (rejected).
- [ ] 2.4 Document `redirect` in the README under "Registering a form type": signature, the two example uses (`pageUrl({ params: { page: "0" } })` and an external payment URL), what returning nothing means, that a failure stops the submission, that it runs on the request thread, and the read-after-write guidance decided in 1.2. Verified by the README example type-checking when pasted into `forms/forms.ts`.

## 3. Form view

- [ ] 3.1 In the submit branch of `form-view.ts`, build the submission data once, resolve the destination with `getRedirectUrl` before `sendFormEvent`, and redirect to it or to the success page. Reuse the built data for the event. Verified by manual test with a temporary `redirect` on the email integration returning `/`: submitting lands on `/`, the email is still sent, and returning to the form shows empty fields.
- [ ] 3.2 Make a failing `redirect` stop the submission: no event, saved answers kept, error logged with the integration id. Verified by a temporary `redirect` that throws: no email is sent, and reloading the form shows the previously entered answers.
- [ ] 3.3 Render the submitting page's form with `data-turbo="false"` when the form's integration has `hasRedirect`: pass a flag from `form-view.ts` through `getPages` to `page-form` and `page-review`, set only on the page that submits. Verified by Storybook stories for both partials with the flag on and off, and by inspecting the rendered HTML of a non-submitting page (no attribute).
- [ ] 3.4 Verify the form-view scenarios without an integration and with an integration that has no `redirect` still end on the success page. Verified by submitting a form with no "Form type" and one with the unmodified email integration.

## 4. Integration check

- [ ] 4.1 On a site that loads Turbo, with a test integration whose `redirect` returns an `https://` URL on another domain, submit from the review page and confirm the browser navigates there; then request the form's success page by its page number and confirm it renders. Verified by observing both in the browser.
- [ ] 4.2 With a test integration whose `redirect` returns `pageUrl({ params: { page: "0" } })` and whose `values()` returns the saved state, edit and submit, and confirm the preview shows the new values. Verified in the browser; if it shows old values, apply the fallback from 1.2 and re-test.
- [ ] 4.3 Run `npm run check` and `./gradlew build`, and `openspec validate add-integration-redirect --strict`. Verified by all three passing.

## Workflow follow-up

- Archive the change after review so the deltas are merged into `form-integrations` and `form-view`.
