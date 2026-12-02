# Proposal

## Why

After a form is submitted the user always lands on the form's success page. That is the wrong destination for two kinds of integration: a settings form, where the user should return to the read-only view of what they just saved, and a form that starts an external flow such as a payment, where the user must continue on another domain.

## What Changes

- An integration definition gets an optional `redirect` function. It receives the submission and returns the URL the user is sent to after submitting, in place of the success page.
- The returned URL can point back into the form (for example `?page=0`, the read-only preview) or to any other site, including a different domain.
- When the integration has no `redirect` function, or the function returns nothing, the user is sent to the success page as today. No existing integration changes behaviour.
- If the `redirect` function fails or returns something that is not a usable URL, the form is not submitted: no event is emitted and the user's answers are kept so they can try again.
- The success page stays reachable by its page number, so an external flow can send the user back to it.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `form-integrations`: the integration definition gains the optional `redirect` function, with a new requirement for how it is called and what it may return.
- `form-view`: submitting the form redirects to the integration's URL when there is one; the settings-page scenario of the read-only preview no longer always ends on the success page.

## Impact

- **Integration API** (`FormExtensions` in `lib/forms/extensions.ts`): new optional member, backwards compatible.
- **Extension loader** (`ExtensionsBean.java`): a new call that invokes the integration's `redirect` function with the submission data.
- **`form-view` part** (`form-view.ts`): the submit branch resolves the destination before emitting the event.
- **Page templates** (`page-form.ftlh`, `page-review.ftlh`): the submitting form must work on sites that use Turbo when the destination is on another domain.
- **Built-in email integration**: unchanged; it defines no redirect.
- **README**: the "Registering a form type" section documents the new function.
