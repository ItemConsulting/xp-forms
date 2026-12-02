---
name: form-design-flow
description: Form design rules for multi-page form flow — one thing per page, the check-your-answers (review) page, and the confirmation page — following Adam Silver's principles and the GOV.UK Design System. Use this skill whenever you change how a form is split into pages, how the visitor moves between pages, the review page, the read-only preview, the success page or what happens after submission, and whenever you review or propose changes to these in this project — even when the request is only "add a step", "let users change an answer" or "what should happen after submit".
---

# Flow

This project follows Adam Silver's form design principles. This skill covers the journey through a form: how it is divided into pages, how answers are checked, and how it ends. The sibling skills cover labels and questions, layout and buttons, validation and errors, and input types.

When an existing behaviour seems to break a rule, say so and ask, rather than changing it unprompted.

## One thing per page

Split a form into small pages, each about one thing. "One thing" is one question or one topic, not one field: an address is one thing and has several fields.

Why: a short page is easier to understand and its errors are easier to find and fix; pages load fast and need little scrolling; progress can be saved after each page; branching is decided by the server when a page is posted, with no script needed to show and hide fields; a single answer can be changed later on its own page; and it works well on phones and with screen readers.

How to apply it:

- Start with one thing per page. Combine questions on a page only when research or a clear reason says they belong together.
- Do not put several steps on one page behind accordions or panels that load in place.
- When a later question depends on an earlier answer, put it on a later page and let the server choose the next page.

It is a starting point, not a law: some related questions are easier to answer together on one longer page.

## Let people check their answers

Show a page with all answers just before the form is sent.

Why: it gives confidence that everything was captured and a second chance to spot mistakes, which lowers the error rate.

What the page should have:

- A title that says what to do, such as "Check your answers before sending".
- A statement that nothing is sent until the visitor confirms.
- The answers grouped into sections, showing only sections that apply to this visitor.
- Short labels: rephrase a long question as a brief statement, and show an address as one answer, not line by line.
- "Not provided" for optional questions that were skipped.
- A "Change" link for each answer or section, with visually hidden text saying what it changes ("Change name").
- A submit button that names the action, such as "Accept and send".

When the visitor follows a "Change" link, show the page as they left it with their answer filled in, and return them to the check page when they continue, without repeating the rest of the form. If the change raises new questions, ask those first.

## End clearly

After submission, show a confirmation that says the form was received and what happens next, and send an email where the form's purpose calls for it. It is a good place for a human, on-brand tone.

## In this project

- `openspec/specs/form-design-principles/spec.md` states the rules the app guarantees for every form, whatever an editor configures. The spec is authoritative for what the app does; this skill gives the reasons and the advice that depends on judgement.
- A form is a sequence of pages defined by the editor, an optional review page, and a success page; see `openspec/specs/form-view/spec.md`. Editors decide what goes on each page, so "one thing per page" is guidance for them and for the defaults and help texts we give them.
- The review page shows every answer grouped by page, with "Not provided" for empty answers. It does not yet have a "Change" link per answer: the only way back is the back link, one page at a time. This is a known gap against the pattern above.
- The read-only preview (`page=0`) shows the current values with "Edit" links, for settings-style forms.
- An integration decides what happens to a submission; the built-in email type sends an email to the site's receiver, not to the visitor. See `openspec/specs/form-integrations/spec.md` and `openspec/specs/email-form-type/spec.md`.

## Sources

- https://adamsilver.io/blog/form-design-from-zero-to-hero-all-in-one-blog-post/
- https://www.smashingmagazine.com/2017/05/better-form-design-one-thing-per-page/
- https://design-system.service.gov.uk/patterns/check-answers/
