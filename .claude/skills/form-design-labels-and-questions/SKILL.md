---
name: form-design-labels-and-questions
description: Form design rules for labels, hint text, placeholders, and required/optional fields, following Adam Silver's principles. Use this skill whenever you add or change a form field's label, legend, help/hint text or placeholder, decide how to mark a field as required or optional, add an optional field, or review field markup or a form's wording in this project — also when the request only says "add a field", "tweak the label" or "make this optional". Use it before proposing an asterisk, a placeholder as a hint, a floating label, or a label hidden to save space.
---

# Labels and questions

This project follows Adam Silver's form design principles. This skill covers what the visitor reads before answering: the label, the hint, and whether the question should be asked at all. The sibling skills cover layout and buttons, validation and errors, flow, and input types.

Apply the rules when writing markup, editor-facing settings, default texts and specs. When an existing behaviour seems to break a rule, say so and ask, rather than "fixing" it unprompted: some deviations are deliberate.

## Rules

### Every input has a visible label

Give every control a visible `<label>` associated with it (`for`/`id`), and every group of radio buttons or checkboxes a `<fieldset>` with a `<legend>`. Do not remove or hide a label to save space or to look minimal.

Why: sighted users read it, screen reader users hear it, and clicking it focuses the control, which gives people with motor impairments a larger target. A first `<option>` or a placeholder standing in for a label is lost as soon as the user answers.

### Put the label above the input, and keep it static

Use a static label above the control. Do not use floating labels (labels that start inside the input and move up).

Why: text inside the box is small and low-contrast, looks like a filled-in answer so fields get skipped, gets cut off when long, animates in a way that disorients some users, cannot be applied consistently to selects, radios and checkboxes, and leaves no room for hint text.

### Do not use placeholders for labels or hints

Put hint text between the label and the input, as real text. Do not put instructions, formats or examples in `placeholder`.

Why: a placeholder vanishes when typing starts, so the user must remember it and cannot check their answer against it; its contrast is too low; some screen readers skip it; browsers do not translate it; long ones are cropped; and users mistake it for a prefilled answer.

In this project, editors can set a placeholder on text fields. That setting exists; do not extend its use, do not default it, and do not suggest it as the way to give guidance. Suggest help text instead.

### Use hint text sparingly, and for a reason

Use hint text to explain why something non-obvious is asked, or to state rules the user must follow (for example a password policy). Do not rely on hint text to carry something essential: not everyone reads it.

Associate the hint with the control using `aria-describedby`, so it is announced.

### Mark optional fields, not required ones

Do not mark required fields with an asterisk, a "required" note, or a legend explaining a symbol. Mark the optional ones, with the word "optional" as part of the label.

Why: many users miss asterisks or do not know what they mean, most assume every field is required anyway, and highlighting most fields highlights nothing. Marking only the exceptions keeps noise low.

`aria-required="true"` on required controls is still correct: it informs assistive technology without adding visual noise. Do not add the HTML `required` attribute (see the validation skill).

The "optional" marker is for controls where the visitor cannot tell whether an answer is expected: text inputs, textareas and selects. It does not belong on the other two:

- **Checkboxes:** choosing none is the expected default ("Select all that apply"), so do not mark them optional. When an answer is needed (a single consent checkbox, or "choose at least one"), say so in the question or hint.
- **Radio buttons:** never optional. A visitor who has chosen an option cannot undo it, so an optional radio group is a trap. If not answering is valid, add an option for it, such as "None" or "Prefer not to say".

### Prefer no optional fields

Before adding an optional field, ask whether the information is needed at all. If it only helps some users, ask a gateway question first and reveal the follow-up only when the answer calls for it. Example: instead of an optional mobile number with a hint about delivery updates, ask "Do you want delivery updates by text?" and show the number field on "Yes".

Why: users skip hints, so an optional field with an explanatory hint is often left empty by people who would have wanted what it offers.

### Ask well

- Ask only for information that is needed.
- Ask one thing per question. Avoid double-barrelled questions; they are hard to answer.
- Use sentence case for labels, hints and errors ("Email address", not "Email Address"). It reads more easily.
- Treat an error message as a last resort: a clear label and hint that prevent the mistake are better than a good error after it.

## In this project

- `openspec/specs/form-design-principles/spec.md` states the rules the app guarantees for every form, whatever an editor configures. The spec is authoritative for what the app does; this skill gives the reasons and the advice that depends on judgement.
- Field markup lives in the input partials; the behaviour is specified in `openspec/specs/field-rendering/spec.md` (labels, groups, help text, the "Optional" tag) and `openspec/specs/form-content-type/spec.md` (what editors can configure).
- Radio buttons are always required in this app, and checkboxes never get the "Optional" tag; see `openspec/specs/field-validation/spec.md` and `field-rendering`.
- Editors write the labels and help texts. These rules therefore also apply to the settings we offer them and to the help texts on those settings: steer editors towards good questions.

## Sources

- https://adamsilver.io/blog/form-design-from-zero-to-hero-all-in-one-blog-post/
- https://adamsilver.io/blog/always-use-a-label/
- https://adamsilver.io/blog/the-problem-with-placeholders-and-what-to-do-instead/
- https://adamsilver.io/blog/the-problem-with-float-labels-and-what-to-do-instead/
- https://adamsilver.io/blog/how-to-highlight-required-and-optional-form-fields/
- https://adamsilver.io/blog/how-to-avoid-optional-form-fields-with-a-conditional-reveal/
