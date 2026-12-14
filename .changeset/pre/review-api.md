---
"xp-forms": minor
---

A new `review` API, mounted on the site beside `submit`, lists a form's answers as its review page would, for a frontend
that renders the form itself. The frontend posts the values of every page to it as form parameters, and gets the
sections and rows of the review page as JSON, with the form type's `review` applied. It sends nothing, and has no
interface texts. Guillotine gives its URL as `reviewUrl` on the form, beside `submitUrl`.
