---
"xp-forms": minor
"@item-enonic-types/lib-forms": minor
---

An integration's `post` can return a `redirect`, an absolute `http`/`https` URL or a path starting with `/`, to send the
user somewhere other than the success page, such as a payment page or the form's own preview of saved answers. Any other
value fails the submission. The `submit` API passes it on in its `submitted` answer. On a site that uses Turbo, the page
that sends a form whose integration has `post` makes a full page load.

Each filled-in form gets a submission id, `req.form.submissionId` and `submissionId` in the submission event, carried in
a hidden `_submissionId` input (and taken from `_submissionId` by the `submit` API). `post` is called once per id: a
repeat (a double click, the back button, another node) gets the first outcome without calling `post` or sending the
event again, and a retry after a failure calls `post` again with the same id. A field named `_submissionId` is reported
when the form is saved. Repeated presses of a submit button are ignored in the browser, and Back after a submission shows
an empty form. The general failure message and the Turnstile message now say that the answers are kept.
