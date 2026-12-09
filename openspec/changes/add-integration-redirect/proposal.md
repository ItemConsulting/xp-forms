# Proposal

## Why

After a form is submitted the user always lands on the form's success page. That is the wrong destination for two kinds of integration: a settings form, where the user should return to the read-only view of what they just saved, and a form that starts an external flow such as a payment, where the user must continue on another domain.

## What Changes

The integration changes are applied in this order: `add-integration-types-package`, `add-integration-submit-hook`, `add-integration-redirect`, `add-integration-review-transform`. This change builds on `add-integration-submit-hook`, which must be applied first: it adds the integration's `post(req)` hook, called synchronously before the submission event, returning a response shaped like an XP controller's.

- `redirect` in `post`'s response becomes where the user is sent after a successful submission, in place of the success page, as `redirect` does in an XP controller's response. There is no separate `redirect` function on the definition.
- The URL can point back into the form (for example the form's URL with `page=0`, the read-only preview, built with `pageUrl({ id: req.form.formId, params: { page: "0" } })`) or to any other site, including a different domain. It must be an absolute `http`/`https` URL, or a path starting with a single `/` that has no backslash, whitespace or control character; a bare query string such as `?page=0` or another relative URL is not usable.
- When the integration has no `post`, or `post` succeeds without `redirect`, the user is sent to the success page as today. When `post` fails, `redirect` is ignored. No existing integration changes behaviour.
- A `redirect` that is not a usable URL makes the submission fail like any other failed `post`: the user sees a general message, the answers are kept, and no event is emitted.
- The headless submit API includes the URL in its answer (`{ status: "submitted", redirect }`), as `post` returned it, so a frontend can send the user there. A path (starting with `/`) is passed on unchanged; the frontend decides what it is relative to.
- The submitting form works when the destination is on another domain, also on sites that use Turbo.
- The success page stays reachable by its page number, so an external flow can send the user back to it.
- Each filled-in form gets a submission id that stays the same when the same form is submitted again (double click, back button), and is new for a new visit. `post` receives it in `req.form.submissionId`, and the submission event includes it, so a payment integration can pass it to the provider as an idempotency key and a listener can recognise a repeat. It belongs to the form, so it fits the rule that the event carries only the form's data.
- Each submission id is handled once. A repeat of a submission that succeeded calls neither `post` nor the event, and replays the first outcome (the same redirect or the success page), also on another node of a cluster. A repeat that arrives while the first is still being handled waits for it. A failed submission is never recorded as handled: its failure is kept only for two minutes, so repeats that were already waiting can show it, and trying again calls `post` again with the same id, which the integration can pass on as an idempotency key. Repeats are recognised only by the submission id, never by the answers, and before the Turnstile check, since a repeat carries a Turnstile token that has already been used. The honeypot check still runs on every post.
- The general failure message says the form could not be confirmed as sent and that the answers are kept, so the user can try again. It does not say the form was not sent, since a first attempt that a repeat waited for may still finish. It makes no promise about duplicates, which depends on the integration; an integration that passes the submission id on can say so in its own message.
- Extra presses of the submit button are ignored in the browser while a submission is in progress, without disabling the button.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `form-integrations`: new requirements for `redirect` in `post`'s response and for an unusable `redirect`; `post`'s request gains the submission id, and "Handling submissions" lists it in the event data.
- `integration-types` (from `add-integration-types-package`): the event type gains an optional submission id.
- `form-content-type`: `_submissionId` is a reserved field name, reported to the editor.
- `field-validation`: an answered repeat of the submitting page is not validated again.
- `form-design-principles`: "Forms work without JavaScript" allows the integration's redirect after submitting, and without script the submitting page with an invalid answer gets only the field errors, not the Turnstile message.
- `turnstile`: the widget requirement points to both exceptions, a held submission sent without a token on an invalid submitting page gets the validation errors, and the failure message no longer claims the form was not sent.
- `spam-prevention`: a post that is answered with the outcome of an earlier submission with the same id is not verified with Turnstile again, since its token has been used; on the submitting page, Turnstile is checked only when validation passes; the honeypot still applies.
- `form-picker-view`: a one-page form chosen in the picker goes to the destination after submission, not always to the success page; a repeated submission of its first page that failed or timed out is shown again inside the picker with that outcome's status (new requirement "Repeated submission of the first page").
- `form-view`: a successful submission redirects to the integration's URL when there is one; "Answers kept after a failed submission" (from `add-integration-submit-hook`) saves only the answers of the post that called `post`, not of an answered repeat; going back after a successful submission shows an empty form (a restored page is reloaded when scripts run, Turbo does not cache the pages, and a later page without saved answers redirects to `page=1`); an answered repeat (a post that gets an earlier submission's outcome, at once or after waiting, or whose wait for it times out) is not validated again; every form has a submission id, which the submission event includes; the settings-page scenarios of the read-only preview no longer always end on the success page.

## Impact

- **Depends on** `add-integration-submit-hook` (the `post` hook, its request and response types, `toSubmitOutcome` and the shared bean helper).
- **Integration API** (`packages/lib-forms`): `FormSubmitResponse.redirect` gets its meaning, and `req.form` and `FormEvent` gain `submissionId`. No new member on the definition.
- **Extension loader**: `IntegrationsMapper` exposes `hasPost`, so a page can tell whether the integration has a hook without calling it. It goes on the app's internal integration type, not the package's public `Integration`. No new call.
- **Submit paths**: `form-view.ts` redirects to the URL from the outcome; `apis/submit/submit.ts` returns it, and accepts a posted submission id.
- **Page templates** (`form-page-form.ftlh`, `form-page-review.ftlh`): the submitting form opts out of Turbo when the integration has `post`, and every form page and the review page carry the submission id in a hidden input.
- **Submission event** (`form.submit`): gains `submissionId`, and is emitted once per submission id. Additive for existing listeners.
- **Shared state**: a cluster-wide grid map of submission outcomes (`lib/forms/`), and a small browser module that ignores repeated submits.
- **Built-in email integration**: its `post` returns no `redirect`, so it is unchanged, apart from the Turbo opt-out on its submitting page.
- **README**: "Registering a form type" documents `redirect` in `post`'s response and the submission id; the headless section documents `redirect` and `_submissionId`.
