---
"xp-forms": minor
---

A form integration can handle its forms' submissions in a `post(req)` function, shaped like an XP controller's `post`,
to send the answers to an API and refuse them with a message the user sees. It is called after validation and spam
prevention, and before the submission event, in the `form-view` part, the form picker and the `submit` API. `req.params`
holds the form's raw values, and `req.form` the submitted form, as in the event. Returning a status from 400 to 599
shows the user the form again with `body.message` and `body.errors`, with the answers kept and no event sent; the
`submit` API answers `{ "status": "failed", "message", "errors" }` with that status. The types are in
`@item-enonic-types/lib-forms` (`FormSubmitRequest`, `FormSubmitResponse`).

Every function of an integration (`extensions`, `values` and `post`) now runs with the form as the current content, so
`getContent()`, `getSite()` and `getSiteConfig()` give the form, its site and the integration's config there, also in a
form picker on another site and in the `submit` API. The submission event's `siteId` is now the form's own site, also
when it is shown in a form picker on another site.
