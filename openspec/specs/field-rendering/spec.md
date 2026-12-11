# field-rendering Specification

## Purpose

Defines the HTML each form field is rendered as, and what makes the fields usable with a keyboard and assistive technology: labels, grouping, help text, the optional marker, and how errors are tied to their fields. The visual design is specified in `form-styling`.

## Requirements

### Requirement: One control per field type

Each field SHALL be rendered as the native HTML control for its type: input fields as a single-line text input, textarea fields as a textarea, select fields as a select with one option per configured option, checkboxes as one checkbox per option, radio buttons as one radio button per option, and hidden fields as a hidden input. Every control SHALL carry the field's name, so that the browser posts the value under that name.

#### Scenario: Select field

- **WHEN** a select field with three options is rendered
- **THEN** it is a `select` element with an `option` element for each of the three, showing the option's text and posting the option's value

#### Scenario: Checkboxes field

- **WHEN** a checkboxes field with three options is rendered
- **THEN** it is three checkboxes that share the field's name

#### Scenario: Hidden field

- **WHEN** a hidden field is rendered
- **THEN** it is a hidden input with the field's name and value, with no label and nothing visible

### Requirement: Empty choice on select fields

Every select field SHALL have an empty choice as its first option, with a localized text ("Choose an option" in English) and an empty value. The empty choice SHALL be selected when the field has no current value, so that no answer is given unless the visitor chooses one. An optional field can thereby be left unanswered, and a required field fails validation until the visitor chooses an option.

#### Scenario: Select without a value

- **WHEN** a select field is rendered without a current value
- **THEN** its first option is the empty choice and it is selected

#### Scenario: Optional field left unanswered

- **WHEN** the visitor posts the page with the empty choice selected on a select field that is not required
- **THEN** the field has no error and the review page shows it as not provided

#### Scenario: Required field left unanswered

- **WHEN** the visitor posts the page with the empty choice selected on a required select field
- **THEN** the field has the required error

#### Scenario: Select with an initial value

- **WHEN** the editor configured an initial value for a select field
- **THEN** the matching option is selected and the empty choice is still available

### Requirement: Current value

Each control SHALL show the field's current value: a text input and a textarea contain the text, a select has the matching option selected, and the checkboxes and radio buttons whose values match are checked. Values SHALL be written into the page as text, never as markup.

#### Scenario: Returning to a page

- **WHEN** a page is shown again and the visitor earlier selected two of three checkboxes
- **THEN** those two checkboxes are checked

#### Scenario: Value containing markup

- **WHEN** a text field's value is `<b>hi</b>`
- **THEN** the input shows the literal text `<b>hi</b>`

### Requirement: Labels

Every text input, textarea and select SHALL have a visible label that is programmatically associated with the control. Every checkbox and radio button SHALL have its own associated label showing the option's text. Clicking a label SHALL focus or toggle its control.

#### Scenario: Text field label

- **WHEN** an input field labelled "Name" is rendered
- **THEN** a `label` with the text "Name" refers to the input by its id

#### Scenario: Option label

- **WHEN** a radio buttons field is rendered
- **THEN** each radio button has a `label` with the option's text that refers to it by id

### Requirement: Groups of options

A checkboxes field and a radio buttons field SHALL each be rendered as a `fieldset` whose `legend` is the field's label, so that the question is announced together with the options. A radio buttons field SHALL additionally have the role `radiogroup`.

#### Scenario: Checkboxes field

- **WHEN** a checkboxes field labelled "Contact me by" is rendered
- **THEN** the checkboxes are inside a `fieldset` with the legend "Contact me by"

#### Scenario: Radio buttons field

- **WHEN** a radio buttons field is rendered
- **THEN** its `fieldset` has `role="radiogroup"`

### Requirement: Help text

When a field has a help text, it SHALL be shown between the label and the control, and it SHALL be announced with the control by being referenced from `aria-describedby`: on the control for text inputs, textareas and selects, and on the fieldset for checkboxes and radio buttons. The help text is rich text, and links, images and macros in it SHALL be resolved the same way for every field type. A field without help text SHALL render no help text element.

#### Scenario: Input with help text

- **WHEN** an input field has the help text "As written in your passport"
- **THEN** the text is shown under the label and the input's `aria-describedby` refers to it

#### Scenario: Help text with a link to a page on the site

- **WHEN** the editor has linked to another page or a file in the help text of a field of any type
- **THEN** the link is rendered with a working URL

#### Scenario: Help text with several paragraphs

- **WHEN** a field of any type has a help text of two paragraphs
- **THEN** the help text element contains both paragraphs, and no paragraph is nested inside another

#### Scenario: Field without help text

- **WHEN** a field has no help text
- **THEN** no help text element is rendered and `aria-describedby` does not refer to one

### Requirement: Required and optional fields

A required text input, textarea or select SHALL have `aria-required="true"`. A radio buttons field is always required and SHALL have it on its fieldset. A text input, textarea or select that is not required SHALL show a localized "Optional" tag in its label. Checkboxes SHALL NOT get the tag: choosing none is the expected default for them. Required fields SHALL NOT be marked with a visual symbol.

#### Scenario: Required input

- **WHEN** a required input field is rendered
- **THEN** the input has `aria-required="true"` and its label has no tag

#### Scenario: Optional input on an English form

- **WHEN** an input field that is not required is rendered on an English form
- **THEN** its label shows the tag "Optional"

#### Scenario: Radio buttons

- **WHEN** a radio buttons field is rendered
- **THEN** its fieldset has `aria-required="true"` and its legend has no tag

#### Scenario: Checkboxes that are not required

- **WHEN** a checkboxes field that is not required is rendered
- **THEN** its legend has no "Optional" tag

### Requirement: Required checkboxes

A required checkboxes field with exactly one option SHALL have `aria-required="true"` on that checkbox, since it says that this checkbox must be checked. A checkboxes field with several options SHALL NOT have `aria-required` on any checkbox or on its fieldset, whatever its rules: the attribute would say that every checkbox must be checked, and there is no attribute for "at least one". That rule is conveyed by the legend or help text the editor writes, and by the error after submitting.

#### Scenario: Single required checkbox

- **WHEN** a required checkboxes field with the one option "I accept the terms" is rendered
- **THEN** the checkbox has `aria-required="true"`

#### Scenario: Several checkboxes where at least one is needed

- **WHEN** a required checkboxes field with three options is rendered
- **THEN** no checkbox and no fieldset has `aria-required`

#### Scenario: Nothing chosen in a required group

- **WHEN** a required checkboxes field with three options is posted with nothing chosen
- **THEN** the visitor learns of the rule from the error in the summary and at the field

### Requirement: Field errors

When a field has validation errors, each message SHALL be shown at the field, between the label or help text and the control. The control, or for checkboxes and radio buttons each option, SHALL have `aria-invalid="true"`, and the messages SHALL be referenced from the same `aria-describedby` as the help text. A field without errors SHALL have neither.

#### Scenario: Input with one error

- **WHEN** an input field is shown with the error "Enter an answer"
- **THEN** the message is shown above the input, the input has `aria-invalid="true"` and its `aria-describedby` refers to the message

#### Scenario: Input with help text and an error

- **WHEN** an input field has both a help text and an error
- **THEN** its `aria-describedby` refers to the help text first and the error second

#### Scenario: Field with two errors

- **WHEN** a field breaks two rules
- **THEN** both messages are shown at the field

#### Scenario: Field without errors

- **WHEN** a field has no errors
- **THEN** it has no `aria-invalid` attribute and no error element

### Requirement: Error summary

A page shown with errors SHALL have an error summary before its title, and after the back link when the page has one: a localized heading ("There is a problem" in English) and a list with one entry per error message, a link for each error on a visible field of the form. Each link SHALL lead to the failing field: to the control for text inputs, textareas and selects, and to the first option for checkboxes and radio buttons. A page without errors or a message SHALL have no summary.

#### Scenario: Two fields with errors

- **WHEN** a page is shown with errors on the inputs `name` and `email`
- **THEN** the summary lists both messages, and each link leads to its input

#### Scenario: Checkboxes field with an error

- **WHEN** a page is shown with an error on a checkboxes or radio buttons field
- **THEN** the link in the summary moves focus to the field's first option

#### Scenario: No errors

- **WHEN** a page is shown without errors
- **THEN** no error summary is rendered

#### Scenario: Same place on every page

- **WHEN** a form page and the review page are each shown with an error
- **THEN** on both, the back link comes first, then the error summary, then the page title

### Requirement: Error summary links on the review page

On the review page, and on the last form page when it submits the form, a failing field may be on another form page, so each link in the error summary SHALL lead to the form page that has the failing field, and to the field on that page. On the last form page, a link to one of its own fields SHALL stay on the page, so the answers typed there are not lost.

#### Scenario: Error on a field of the first page

- **WHEN** the review page is shown with an error on the field `name` of form page 1
- **THEN** the link in the summary opens form page 1 with the `name` field as its target

#### Scenario: Error on a field of the submitting page itself

- **WHEN** a one-page form opened at its URL without `?page=1`, or a form in the form picker, is shown again with an error on one of its fields
- **THEN** the link in the summary moves to the field on the same page, without loading another page

#### Scenario: Error from the integration on the last form page

- **WHEN** a form without a review page is submitted from page 3, and the integration's `post` returns an error for `email` on page 1
- **THEN** the link in the summary on page 3 opens form page 1 with the `email` field as its target

### Requirement: Focus moves to the error summary

When a page is shown with errors or a message in the error summary, keyboard focus SHALL move to the error summary, so that keyboard and screen reader users are told about them without having to find them. The summary SHALL be announced as a group named by its heading. This SHALL also hold when the page is replaced by Turbo instead of a full page load.

#### Scenario: Page comes back with errors

- **WHEN** a posted page is shown again with validation errors
- **THEN** focus is on the error summary, and a screen reader announces "There is a problem" as the group's name

#### Scenario: Integration refuses the submission

- **WHEN** the submitting page is shown again because the integration's `post` failed
- **THEN** focus is on the error summary

#### Scenario: Page without errors

- **WHEN** a page is shown without errors
- **THEN** focus is not moved

### Requirement: Text field attributes

A text input and a textarea SHALL get the placeholder, `inputmode` and `autocomplete` attributes the editor configured, and none of these attributes when not configured. A textarea SHALL get the configured number of rows and columns.

#### Scenario: Email field

- **WHEN** an input field is configured with input mode `email` and autocomplete `email`
- **THEN** the input has `inputmode="email"` and `autocomplete="email"`

#### Scenario: Nothing configured

- **WHEN** an input field has no placeholder, input mode or autocomplete configured
- **THEN** the input has none of the three attributes

#### Scenario: Textarea size

- **WHEN** a textarea field is configured with 6 rows
- **THEN** the textarea has `rows="6"`

### Requirement: Unique ids

Every form field's control, help text and error element SHALL have an id that is unique on the page, also when the same form is placed on a page more than once and when two pages of a form have fields with the same name.

#### Scenario: Same form twice on a page

- **WHEN** a page contains two form views
- **THEN** no id is used by both

### Requirement: Navigation and status

The back link SHALL be marked as a link to the previous page (`rel="prev"`). Status texts that appear while the visitor waits SHALL be in an element with the role `status`, so that they are announced without moving focus.

#### Scenario: Back link

- **WHEN** a page after the first is rendered
- **THEN** its back link has `rel="prev"`

#### Scenario: Waiting for verification

- **WHEN** the "verifying" text appears while a submission is held
- **THEN** it is announced through an element with `role="status"`

### Requirement: Messages without a link in the error summary

The error summary SHALL also show a message that is not tied to a field, such as one from the integration's `post`, first and without a link. An error for a name that is not a visible field of the form, such as the Turnstile error or an error for a hidden field, SHALL be listed without a link, since there is no field on the page for a link to lead to. These are the only entries in the summary without a link. A page with only such a message SHALL still have a summary.

#### Scenario: Message from the integration

- **WHEN** a page is shown again because the integration's `post` failed with a message and no field errors
- **THEN** the error summary shows the message without a link

#### Scenario: Error for a name that is not a field

- **WHEN** the integration's `post` returns an error for `orderId`, which is not a field of the form
- **THEN** the error summary lists that error without a link

#### Scenario: Turnstile error without a link

- **WHEN** a page is shown again because the Turnstile check failed
- **THEN** the error summary lists the Turnstile error without a link

#### Scenario: Error for a hidden field

- **WHEN** the integration's `post` returns an error for the hidden field `source`
- **THEN** the error summary lists that error without a link
