# form-picker-view Specification

## Purpose

The `form-picker-view` part lets a visitor find the right form by answering one or more radio-button questions, defined in `form-picker` contents, and then shows the first page of the chosen form. The rest of the form is shown by the `form-view` part on the form's own content.

## Requirements

### Requirement: Which form picker is shown

The part SHALL have one optional setting, "Form picker", that accepts only a `form-picker` content. The part SHALL show the form picker chosen in the setting. When none is chosen and the part is placed on a `form-picker` content, it SHALL show that content. Otherwise the part SHALL render nothing.

#### Scenario: Form picker chosen in the part

- **WHEN** the part's setting points to a form picker
- **THEN** that form picker is shown, whatever content the part is placed on

#### Scenario: Part on a form picker content

- **WHEN** the setting is empty and the part is placed on a `form-picker` content
- **THEN** that content's form picker is shown

#### Scenario: Nothing to show

- **WHEN** the setting is empty and the part is placed on another content type
- **THEN** the part renders nothing

#### Scenario: Chosen form picker no longer exists

- **WHEN** the setting points to a content that has been deleted, or is not a form picker
- **THEN** the part renders nothing

### Requirement: Title and text of the first form picker

The first form picker shown SHALL show its title as a heading of the level chosen in "Heading level of the title" and its text above its options. When the form picker is the content the part is placed on and it has no title, its display name SHALL be the title. When there is neither a title nor a text, no empty title area SHALL be rendered.

#### Scenario: Title and text

- **WHEN** the shown form picker has a title and a text, and the heading level is not changed
- **THEN** the title is shown as an `h2` heading, followed by the text, above the radio buttons

#### Scenario: Part on a form picker without a title

- **WHEN** the part shows the form picker it is placed on, and that form picker has no title
- **THEN** the form picker's display name is shown as the heading

#### Scenario: Neither title nor text

- **WHEN** a form picker chosen in the part's setting has neither a title nor a text
- **THEN** the radio buttons are the first thing the part shows

### Requirement: Options as radio buttons

A form picker's options SHALL be shown as one required group of radio buttons, with the form picker's label as its legend. There SHALL be no default label: a form picker without a label SHALL show its radio buttons without a legend. Options without a text or a target SHALL NOT be shown. An option whose target is not a form or a form picker that exists on the branch being shown and can be read (not published yet, unpublished, archived or deleted) SHALL NOT be shown either.

#### Scenario: Default label

- **WHEN** a form picker saved before the label was required, and without a label, is shown in Norwegian
- **THEN** there is no default: its radio buttons are shown without a legend, and "Velg skjema" is not shown

#### Scenario: Editor's label

- **WHEN** a form picker has the label "What do you want to apply for?"
- **THEN** that is the legend of the radio buttons

#### Scenario: Target not published

- **WHEN** a published form picker is shown on the live site, and one of its options points to a form that has never been published
- **THEN** that option is not shown, and the other options are

#### Scenario: Target not published, in preview

- **WHEN** the same form picker is shown in preview or in Content Studio
- **THEN** the option pointing to the unpublished form is shown

#### Scenario: Target deleted

- **WHEN** an option of a nested form picker points to a form that has been deleted or archived
- **THEN** that option is not shown in the nested form picker

#### Scenario: Link to a hidden option

- **WHEN** a visitor opens a link whose `_form` value belongs to an option that is hidden because its target is missing
- **THEN** no option is checked in that form picker and nothing is shown below it

### Requirement: Choices are kept in the URL

Each choice SHALL be sent as a GET query parameter: `_form` for the first form picker, then `_form-1`, `_form-2` and so on for each nested one. The names start with `_`, which a field name made from a label never does, so they can't clash with the fields of the chosen form. The value of a choice SHALL be derived from the option's text. Opening a URL with these parameters SHALL show the same choices, the same nested form pickers and the same form, while the chosen options are shown.

#### Scenario: Shared link

- **WHEN** a visitor opens a link with `?_form=parking&_form-1=resident-parking`
- **THEN** the option "Parking" is checked in the first form picker, the nested form picker is shown with "Resident parking" checked, and what that option points to is shown below

#### Scenario: Chosen form with a field labelled "Form"

- **WHEN** the chosen form has a field labelled "Form", and the visitor fills it in and posts page 1
- **THEN** the field's value is validated and kept like any other field's, and the choice in the form picker doesn't change

#### Scenario: Unknown value

- **WHEN** a query parameter has a value that matches no option of its form picker
- **THEN** no option is checked in that form picker and nothing is shown below it

#### Scenario: Link from preview to an unpublished form

- **WHEN** a link copied in preview chooses an option whose form is not published, and it is opened on the live site
- **THEN** no option is checked in that form picker and nothing is shown below it

### Requirement: Each option can be chosen

The value of each option SHALL be unique within its form picker. When several options' texts give the same value, every option after the first SHALL get its position in the list added to the value. Values SHALL be worked out from the options that have a text and a target, before options with a missing target are left out, so an option's value does not change when another option is hidden or shown again.

#### Scenario: Options with texts that give the same value

- **WHEN** a form picker has the options "Car (private)" first and "Car, private" third, and the visitor chooses "Car, private"
- **THEN** the URL has `_form=car-private-3`, "Car, private" is checked, and what it points to is shown below

#### Scenario: Option before it hidden

- **WHEN** a form picker has the options "Car (private)", "Boat" and "Car, private", and "Car (private)" is hidden because its target is missing
- **THEN** "Car, private" still has the value `car-private-3`, and a link with `_form=car-private-3` checks it

### Requirement: Only configured options can be chosen

A choice SHALL only be followed when it matches an option configured in the form picker at that level. A query parameter SHALL NOT be able to show a form or form picker that the form picker does not offer.

#### Scenario: Value from another form picker

- **WHEN** `_form-1` has a value that is an option of a different form picker than the one shown at that level
- **THEN** nothing is checked at that level and nothing is shown below it

### Requirement: Nested form pickers

When the chosen option points to a form picker, that form picker's options SHALL be shown below the question, without its title and text. This SHALL repeat for each nested form picker until an option that points to a form is chosen.

#### Scenario: Two levels

- **WHEN** the visitor chooses an option that points to a form picker
- **THEN** the radio buttons of that form picker are shown directly below, with its label as the legend

#### Scenario: Changing an earlier choice

- **WHEN** the visitor has made choices in two form pickers and changes the choice in the first
- **THEN** the choice in the second form picker is cleared, and what the new choice points to is shown instead

### Requirement: Limited nesting

Following nested form pickers SHALL stop after 10 levels, so form pickers that point to each other cannot make a request loop forever.

#### Scenario: Form pickers that point to each other

- **WHEN** form picker A has an option that points to form picker B, and B has an option that points to A, and the visitor keeps choosing those options
- **THEN** at most 10 levels of form pickers are followed, and the page is rendered

### Requirement: First page of the chosen form

When the chosen option points to a form, the first page of that form SHALL be shown below the question, without the page's title and text and without the editor alerts of the form view. The rest of the form SHALL be shown by the form's own content.

#### Scenario: Form chosen

- **WHEN** the visitor chooses an option that points to a form with three pages
- **THEN** the fields and submit button of page 1 are shown below the question, and no back link is shown

#### Scenario: Valid first page

- **WHEN** the visitor submits a valid page 1 of the chosen form
- **THEN** the answers are saved and the browser navigates to page 2 on the form's content, replacing the whole web page

#### Scenario: Back from page 2

- **WHEN** the visitor follows the back link on page 2 of the form's content
- **THEN** page 1 is shown on the form's content, not the form picker

#### Scenario: Form with one page

- **WHEN** the chosen form has one page and no review page, and the visitor submits it valid
- **THEN** the form is sent and the browser navigates to the destination after submission: the integration's `redirect` when its `post` gives one, otherwise the success page on the form's content

### Requirement: Errors on the first page

A first page that fails validation or spam prevention SHALL be shown again inside the form picker, with the visitor's choices kept, the submitted values preserved, the error summary and the field errors, and HTTP status 400. When the first page submits the form and the integration's `post` fails, it SHALL be shown again inside the form picker in the same way, with the hook's messages in the error summary and the hook's status.

#### Scenario: Required field left empty

- **WHEN** the visitor submits page 1 of the chosen form with a required field empty
- **THEN** the form picker is shown again with the same choices, and page 1 shows the error for that field, with status 400

#### Scenario: Turnstile rejects the post

- **WHEN** Turnstile rejects the post of page 1 of the chosen form
- **THEN** page 1 is shown again inside the form picker with the Turnstile failure message

#### Scenario: Integration refuses a one-page form

- **WHEN** the chosen form has one page and no review page, and its integration's `post` returns status 409 with a message
- **THEN** the form picker is shown again with the same choices, page 1 shows the message in the error summary with the values kept, and the status is 409

### Requirement: Works without JavaScript

Each form picker SHALL have a submit button, "Choose" in the visitor's language, that applies the choice with a normal page load. On sites that use Turbo, the button SHALL be hidden and a choice SHALL be applied as soon as the visitor makes it. Without Turbo the button SHALL be kept, since applying each change with a full page load would move focus away from a keyboard user stepping through the options with the arrow keys.

#### Scenario: JavaScript disabled

- **WHEN** a visitor without JavaScript checks an option and presses "Choose"
- **THEN** the page is loaded again with the choice, and what it points to is shown below

#### Scenario: JavaScript enabled, with Turbo

- **WHEN** a visitor with JavaScript on a site with Turbo checks an option
- **THEN** what the option points to is shown without pressing a button

#### Scenario: JavaScript enabled, without Turbo

- **WHEN** a visitor with JavaScript on a site without Turbo moves through the options with the arrow keys
- **THEN** the page is not reloaded, and the choice is applied when the visitor presses "Choose"

### Requirement: In-place updates with Turbo

On sites that use Turbo, a choice SHALL only replace what is below that question, so the radio buttons the visitor is using are not rendered again and keep focus. The browser's address SHALL be updated with the choice, so the back button returns to the previous choice. Everything the chosen form needs (scripts and styles) SHALL work in content that Turbo adds this way.

#### Scenario: Choosing with Turbo

- **WHEN** a visitor on a site with Turbo checks an option
- **THEN** only the content below that question is replaced, focus stays on the radio button, and the URL has the new choice

#### Scenario: Form picker in a fragment

- **WHEN** the form picker part is placed in a fragment, and a visitor on a site with Turbo checks an option
- **THEN** the content below the question is replaced, as when the part is placed directly on the page

#### Scenario: Turnstile in a form shown after a choice

- **WHEN** the site uses Turnstile and a form is shown below the question after a choice made with Turbo
- **THEN** the form's Turnstile widget is working

### Requirement: Layout

The form pickers and the chosen form's first page SHALL be laid out as one form, with the same spacing between the questions as between the fields of a form page. The response SHALL NOT be cached (`Cache-Control: private, no-store`).

#### Scenario: Nested form picker and form

- **WHEN** two form pickers and a form's first page are shown, and the default stylesheet is included
- **THEN** the second form picker and the form's fields are spaced like the fields of one form page

### Requirement: Names shown to editors

The part's display name, description, the labels, help texts and options of its settings, and the button text shown to visitors, SHALL be localized in English, Norwegian, Danish, Finnish and Swedish.

#### Scenario: Visitor on a Swedish site

- **WHEN** a form picker is shown on a site in Swedish
- **THEN** the button is "Välj"

#### Scenario: Editor in Norwegian

- **WHEN** an editor whose Content Studio is in Norwegian opens the part's settings
- **THEN** the heading level setting, its help text and its options are shown in Norwegian

### Requirement: Heading level of the title

The part SHALL have a setting, "Heading level of the title", with the options h1 and h2, defaulting to h2. The title of the first form picker shown SHALL be rendered as a heading of the chosen level. A part saved before the setting existed SHALL use h2.

#### Scenario: Default

- **WHEN** the setting is not changed and the form picker has a title
- **THEN** the title is an `h2` heading

#### Scenario: Form picker is the main content of the web page

- **WHEN** the setting is h1 and the form picker has a title
- **THEN** the title is an `h1` heading

#### Scenario: Part saved before the setting existed

- **WHEN** a part whose stored config has no heading level is shown, and its form picker has a title
- **THEN** the title is an `h2` heading

#### Scenario: Language with other numerals

- **WHEN** the language of the page the part is on writes numbers with other numerals, such as Arabic, and the level is 2
- **THEN** the title is still an `h2` element

### Requirement: Size of the title

The title of the first form picker SHALL have a visual size that follows the chosen heading level, the same as the page titles of the `form-view` part: Designsystemet's heading size `xl` for h1 and `md` for h2.

#### Scenario: h2 title

- **WHEN** the setting is h2
- **THEN** the title is a `ds-heading` element with `data-size="md"`

#### Scenario: h1 title

- **WHEN** the setting is h1
- **THEN** the title is a `ds-heading` element with `data-size="xl"`

### Requirement: Radio group without a legend for form pickers saved without a label

A form picker saved before its label was required, and without a label, SHALL be shown with a radio group that has no legend. This is a stated exception to "every group a legend" in `form-design-principles` ("Principles specified elsewhere"): no text is invented for a missing question, and the content gets a label the next time it is edited, since it can no longer be saved as valid without one.

#### Scenario: Old form picker without a label

- **WHEN** a form picker saved without a label before this change is shown
- **THEN** its radio group has no `<legend>` element

### Requirement: Repeated submission of the first page

When the first page of the chosen form submits it, and the post is a repeat that waits for the first submission with the same id, and that first submission fails or the wait times out, the page SHALL be shown again inside the form picker with the visitor's choices kept, the posted values shown again, the failure message in the error summary, and the status of that outcome: the first submission's status when it failed, 500 when the wait times out.

#### Scenario: Repeat of a one-page form times out

- **WHEN** the chosen form has one page and no review page, and its page 1 is posted again while the first submission with that id is still running after 10 seconds
- **THEN** the form picker is shown again with the same choices, page 1 shows the general failure message with the posted values, and the status is 500

#### Scenario: First one-page submission fails while the repeat waits

- **WHEN** a repeat of page 1 of a one-page form in a form picker waits for the first submission with the same id, and that submission's `post` then fails with status 409
- **THEN** the form picker is shown again with the same choices, page 1 shows the same message, and the status is 409
