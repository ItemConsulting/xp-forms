# xp-forms

## 1.0.0-beta.4

### Minor Changes

- 0bc9ad2: A form in Guillotine has `prepopulatedValues`: what its integration's `values()` returns, for the form's fields only,
  in the shapes the page's `validationSchema` describes (a string, or an array of strings for checkboxes), so a headless
  frontend can start the form as the form-view part does. `values()` runs as the user of the Guillotine request, with the
  form and its site as the current content and site. The field is `{}` when there is nothing to fill in, and when
  `values()` throws, which is logged. It depends on the visitor, so it must not be cached or shared between visitors.
  
  A form type's `values()` that throws no longer fails the form-view part: the error is logged, and the form is shown
  without prepopulated values.
- 8f5d6af: An integration's `post` can return a `redirect`, an absolute `http`/`https` URL or a path starting with `/`, to send the
  user somewhere other than the success page, such as a payment page or the form's own preview of saved answers. Any other
  value fails the submission. The `submit` API passes it on in its `submitted` answer. On a site that uses Turbo, the page
  that sends a form whose integration has `post` makes a full page load.
  
  Each filled-in form gets a submission id, `req.form.submissionId` and `submissionId` in the submission event, carried in
  a hidden `_submissionId` input (and taken from `_submissionId` by the `submit` API). `post` is called once per id: a
  repeat (a double click, the back button, another node) gets the first outcome without calling `post` or sending the
  event again, and a retry after a failure calls `post` again with the same id. A field named `_submissionId` is reported
  when the form is saved. Repeated presses of a submit button are ignored in the browser, and Back after a submission shows
  an empty form. The general failure message and the Turnstile message now say that the answers are kept.
- ce91520: An integration can have a `review` function that decides what the review page and the read-only preview (`?page=0`)
  list: it gets the answers as rows (section, name, label, raw values and shown texts), the form's values, locale and id,
  and returns the rows to list instead, so it can combine rows (a date asked as day, month and year), drop, relabel and
  reorder them, and move them between sections. It is display only: what is posted, validated, saved and sent in the event
  is unchanged. Returning nothing lists the answers as before, and a `review` that throws or returns something that is not
  a list of rows is logged and ignored. The package exports the `ReviewInput` and `ReviewRow` types.
  
  The template data of the review page has changed: `sections[].fields[]` is now `{ id, label, texts }`, and the hidden
  inputs are written from a new `postedFields` list. A template that overrides `form-page-review.ftlh` must be updated.
- 82bdb7e: A form integration can handle its forms' submissions in a `post(req)` function, shaped like an XP controller's `post`,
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
- 82bdb7e: **Breaking:** forms whose integration is `no.ege.www:email` are no longer sent by email. The forms application used to
  send them with its own email form type, from its listener for the submission event, which has been removed. The
  application behind `no.ege.www:email` must give its integration a `post` function that sends the email (it can copy the
  one of the email form type in _forms/forms.ts_), and be deployed before, or together with, this version.
  
  The built-in email form type now sends its email in `post`, in the request that submits the form, instead of from a
  listener. When the mail service refuses the email, the user is told that the form could not be sent, and can try again
  with the answers kept.
- 82bdb7e: **Breaking:** the type of one form type in `@item-enonic-types/lib-forms` is renamed from `FormExtensions` to
  `FormExtension`, since it describes a single integration. `Extensions` now returns `FormExtension | FormExtension[]`.
  Replace `satisfies FormExtensions` with `satisfies FormExtension` in your form types.
- ce91520: A new `review` API, mounted on the site beside `submit`, lists a form's answers as its review page would, for a frontend
  that renders the form itself. The frontend posts the values of every page to it as form parameters, and gets the
  sections and rows of the review page as JSON, with the form type's `review` applied. It sends nothing, and has no
  interface texts. Guillotine gives its URL as `reviewUrl` on the form, beside `submitUrl`.

### Patch Changes

- d0efcd2: Fix anonymous visitors sharing saved answers. XP gives an anonymous visitor no session, so the answers of every
  anonymous visitor to a form were saved under the same key, and one visitor could see and send the answers another had
  given on earlier pages. The forms application now gives a visitor a session when it saves their answers, and a visitor
  without one has no saved answers. Answers saved before the upgrade are not found afterwards; they expire within an hour.

## 1.0.0-beta.3

### Minor Changes

- e2451b3: Add a setting to the `form-picker-view` part for the heading level of the form picker's title (h1 or h2, default h2)
- 4656d04: Publish the types for writing a form integration as the npm package `@item-enonic-types/lib-forms`, released with the
  app and with the same version.
  
  An application that provides a form integration should import the types from it, instead of writing its own:
  `Extensions` for the `extensions` function in _forms/forms.ts_, `FormExtensions` for each integration it returns (with
  `satisfies FormExtensions`, so a misspelled member does not compile), `ReferenceSchema` for its `jsonSchema`, and
  `FormEvent` for the data of the `custom.form.submit` event.
  
  ```bash
  npm install --save-dev @item-enonic-types/lib-forms
  ```
  
  The request passed to `extensions(req)` now has `locales`, as `Request` in `@enonic-types/core` declares it: the
  languages the request accepts, or only the form's language when the form or its site has one.
- d121a7b: Require a label for each form picker, the question shown above its options, and drop the "Choose form" default. A form picker saved without a label shows its radio buttons without a legend until an editor gives it one. **Breaking:** a form picker's `data.label` in Guillotine is now a nullable `String` with the label as the editor wrote it (`null` for a form picker saved without one), instead of a `String!` with "Choose form" filled in

### Patch Changes

- 7527bda: Leave out form picker options whose form or form picker is not published, or has been deleted: on the site, and in the form picker's `forms` in Guillotine. The value of each remaining option stays the same, so links to it keep working

## 1.0.0-beta.2

### Minor Changes

- 7b5c4df: Send email form submissions with the submitter as reply-to, and require the sender and receiver addresses in the site config
- 2695f02: Give the form picker in Guillotine what a headless frontend needs to follow the visitor's choices itself: every form picker and form that can be reached through its options (`reachableFormPickers` and `reachableForms`), the unique value each option is sent as (`name`), its label with "Choose form" filled in when the editor gave none, and the text of the button that applies a choice (`submitButtonText`). The texts are in the form picker's language
- 2b81feb: Add the `form-picker-view` part and the `form-picker` content type, which let the user choose which form to fill out. A form picker can lead to other form pickers, which are shown below it until the user has chosen a form. The part shows the `form-picker` chosen in its config, or the `form-picker` content it is placed on
- 7b5c4df: Add a part setting for the heading level of page titles (h1 or h2, default h2)
- 7b5c4df: Make spam prevention mandatory, with honeypot as the default
- 7b5c4df: Make radio buttons always required, since a choice cannot be undone
- 7b5c4df: Add an empty first choice to select fields, so no answer is given by default

### Patch Changes

- 7b5c4df: Make error summary links lead to the field: the first option of checkboxes and radio buttons, and the right form page from the review page
- 7b5c4df: Escape answers on the review page and the read-only preview
- 7b5c4df: Process links and macros in the help text of every field type
- 7b5c4df: Show the first page instead of failing when the `page` parameter is not a number
- 7b5c4df: Give patterns in the JSON Schema as the bare regular expression, with flags in `regexp`
- 7b5c4df: Do not warn about a missing optional field when the form has the field as required
- 7b5c4df: Accept several flags in a pattern, ignore a pattern that is not a valid regular expression instead of failing, and check the shape of the pattern in Content Studio
- 7b5c4df: Do not list hidden fields on the review page
- 46556a9: Send the form when the last page (or the review page) is submitted, after spam prevention and validation of every page, instead of when the success page is opened
- 2b81feb: Show the error message when the Cloudflare Turnstile check fails, instead of Turbo's "Form responses must redirect to another location", and load the Turnstile script as a module, so it doesn't fail when Turbo runs it again
- 2b81feb: Only show the Cloudflare Turnstile widget when the visitor has to interact with it, and stop the hidden widget and the empty status message from taking up space in the form
- c838844: Render the Cloudflare Turnstile widget again after Turbo navigation, after form submissions with errors, and when going back to a page from the Turbo cache
- 7b5c4df: Let the user uncheck every option of a checkboxes field that was answered earlier

## 1.0.0-beta.1

### Minor Changes

- f553b0f: Let editors set `autocomplete` on select fields, so the browser can fill in values such as the country

### Patch Changes

- fa0a359: Expose required fields to assistive technology with `aria-required`, and link help text and errors to selects and fieldsets with `aria-describedby`

## 1.0.0-beta.0

### Major Changes

- afda2d1: Migrate to Enonic XP 8.

### Minor Changes

- 374a7f5: Add support for headless frontends: a `formView` field on forms in Guillotine, with the JSON Schema of each page to validate against, and a `submit` API that validates and sends the form
- 347646a: Add support for Cloudflare Turnstile
- 347646a: Add separate section under site config for built-in-forms
- 4d0eda8: Validate forms against the JSON Schema made from their fields. A value must now be one of the field's options, a rule other than "required" is not checked on an optional field left empty, and a pattern can be written without slashes around it. Editors are warned about a pattern that is not a regular expression, flags after a pattern, and fields that share a name.
- 14b691d: Use CSS class names from Designsystemet instead of own classes

### Patch Changes

- fbb954e: Hold form submit until Cloudflare Turnstile has verified the user, and only verify the token on POST requests

## 0.4.1

### Patch Changes

- 6e81419: Add no-cache headers to formview

## 0.4.0

### Minor Changes

- a4fc820: Add from email to siteconfig
- 38ecf89: Add siteconfig to hide emailform from selection, make hidden_fields work

## 0.3.1

### Patch Changes

- 2cb866b: Add userkey to onsubmit event

## 0.3.0

### Minor Changes

- eb66145: Add honeypot option to forms
- 3ce070a: Select which page type should be shown as the first page

### Patch Changes

- 18878ff: Prevent view from crashing when values are missing. This enables rendering in preview mode, without crashing.

## 0.2.0

### Minor Changes

- 24969ae: Add default styles to application
- c9fbb54: Add error summary box
- f5d1139: Expose api to prepopulate forms with data
- 1a153b9: Add content type Form
- e350cc2: Add programatic validation against a json-schema
- c9fbb54: Add review page
- 1a153b9: Add part form-view
