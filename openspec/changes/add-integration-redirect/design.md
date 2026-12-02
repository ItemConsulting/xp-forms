# Design

## Context

See proposal.md for motivation. The facts that shape the approach:

- An integration lives in another application. The forms application reaches it only through `ExtensionsBean.java`, which runs that application's `forms/forms.js`, calls `extensions(req)` and reads members of the returned definition. `values()` is the one member function called today, and it is called with no arguments.
- The submit branch of `form-view.ts` calls `sendFormEvent`, then `deleteFromStore`, then `redirectToPage(content, totalPages)`. `redirectToPage` sets the `x-redirect` header, which the `redirect` response processor turns into a 303.
- The event is sent with `lib-event`'s `send`. Listeners handle it in the integration's `main.ts`. This design does not assume that listeners have finished when `send` returns.
- The templates are Turbo-ready (`<turbo-frame>`, `data-turbo-frame` on the forms), but this application does not load Turbo; the hosting site may. A Turbo form submission is a `fetch`, which follows the 303 itself and cannot follow it to another origin.

## Goals / Non-Goals

**Goals:**

- One optional function on the integration definition decides the destination, per submission.
- Existing integrations and forms without an integration behave exactly as before.
- A destination on another domain works on sites with and without Turbo.

**Non-Goals:**

- Letting editors configure a redirect URL on the form content. The destination is decided by integration code only.
- Passing data back from the event handler to the redirect (for example an order id created by the handler).
- Handling the return leg of an external flow (payment callbacks, signature checks). The integration's application owns that.
- Changing the success page or its page number.

## Decisions

### `redirect(submission)` is a member function of the definition

It sits beside `values()` on `FormExtensions` and returns `string | undefined`. The argument is the same object as the `form.submit` event data (`FormEvent`), so an integration reads the same shape in both places.

- *Alternative: a static `redirectUrl` string.* Rejected: a payment URL is per submission, and a URL into the form needs the request context.
- *Alternative: let the event handler return the URL.* Rejected: listeners are not a request/response channel, and several applications may listen.

### The integration builds the URL itself

The function runs with the integration's application as the current application and the form as the current content, the same context `extensions(req)` already gets. A settings integration returns `pageUrl({ params: { page: "0" } })`. The forms application does not offer a shortcut such as a `"preview"` keyword.

- *Alternative: accept symbolic values (`"preview"`, `"success"`).* Rejected for now: one mechanism covers both use cases; a keyword can be added later without breaking anything.

### The destination is resolved before the event is emitted

Order in the submit branch: validate, spam check, resolve destination, emit event, delete saved answers, redirect. If resolving fails, the request fails with an error and nothing has been emitted or deleted.

- *Why:* a payment integration creates its payment session in `redirect`. If that fails, emitting the submission anyway would record an order the user cannot pay for, and showing the success page would be wrong. Keeping the answers lets the user retry.
- *Alternative: emit first, fall back to the success page on failure.* Rejected for the reason above.

### What counts as a usable URL

Accepted: an absolute URL whose scheme is `http` or `https`, or a string starting with a single `/`. `undefined`, `null` and `""` mean "use the success page". Everything else is a failure. There is no domain allow-list: the URL comes from installed application code, not from the user or the editor, so this is not an open redirect.

### The bean gets `getRedirectUrl(id, submission)`

It follows `getPrepopulationValues`: find the definition by full id, check that `redirect` is a function, call it with the submission, return the string or `null`. The TypeScript wrapper in `lib/forms/extensions.ts` does the URL check, so the rule is unit-testable without the bean.

The submission is a plain JS object created in the forms application's script context and handed to a function in another application's context. Task 1.1 settles how it crosses (as a `ScriptValue` argument, or serialized with a `MapSerializable` as `PortalRequestMapper` does for the request).

### The submitting form opts out of Turbo when the integration has a redirect

When the form's integration defines `redirect`, the form on the submitting page (last form page or review page) is rendered with `data-turbo="false"`. The browser then makes a normal POST and follows the 303 itself, to any origin. Other pages keep Turbo. Whether the integration defines `redirect` is exposed by the bean alongside the integration list, so rendering the page does not call the function.

- *Alternative: respond with a page that navigates by script or meta refresh.* Rejected: more moving parts and a flash of an intermediate page.
- *Alternative: opt out only for cross-origin URLs.* Not possible: the URL is not known when the page is rendered.

## Risks / Trade-offs

- **A settings form that redirects to `?page=0` may show old values** if the integration's event handler has not finished saving when the preview is rendered and `values()` is called. → Task 1.2 checks whether `send` with `distributed: false` runs local listeners before returning. If it does not, the README must tell integrations that need read-after-write to save inside `redirect` rather than in the event handler; this is recorded as the fallback, and the specs do not depend on which holds.
- **`redirect` has side effects but the submission can still fail to be emitted** (the event send itself throws after a payment session was created). → Rare; the session is simply never paid. Documented in the README.
- **A failing `redirect` gives the user a generic error page.** → Accepted for the first version; the error is logged with the integration id. A friendlier message can follow.
- **`redirect` is called on the request thread**, so a slow external call delays the response. → Documented; same trade-off `values()` already has.
- **Submitting twice** (double click, back button) calls `redirect` twice. → Same as today's double event; no change in this design.

## Migration Plan

Additive. Integrations without `redirect` are unaffected, so the forms application can be deployed first and integrations adopt the function when they need it. Rolling back the forms application makes `redirect` ignored and users land on the success page again.
