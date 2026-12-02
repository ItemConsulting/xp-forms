---
name: form-design-validation-and-errors
description: Form design rules for validation and error messages, following Adam Silver's principles — validate on submit, no live validation, no browser validation attributes, no disabled submit buttons, no maxlength. Use this skill whenever you add or change a validation rule, an error message or its placement, the error summary, the submit button's enabled state, or attributes such as required, pattern, minlength or maxlength, and whenever you review or judge validation behaviour in this project. Use it before calling the lack of client-side validation, or a round trip to the server, a defect: it is the intended design.
---

# Validation and errors

This project follows Adam Silver's form design principles. The short version: let people answer in peace, check everything when they submit, then tell them clearly what to fix. The sibling skills cover labels and questions, layout and buttons, flow, and input types.

Several of these rules run against common habits, so read the reasons. Do not report the absence of live validation, browser validation or a disabled button as a problem, and do not propose adding them.

## When to validate

### Validate on submit, and only then

Validate when the visitor submits the page. Do not validate while they type or when they leave a field.

Why:

- It interrupts before the answer is finished. A field with a minimum length is "wrong" from the first keystroke.
- An error appearing on the previous field pulls attention back while the visitor is answering the next one.
- Errors that appear and disappear make the page jump.
- Groups such as checkboxes, or a date in three parts, can only be judged as a whole, so there is no right moment mid-group.
- A "valid" tick misleads: some things only the server can check.
- Screen reader users get an announcement for every field they pass through.
- Many people look at the keyboard while typing and do not see errors appear.

### Do not use the browser's built-in validation

Do not add `required`, `pattern`, `minlength` or `type`-based validation to make the browser block the submission. Validate in our own code and show our own messages. Use `aria-required="true"` to tell assistive technology that a field is required.

Why: the browser's messages are generic, are shown one at a time, are often not exposed properly to assistive technology, do not scale with page zoom, and appear in a position we do not control. They also bypass our error summary, so the visitor gets two different kinds of error.

### Do not disable the submit button

Keep the submit button enabled at all times. Do not disable it until the form is valid.

Why: a disabled button gives no feedback about what is wrong, makes the page seem broken, has low contrast, cannot be reached by keyboard, is clicked anyway by some users, and its change to enabled goes unnoticed. An enabled button followed by clear errors tells the visitor what to do.

### Do not use `maxlength`

Do not use the `maxlength` attribute to stop input at a limit. Let the visitor type or paste, and show an error on submit when it is too long. If people keep hitting the limit, raise it. If it cannot be raised and is easy to exceed, show a character count.

Why: input that silently stops makes the field seem broken, pasted and autofilled values are cut off without warning (a sort code `11-22-33` in a field limited to 6 characters becomes `11-22-`), and nothing announces the limit to a screen reader user. Wrong data is then saved without anyone noticing.

## How to show errors

### An error summary at the top, and a message at each field

When a page comes back with errors, show a summary at the top that lists every error as a link to its field, and show each message at its field as well. Move focus to the summary so keyboard and screen reader users learn about the errors immediately.

### Put the message above the input, not below it

Place the error message between the label (and hint) and the control. Do not put it below the control.

Why: text under a field is covered by the browser's autocomplete list and by the on-screen keyboard on phones, exactly when the visitor is trying to fix the field.

Tie the message to the control with `aria-describedby`, and set `aria-invalid="true"`.

### Red, but not only red

Use red for errors, and never rely on colour alone: the message text, its position and the summary must carry the meaning for people who cannot see the colour.

### Write clear errors

Say what is wrong and how to fix it, in plain words and sentence case, specific to the field: "Enter an answer with at least 3 characters", not "Invalid input". Be forgiving before complaining: accept extra spaces and dashes rather than rejecting them.

Remember that an error message is a last resort. A clearer label or hint that prevents the mistake is the better fix.

## In this project

- `openspec/specs/form-design-principles/spec.md` states the rules the app guarantees for every form, whatever an editor configures. The spec is authoritative for what the app does; this skill gives the reasons and the advice that depends on judgement.
- Validation runs on the server when a page is posted; see `openspec/specs/field-validation/spec.md` for what each rule accepts and the default messages.
- Error presentation is specified in `openspec/specs/field-rendering/spec.md`: the error summary (Designsystemet's `ds-error-summary`, which takes focus), messages above the control, `aria-invalid` and `aria-describedby`.
- Editors can set a maximum length rule. It is enforced as a validation error on submit, never as a `maxlength` attribute.
- The default message for the pattern rule shows the raw regular expression, which is not a clear error. Encourage a custom message wherever a pattern is used.

## Sources

- https://adamsilver.io/blog/form-design-from-zero-to-hero-all-in-one-blog-post/
- https://adamsilver.io/blog/the-problem-with-live-validation-and-what-to-do-instead/
- https://adamsilver.io/blog/the-problem-with-disabled-buttons-and-what-to-do-instead/
- https://adamsilver.io/blog/dont-use-the-maxlength-attribute-to-stop-users-from-exceeding-the-limit/
- http://adrianroselli.com/2019/02/avoid-default-field-validation.html
- http://adrianroselli.com/2017/01/avoid-messages-under-fields.html
