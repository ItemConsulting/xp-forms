---
"xp-forms": minor
---

An integration can have a `review` function that decides what the review page and the read-only preview (`?page=0`)
list: it gets the answers as rows (section, name, label, raw values and shown texts), the form's values, locale and id,
and returns the rows to list instead, so it can combine rows (a date asked as day, month and year), drop, relabel and
reorder them, and move them between sections. It is display only: what is posted, validated, saved and sent in the event
is unchanged. Returning nothing lists the answers as before, and a `review` that throws or returns something that is not
a list of rows is logged and ignored. The package exports the `ReviewInput` and `ReviewRow` types.

The template data of the review page has changed: `sections[].fields[]` is now `{ id, label, texts }`, and the hidden
inputs are written from a new `postedFields` list. A template that overrides `form-page-review.ftlh` must be updated.
