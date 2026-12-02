---
name: form-design-input-types
description: Form design rules for choosing and configuring input types, following Adam Silver's principles — radio buttons versus checkboxes versus select, why select and datalist are last resorts, one input versus several, date fields, autofill with the autocomplete attribute, and the attributes that stop browsers altering input. Use this skill whenever you add a new field type, change how a field type renders, split or combine inputs, add input masks or auto-advancing focus, work with autocomplete, inputmode, autocapitalize or spellcheck, or build a typeahead or autocomplete control in this project — even when the request is only "add a date field", "add a dropdown" or "format the number while typing".
---

# Input types

This project follows Adam Silver's form design principles. This skill covers which control to use for a question and how to configure it. The sibling skills cover labels and questions, layout and buttons, validation and errors, and flow.

When an existing behaviour seems to break a rule, say so and ask, rather than changing it unprompted.

## Choosing a control

### Radio buttons and checkboxes are not interchangeable

Use radio buttons when exactly one option can be chosen, and checkboxes when any number can. Do not use one where the other is meant.

A radio group always needs an answer: once an option is chosen it cannot be unchosen. Do not make a radio group optional and do not preselect an option to get around it. When "no answer" is valid, make it an option ("None", "Prefer not to say").

### Select boxes are a last resort

Prefer radio buttons when there are few options: every option is visible and one click answers the question. Use a `<select>` only when the list is too long for radio buttons.

Why: a select hides its options, takes several interactions to use, and is hard to operate for many people.

If a select is used, give it a real label (never the first option as a label), and an empty first choice so that no answer is given by default.

### Do not use `<datalist>`

Do not use `<datalist>` for suggestions; it is buggy and inconsistently supported. When a long list needs typeahead, enhance a native `<select>` into an accessible autocomplete control instead, so the form still works without script. The requirements are listed at the end of this skill.

### One input by default

Use a single input for a single answer. Splitting an answer into several boxes is a last resort.

- Do not split a value (a card number, a reference, a sort code) into boxes to force a format. Accept spaces and dashes and ignore them.
- Do not split a value to help people check it. Play the answer back in readable chunks, under the field or on the check page.
- Do not use input masks that insert characters while typing, and do not move focus automatically to the next box.

Why: split inputs break pasting (the value is cropped in the first box), need more effort to move between and correct, are verbose for screen reader users, and cannot be labelled meaningfully ("Digits 1 and 2"). Masks confuse people when their input changes by itself, and auto-advance moves too early.

Use several inputs when one input would make the question hard to answer or impossible to validate. The main case is a date: use separate day, month and year inputs, because "10/9/12" means different days in different countries.

### Date pickers only when the calendar matters

Use a calendar date picker only when the visitor needs to find a date relative to another, or needs to see which weekday or week it falls in (booking, scheduling). For a known date such as a date of birth, use the three inputs.

### File uploads

Accept large files and as many file types as is practical, and do not rely on the `multiple` attribute alone for selecting several files.

## Configuring a control

### Help the browser fill it in

Set the `autocomplete` attribute to the matching token on fields for personal data (name, email, phone, address, payment card), and give each field a meaningful `name`. Autofill saves effort and avoids typos.

For a card's expiry date, the tokens are `cc-exp-month` and `cc-exp-year` for separate inputs or `cc-exp` for a single one.

### Stop the browser changing the input

On fields that hold data rather than prose, such as an email address or a username, set `autocapitalize="none"`, `autocorrect="off"` and `spellcheck="false"`.

### Give the right keyboard

Use `inputmode` to bring up a suitable on-screen keyboard (`numeric`, `decimal`, `tel`, `email`, `url`).

## Building an accessible autocomplete

Only when a long list needs typeahead. It is one of the hardest controls to get right, so do not build one casually.

- Start from a native `<select>` and enhance it with script, keeping the select in the form so its value is submitted. Hide it visually with `aria-hidden="true"` and `tabindex="-1"`; do not use `display: none`.
- Move the select's `id` to the text input so the label points at the visible control. Do not give the text input a `name`.
- Text input: `role="combobox"`, `aria-autocomplete="list"`, `aria-expanded` kept in sync, `aria-owns` pointing at the list, `autocomplete="off"`, `autocapitalize="none"`.
- List: `role="listbox"`, with options as `role="option"`, `tabindex="-1"` and `aria-selected`. Move focus to the highlighted option so it is announced.
- Announce the number of results in a visually hidden live region (`role="status"`, `aria-live="polite"`).
- Show suggestions only after something is typed. Match case-insensitively on any part of the text, and allow alternative names (for example "Deutschland" for Germany).
- Keyboard: Down and Up move through the options (Up from the first returns to the input), Enter or Space selects, Escape closes and returns to the input, Tab closes and moves on, any other key returns to the input so typing continues.
- Close the list on Tab and on a click outside, not on blur.

## In this project

- `openspec/specs/form-design-principles/spec.md` states the rules the app guarantees for every form, whatever an editor configures. The spec is authoritative for what the app does; this skill gives the reasons and the advice that depends on judgement.
- The field types editors can choose are input, textarea, radio buttons, select, checkboxes and hidden; see `openspec/specs/form-content-type/spec.md`. Select exists as a field type, so the guidance for editors is to prefer radio buttons for short lists.
- Radio buttons are always required; editors cannot turn the rule off. See `openspec/specs/field-validation/spec.md`.
- Editors can set `inputmode` and `autocomplete` on text fields; see the same spec for the offered values. `autocapitalize`, `autocorrect` and `spellcheck` are not set today.
- Every select has an empty first choice; see `openspec/specs/field-rendering/spec.md`.
- A date field is planned, as three text inputs (day, month and year), and file upload is planned for later. Neither exists yet and neither has a spec; apply the rules above when they are built.
- A combobox (the autocomplete control described above) is planned. Its options come from a callback on the form integration that is queried as the visitor types. It does not exist yet and has no spec. Because there is no complete list, it cannot start from a native `<select>` as the rules above assume: the rest of the rules (roles, keyboard, live region) still apply, and the field needs another way to work without script.
- Recommended fallback for the combobox: a plain text input is the base, and the server does the lookup when the page is posted, using the same callback. One match is accepted; several matches are shown as radio buttons for the visitor to choose from; no match is an error on the field. Script only adds the suggestions while typing. This keeps the "works without JavaScript" requirement in `form-design-principles`. Whatever the browser sends, the server checks the submitted value against the callback.

## Sources

- https://adamsilver.io/blog/form-design-from-zero-to-hero-all-in-one-blog-post/
- https://adamsilver.io/blog/form-design-multiple-inputs-versus-one-input
- https://adamsilver.io/blog/building-an-accessible-autocomplete-control/
- https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Attributes/autocomplete (the `autocomplete` attribute and its tokens)
- https://www.youtube.com/watch?v=CUkMCQR4TpY (linked for "select boxes are a last resort"; the video was not reviewed when this skill was written)
