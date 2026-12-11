# form-view Specification

## Purpose

The `form-view` part renders a `form` content as a sequence of pages, one at a time: the form pages, an optional review page, and a success page. It validates input, keeps the user's answers between pages, and emits an event when the form is submitted. Posted pages are protected as specified in `spam-prevention`.

## Requirements

### Requirement: Page sequence

The part SHALL treat a form as an ordered sequence of pages: every form page in the order the editor defined them, then the review page if it is enabled, then the success page. The `page` query parameter (1-based) SHALL select which page is shown.

#### Scenario: No page parameter

- **WHEN** the form is requested without a `page` parameter
- **THEN** the page chosen in the part's "First page" setting is shown, which is the first form page by default

#### Scenario: Form with two pages and a review page

- **WHEN** a form has two form pages and the review page enabled
- **THEN** `page=1` and `page=2` show the form pages, `page=3` shows the review page and `page=4` shows the success page

#### Scenario: Page parameter that is not a number

- **WHEN** the form is requested with `page=abc`
- **THEN** the page chosen in the part's "First page" setting is shown, as if no `page` parameter was given

#### Scenario: Page number past the end

- **WHEN** the requested page number is greater than the number of pages
- **THEN** the user is redirected to page 1

### Requirement: One page per request on the site

In preview and live mode the part SHALL render only the current page. The response SHALL NOT be cached (`Cache-Control: private, no-store`).

#### Scenario: Visitor opens the form

- **WHEN** a visitor requests page 2
- **THEN** only page 2 is rendered

### Requirement: All pages in Content Studio edit mode

In edit mode the part SHALL render every page at once, separated by horizontal rules, in sequence order, so the editor can see the whole form.

#### Scenario: Editor opens the form in edit mode

- **WHEN** a form with two form pages and a review page is shown in edit mode
- **THEN** both form pages, the review page and the success page are rendered

### Requirement: Form page

A form page SHALL show the page title, the page description, each of the page's fields, and a submit button with the page's submit button text. Every page after the first SHALL show a "back" link to the previous page. Fields SHALL be rendered according to their type; hidden fields SHALL be rendered as hidden inputs.

#### Scenario: First page

- **WHEN** page 1 is shown
- **THEN** no back link is shown

#### Scenario: Later page

- **WHEN** page 2 is shown
- **THEN** a back link to page 1 is shown

#### Scenario: Option missing text or value

- **WHEN** an option of a choice field lacks a text or a value
- **THEN** that option is not rendered

### Requirement: Heading level of page titles

The part SHALL have a setting, "Heading level of page titles", with the options h1 and h2, defaulting to h2. The title of every form page and of the review page SHALL be rendered as a heading of the chosen level. A part saved before the setting existed SHALL use h2.

#### Scenario: Default

- **WHEN** the setting is not changed
- **THEN** the titles of the form pages and of the review page are `h2` headings

#### Scenario: Form is the main content of the web page

- **WHEN** the setting is h1
- **THEN** the titles of the form pages and of the review page are `h1` headings

#### Scenario: Same level on every page

- **WHEN** the visitor moves from a form page to the review page
- **THEN** both titles have the same heading level

#### Scenario: Language with other numerals

- **WHEN** the form's language writes numbers with other numerals, such as Arabic, and the level is 2
- **THEN** the title is still an `h2` element

### Requirement: Size of page titles

The titles of the form pages and of the review page SHALL have the same visual size, which follows the chosen heading level: Designsystemet's heading size `xl` for h1 and `md` for h2.

#### Scenario: h2 titles

- **WHEN** the setting is h2
- **THEN** the titles of the form pages and of the review page are `ds-heading` elements with `data-size="md"`

#### Scenario: h1 titles

- **WHEN** the setting is h1
- **THEN** the titles of the form pages and of the review page are `ds-heading` elements with `data-size="xl"`

### Requirement: Heading levels below the page title

Headings inside a page SHALL follow from the chosen level, so that the heading outline has no gaps. On the review page, the title of each section SHALL be one level below the page title. On the read-only preview, which has no page title, the section titles SHALL have the chosen level. The heading of the error summary SHALL always be an `h2`.

#### Scenario: Review page with h2 titles

- **WHEN** the setting is h2 and the review page is shown
- **THEN** the review title is an `h2` and each section title is an `h3`

#### Scenario: Review page with h1 titles

- **WHEN** the setting is h1 and the review page is shown
- **THEN** the review title is an `h1` and each section title is an `h2`

#### Scenario: Read-only preview

- **WHEN** the setting is h2 and the read-only preview is shown
- **THEN** each section title is an `h2`

### Requirement: Field values

Each field SHALL be filled in with, in order of precedence: the value just submitted, the value the user saved earlier in the session, the value prepopulated by the form's integration, and finally the initial value the editor configured.

#### Scenario: User returns to an earlier page

- **WHEN** the user goes back to a page they have already submitted
- **THEN** the fields show the values they entered

#### Scenario: First visit

- **WHEN** the user has not entered anything and the integration prepopulates nothing
- **THEN** the fields show the editor's initial values

### Requirement: Unchecking every checkbox

When a form page is posted without any value for one of its checkboxes fields, the field SHALL be saved as having no selected options, replacing an earlier answer. A browser posts nothing for a group where no box is checked, so the missing value means that the user unchecked them all.

#### Scenario: User changes their mind

- **WHEN** the user checked "Email" on page 1, continued, went back, unchecked it and continued
- **THEN** the review page shows the field as not provided, and the submission has no selected options for it

#### Scenario: Required checkboxes unchecked

- **WHEN** the user unchecks every option of a required checkboxes field that was answered earlier, and posts the page
- **THEN** the field has the required error

### Requirement: Validation of a form page

When a form page is submitted, the part SHALL validate the fields of that page against their validation rules. If any rule fails, the same page SHALL be shown again with HTTP status 400, the submitted values preserved, an error summary linking to each failing field, and the error on each failing field. Error messages SHALL use the form's locale (content language, then site language).

#### Scenario: Required field left empty

- **WHEN** the user submits a page with a required field empty
- **THEN** the page is shown again with status 400 and the error for that field
- **AND** the values are not saved and the user does not advance

### Requirement: Advancing between pages

When a form page that is not the submitting page passes validation, the part SHALL save the user's answers and redirect (HTTP 303) to the next page. Saved answers SHALL be kept per browser session and form for one hour.

#### Scenario: Valid first page

- **WHEN** the user submits a valid page 1 of a three-page form
- **THEN** the answers are saved and the user is redirected to page 2

### Requirement: Review page

When the review page is enabled, it SHALL show the review title and, for each form page, the page title and every visible field's label with the user's answer. For choice fields the option's text SHALL be shown instead of its value. Fields without an answer SHALL show a localized "not provided" text. The page SHALL have a back link to the previous page and a submit button with the review page's submit button text.

#### Scenario: Choice field answered

- **WHEN** the user selected the option with value `no` and text "Norway"
- **THEN** the review page shows "Norway"

#### Scenario: Field left empty

- **WHEN** the user left an optional field empty
- **THEN** the review page shows the "not provided" text for that field

### Requirement: Answers are shown as text

Answers SHALL be written into the review page and the read-only preview as text, never as markup, since they come from the user. Line breaks in an answer SHALL be kept as line breaks.

#### Scenario: Answer that contains markup

- **WHEN** an answer is `<img src=x onerror=alert(1)>`
- **THEN** the page shows that text literally, and no element is created from it

#### Scenario: Answer with several lines

- **WHEN** a textarea was answered with two lines
- **THEN** the review page shows the two lines on separate lines

### Requirement: Hidden fields are not listed as answers

Hidden fields SHALL NOT be listed among the answers on the review page or on the read-only preview, since the user never saw or answered them. Their values SHALL still be part of the submission.

#### Scenario: Page with a hidden field

- **WHEN** a form page has an input field and a hidden field, and the review page is shown
- **THEN** the input field is listed with its answer and the hidden field is not listed

#### Scenario: Hidden value is submitted

- **WHEN** the user submits the review page of a form with a hidden field `source` with the value `campaign`
- **THEN** the submission contains `source` with the value `campaign`

#### Scenario: Read-only preview

- **WHEN** the read-only preview of a form with a hidden field is shown
- **THEN** the hidden field is not listed

#### Scenario: Page with only hidden fields

- **WHEN** a form page has only hidden fields
- **THEN** the review page has no section for that page, not even its title

### Requirement: Read-only preview of answers

The part SHALL be able to show a form's current values read-only, so an application can build a settings page that displays the current settings first and lets the user choose to edit them. When the part's "First page" setting is "Preview", or `page=0` is requested, the part SHALL show the values as a review without title or submit button, with "edit" links leading to page 1.

#### Scenario: Part configured with Preview as first page

- **WHEN** the form is requested without a `page` parameter and "First page" is "Preview"
- **THEN** the values are listed read-only with an edit link above and below

#### Scenario: Settings page shows the current settings

- **WHEN** the form's integration prepopulates the fields with the user's current settings and "First page" is "Preview"
- **THEN** the user sees their current settings read-only before any form is shown

#### Scenario: User chooses to edit

- **WHEN** the user follows an edit link from the preview
- **THEN** the first form page is shown with the current values filled in

#### Scenario: User saves the edited settings

- **WHEN** the user has edited the values and submits the form
- **THEN** the form is submitted like any other form and the user ends on the success page, not back on the preview

### Requirement: Submitting the form

The last page before the success page SHALL submit the form: the review page when it is enabled, otherwise the last form page. On submission the part SHALL validate the fields of every form page again. If validation passes and the integration's `post` function, if any, succeeds, it SHALL emit the submission event, delete the user's saved answers, and redirect (HTTP 303) to the success page. If validation fails, the page SHALL be shown again with status 400 and the errors, and nothing is emitted.

#### Scenario: Valid submission from the review page

- **WHEN** the user submits the review page and all answers are valid
- **THEN** the submission event is emitted, the saved answers are deleted and the user is redirected to the success page

#### Scenario: Form without review page

- **WHEN** the review page is disabled and the user submits a valid last form page
- **THEN** the form is submitted and the user is redirected to the success page

#### Scenario: Invalid answer from an earlier page

- **WHEN** the submitting page is posted and a field on an earlier page fails validation
- **THEN** the form is not submitted and the errors are shown

#### Scenario: Integration handles the submission

- **WHEN** the user submits a valid form whose integration's `post` succeeds
- **THEN** `post` is called before the event is emitted, and the user is redirected to the success page

#### Scenario: Integration refuses the submission

- **WHEN** the user submits a valid form whose integration's `post` fails
- **THEN** no event is emitted, the saved answers are kept and the user is not redirected

### Requirement: Submission event

When a submission succeeds (validation passes and the integration's `post`, if any, succeeds), the part SHALL emit a non-distributed `form.submit` event containing the id of the form's nearest site (the request's site for a form outside any site), the form's content id, the branch, the logged-in user's key if any, the selected integration if any, the form's field definitions, and the submitted values. Values of choice fields SHALL be the selected options' texts.

#### Scenario: Anonymous visitor submits

- **WHEN** a visitor who is not logged in submits the form
- **THEN** the event is emitted without a user key

#### Scenario: Integration refuses the submission

- **WHEN** the integration's `post` fails
- **THEN** no event is emitted

### Requirement: Success page

The success page SHALL show the form's success message. If no message is configured, it SHALL show a default localized message. Requesting the success page SHALL NOT submit anything.

#### Scenario: Custom message

- **WHEN** the form has a success page text
- **THEN** that text is shown

#### Scenario: No message

- **WHEN** the success page text is empty
- **THEN** the default localized success message is shown

### Requirement: Integration schema check

When the form has an integration that provides a reference schema, the part SHALL compare the form's fields with that schema. In preview and edit mode, the resulting errors and warnings SHALL be shown as alerts above the form. In live mode, a form with schema errors SHALL fail to render rather than accept submissions that the integration would reject.

#### Scenario: Editor previews a form missing a field the integration needs

- **WHEN** the form is shown in preview mode and the comparison finds an error
- **THEN** the error is shown as an alert above the form

#### Scenario: Same form in live mode

- **WHEN** the form is requested in live mode and the comparison finds an error
- **THEN** the part fails with that error

### Requirement: Answers kept after a failed submission

When the integration's `post` fails, the answers posted from the submitting page SHALL be saved with the other saved answers, so they are still there when the user follows an error link to an earlier page and comes back.

#### Scenario: User fixes an earlier page and comes back

- **WHEN** `post` fails with an error for a field on page 1, after the user submitted page 3 of a form without a review page, and the user follows the link to page 1, fixes it and goes on to page 3
- **THEN** page 3 shows the answers the user gave there before

### Requirement: Failed submission

When the integration's `post` function fails, the part SHALL show the submitting page again with the user's answers kept, and with a status of 400 or higher. The integration's message SHALL be shown in the error summary as a message without a link, and each error for a visible field SHALL be shown in the error summary, linking to the field on its form page; other errors are listed without a link. Nothing SHALL be emitted and nothing deleted.

#### Scenario: API refuses an answer from an earlier page

- **WHEN** the user submits the review page and `post` returns status 400 with the error "This email address is already registered" for `email`, which is on page 1
- **THEN** the review page is shown again with that error in the error summary, linking to the `email` field on page 1

#### Scenario: Form without a review page

- **WHEN** the review page is disabled, the user submits page 3, and `post` returns status 400 with an error for `email`, which is on page 1
- **THEN** page 3 is shown again with that error in the error summary, linking to the `email` field on page 1

#### Scenario: Service unavailable

- **WHEN** the user submits the form and `post` returns status 503 with the message "The service is unavailable. Try again later."
- **THEN** the submitting page is shown again with status 503, the message is in the error summary, and the user can submit again without re-entering anything

#### Scenario: Hook throws

- **WHEN** the user submits the form and `post` throws
- **THEN** the submitting page is shown again with status 500 and the localized general failure message

#### Scenario: Site that uses Turbo

- **WHEN** the site loads Turbo and `post` fails
- **THEN** the submitting page is shown with the error summary, not Turbo's "Form responses must redirect to another location"

#### Scenario: Message from the integration contains markup

- **WHEN** `post` returns the message `<b>Try again</b>`
- **THEN** the page shows that text literally, and no element is created from it
