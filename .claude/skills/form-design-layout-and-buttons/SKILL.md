---
name: form-design-layout-and-buttons
description: Form design rules for form layout, input sizing, button placement and button text, following Adam Silver's principles. Use this skill whenever you change how a form page is laid out, add or move a button or link on a form (submit, back, cancel, edit, "add another"), write or change button text or its default, touch the form's CSS, or review any of these in this project — even when the request is only "add a back button", "put these fields side by side" or "rename the button".
---

# Layout and buttons

This project follows Adam Silver's form design principles. This skill covers how a form page is arranged and what its buttons say and where they sit. The sibling skills cover labels and questions, validation and errors, flow, and input types.

When an existing behaviour seems to break a rule, say so and ask, rather than changing it unprompted.

## Layout

### One column

Lay the form out in a single column, so the visitor moves in one direction, top to bottom. Do not place unrelated fields side by side.

Why: in usability testing, multi-column forms are misread. Attention is split, required fields get skipped, and people cannot tell whether to go across or down. A single column is also easier to review before submitting.

Exception: two or three inputs may share a line when they are parts of one thing (day, month and year; card expiry and security code) and the rest of the form stays in one column.

### Inputs look like inputs, sized to their content

- Make inputs look like inputs and buttons look like buttons. This project gets that from Designsystemet; do not restyle the components.
- Make inputs at least 44px tall, so they are easy to hit.
- Do not make every input the same width. The width hints at the length of the expected answer: a postal code field is short, an address line is long.

### No links in the body of the form

Do not put links between the fields. They break the tab sequence and invite the visitor to leave mid-form. Put a tangential link (for example "Forgot password") above the form.

## Buttons

### Where they go

- **Primary button:** left-aligned with the left edge of the inputs, below the last field. Do not right-align it. A strong vertical axis shows the path through the form, and a left-aligned button stays in view for people using screen magnification.
- **Back:** above the form, at the top of the page, as a link. People need it soon after arriving, not after filling in the page, and it matches where the browser's back button is. Do not put it beside the primary button.
- **Cancel:** below the primary button and less prominent. It is destructive and not part of the form's flow, so it should not be easy to hit by mistake.
- **"Add another":** just above the primary button, next to what it adds to, and before the primary button in tab order.
- **"Save and exit":** next to the primary button.
- **A button beside the input:** only for a single-field form such as a search box.

Keep the number of buttons down. Each extra button costs decision time, and with several submit buttons a keyboard user cannot tell what Enter will do.

### What they say

Use a verb that says what will happen.

| Avoid | Use | Why |
|---|---|---|
| Next | Continue, or "Save and continue" when the answers are saved | "Next" is not a verb and cannot be combined with another action |
| Done | The action itself, such as "Return to overview" | "Done" does not say what the click does |
| OK | Close, or "Agree and close" when it records agreement | "OK" is ambiguous |

For the button that submits the form, name the action: "Send application", "Accept and send".

Use sentence case for button text.

## In this project

- `openspec/specs/form-design-principles/spec.md` states the rules the app guarantees for every form, whatever an editor configures. The spec is authoritative for what the app does; this skill gives the reasons and the advice that depends on judgement.
- The page partials hold the layout: `page-form` (back link at the top, fields, submit button) and `page-review`. The app's own stylesheet contains layout only; see `openspec/specs/form-styling/spec.md`.
- Editors write the submit button text for each page. The default for a form page is the Norwegian "Fortsett" ("Continue"), following the table above. It is Norwegian for every form, whatever its language, because the main audience of the app is Norwegian; that is a decision by the project owner (2026-12-02), so do not raise it as a problem.
- The read-only preview has "Edit" links above and below the answers.

## Sources

- https://adamsilver.io/blog/form-design-from-zero-to-hero-all-in-one-blog-post/
- https://baymard.com/blog/avoid-multi-column-forms
- https://adamsilver.io/blog/where-to-put-buttons-on-forms/
- https://adamsilver.io/blog/3-common-examples-of-button-text-that-degrades-ux-and-how-to-rewrite-them-so-theyre-clear/
- https://medium.com/@jsaito/making-a-case-for-letter-case-19d09f653c98 (linked for the sentence case rule; the article could not be retrieved when this skill was written, so only the summary from the first source is used)
