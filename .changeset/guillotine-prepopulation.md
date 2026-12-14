---
"xp-forms": minor
---

A form in Guillotine has `prepopulatedValues`: what its integration's `values()` returns, for the form's fields only,
in the shapes the page's `validationSchema` describes (a string, or an array of strings for checkboxes), so a headless
frontend can start the form as the form-view part does. `values()` runs as the user of the Guillotine request, with the
form and its site as the current content and site. The field is `{}` when there is nothing to fill in, and when
`values()` throws, which is logged. It depends on the visitor, so it must not be cached or shared between visitors.

A form type's `values()` that throws no longer fails the form-view part: the error is logged, and the form is shown
without prepopulated values.
