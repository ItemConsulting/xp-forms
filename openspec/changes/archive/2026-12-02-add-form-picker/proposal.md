# Proposal

## Why

A site often has several forms that serve related needs, and the visitor doesn't know which one to fill out. Today an editor can only link to each form separately, so the visitor has to read the options and navigate away before they see a question. A form picker lets the visitor answer a few radio-button questions ("What do you want to apply for?") right on the page, and lands them in the right form without leaving it.

## What Changes

- New content type `form-picker`, where the editor writes an optional title and text, an optional label for the question, and a list of options. Each option has a text and points to either a `form` or another `form-picker`.
- New part `form-picker-view`, which shows a form picker as a group of radio buttons:
  - The part shows the form picker chosen in its config. When none is chosen and the part is placed on a `form-picker` content, it shows that content. Otherwise it shows nothing.
  - Choosing an option that points to a form picker shows that picker's options below, without its title and text. This repeats until the visitor chooses a form.
  - Choosing an option that points to a form shows the first page of that form below, without its title and text. Submitting that page continues on the form's own content, at page 2. The back link there goes to page 1 of the form, not to the picker.
  - Each choice is kept in the URL (`_form`, `_form-1`, `_form-2`, …), so the visitor's path can be bookmarked, shared and restored with the back button. It also works without JavaScript.
  - With JavaScript and Turbo, a choice is applied as soon as it is made, and only what is below that question is replaced.
  - Only options configured at each level can be chosen, and nesting is limited to 10 levels, so two pickers that point to each other can't loop forever.
- Supporting changes made while building the picker, which also apply to the form view:
  - A page rejected by spam prevention is answered with status 400, like a page with validation errors. Turbo only shows a form response with an error status, so before this the visitor saw Turbo's "Form responses must redirect to another location" instead of the Turnstile message.
  - The Turnstile widget is only shown when the visitor has to interact with it. The hidden widget and the empty status message take up no space in the form.
  - The Turnstile browser script is loaded as a module, so it runs once even when Turbo adds the script again.
  - A form page without a title and text renders no empty title area.

## Capabilities

### New Capabilities

- `form-picker-content-type`: the `form-picker` content type: its fields, the options and what they can point to.
- `form-picker-view`: the `form-picker-view` part: which picker it shows, nested pickers, showing the chosen form's first page, the query parameters, and behaviour with and without JavaScript.

### Modified Capabilities

- `turnstile`: the widget is only visible when the visitor must interact with it, and a post it rejects is answered with status 400 so the failure message is shown on sites that use Turbo.
- `form-styling`: new styling hook `forms-picker-view` on the picker's root element.

## Impact

- New files: `site/content-types/form-picker/` (XML and icon), `site/parts/form-picker-view/` (controller, template, types, CSS, stories), and generated types under `.xp-codegen/`.
- `site/parts/form-view/form-view.ts`: the rendering is extracted into an exported `renderFormView()` with an `embedded` mode; the response status is 400 for any error, including spam prevention; `createScriptTag` and `createStyleTag` are exported.
- `site/partials/page-form/`: an `embedded` option (no title or text, submits to `_top`), and the title area is only rendered when there is a title or text.
- `assets/scripts/cloudflare-turnstile.ts` and the new `assets/styles/cloudflare-turnstile.css`.
- New script `assets/scripts/form-submit-on-change.ts` (the `<submit-form-on-change>` element).
- i18n: new `contentType.formPicker.*` and `part.formPickerView.*` phrases in all five languages (en, no, da, fi, sv).
- Requires the consuming site to load Turbo for the instant, in-place updates. Without Turbo, each choice is a normal page load.
- No breaking changes to existing forms or parts.
