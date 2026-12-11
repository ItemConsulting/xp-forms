---
"xp-forms": minor
---

**Breaking:** forms whose integration is `no.ege.www:email` are no longer sent by email. The forms application used to
send them with its own email form type, from its listener for the submission event, which has been removed. The
application behind `no.ege.www:email` must give its integration a `post` function that sends the email (it can copy the
one of the email form type in _forms/forms.ts_), and be deployed before, or together with, this version.

The built-in email form type now sends its email in `post`, in the request that submits the form, instead of from a
listener. When the mail service refuses the email, the user is told that the form could not be sent, and can try again
with the answers kept.
