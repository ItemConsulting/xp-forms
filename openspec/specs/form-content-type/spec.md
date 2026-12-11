# form-content-type Specification

## Purpose

The `form` content type lets an editor build a multi-page form in Content Studio: which integration receives the submission, the pages and their fields, an optional review page, and the success page shown after submission.

## Requirements

### Requirement: Submission integration

A form SHALL allow the editor to select at most one integration ("Form type") that receives the submission. The selectable integrations SHALL be the ones registered with the application, listed by the `form-integrations` service. Selecting an integration SHALL be optional.

#### Scenario: Editor picks an integration

- **WHEN** the editor opens the "Form type" selector
- **THEN** every registered integration is listed
- **AND** the editor can select one of them or leave the field empty

### Requirement: Form pages

A form SHALL have one or more pages. Each page SHALL have a required title, an optional rich-text description, one or more fields, and a required submit button text that defaults to "Fortsett".

#### Scenario: Form without pages

- **WHEN** the editor tries to save a form with no pages
- **THEN** the form is invalid

#### Scenario: Page without fields

- **WHEN** a page has no fields
- **THEN** the form is invalid

### Requirement: Field types

Each field SHALL be exactly one of these types: single-line input, textarea, radio buttons, select, checkboxes, or hidden.

#### Scenario: Editor adds a field

- **WHEN** the editor adds a field to a page
- **THEN** they must choose exactly one of the six field types

### Requirement: Common field properties

Input, textarea, radio buttons, select and checkboxes fields SHALL have a required label, an optional programmatic name without whitespace, an optional help text, and an optional initial value. Checkboxes fields SHALL allow several initial values. Textarea fields SHALL additionally allow an optional number of rows and columns.

#### Scenario: Name is omitted

- **WHEN** a field has a label but no name
- **THEN** the field's name is derived from the label by sanitizing it

#### Scenario: Name contains whitespace

- **WHEN** the editor enters a name that contains whitespace
- **THEN** the form is invalid

### Requirement: Hidden fields

A hidden field SHALL have a required name without whitespace and an optional value. It SHALL have no label, help text or validation.

#### Scenario: Hidden field without name

- **WHEN** a hidden field has no name
- **THEN** the form is invalid

### Requirement: Options for choice fields

Radio buttons, select and checkboxes fields SHALL have two or more options. Each option SHALL have a required text shown to the user and a required value that is submitted.

#### Scenario: Fewer than two options

- **WHEN** a choice field has fewer than two options
- **THEN** the form is invalid

### Requirement: Presentation properties for text fields

Input and textarea fields SHALL allow the editor to enable any combination of: placeholder text, mobile keyboard type (`inputmode`), and browser autocomplete hint (`autocomplete`).

#### Scenario: Editor enables several properties

- **WHEN** the editor enables both placeholder and autocomplete on an input field
- **THEN** the field is rendered with both attributes

### Requirement: Input mode values

The "Keyboard on mobile" property SHALL offer every legal value of the HTML `inputmode` attribute: `none`, `text`, `decimal`, `numeric`, `tel`, `search`, `email` and `url`. The default SHALL be `text`. The selected value SHALL be rendered as the field's `inputmode` attribute.

Reference: https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Global_attributes/inputmode

#### Scenario: Editor sets a mobile keyboard

- **WHEN** the editor enables "Keyboard on mobile" and selects `email`
- **THEN** the field is rendered with `inputmode="email"`

#### Scenario: Editor suppresses the virtual keyboard

- **WHEN** the editor selects `none`
- **THEN** the field is rendered with `inputmode="none"`

### Requirement: Autocomplete values

The "Autocomplete" property SHALL offer a subset of the legal values of the HTML `autocomplete` attribute: the keywords `off` and `on`, and the field-name tokens listed in the requirement below. Every offered value SHALL be a legal value of the attribute. The selected value SHALL be rendered as the field's `autocomplete` attribute.

Reference: https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Attributes/autocomplete

#### Scenario: Editor picks a field-name token

- **WHEN** the editor enables "Autocomplete" and selects `postal-code`
- **THEN** the field is rendered with `autocomplete="postal-code"`

#### Scenario: Editor turns autocomplete off

- **WHEN** the editor selects `off`
- **THEN** the field is rendered with `autocomplete="off"`

#### Scenario: Legal value outside the subset

- **WHEN** the editor opens the autocomplete selector
- **THEN** legal values outside the subset, such as `cc-number` and `one-time-code`, are not offered

### Requirement: Autocomplete field-name tokens

The "Autocomplete" property SHALL offer these field-name tokens:

- Name: `name`, `honorific-prefix`, `given-name`, `additional-name`, `family-name`, `honorific-suffix`, `nickname`
- Account and organization: `username`, `organization-title`, `organization`
- Address: `street-address`, `address-level4`, `address-level3`, `address-level2`, `address-level1`, `country`, `country-name`, `postal-code`
- Personal: `bday`, `bday-day`, `bday-month`, `bday-year`, `sex`
- Contact: `email`, `tel`, `url`

#### Scenario: Editor opens the selector

- **WHEN** the editor opens the autocomplete selector
- **THEN** the tokens listed above are available

### Requirement: Validation rules

The editor SHALL be able to enable validation rules per field, each with an optional custom error message:

- Input and textarea: required, minimum length, maximum length, pattern (regular expression)
- Select: required
- Radio buttons: required, which is always on and cannot be turned off
- Checkboxes: required, minimum number of selected items, maximum number of selected items

What each rule accepts and which messages are shown is specified in `field-validation`.

#### Scenario: Editor enables rules on an input field

- **WHEN** the editor edits an input field's properties
- **THEN** they can enable required, minimum length, maximum length and pattern, each with its own optional error message

#### Scenario: Rules on a select field

- **WHEN** the editor edits a select field's properties
- **THEN** required is the only validation rule offered

#### Scenario: Rules on a radio buttons field

- **WHEN** the editor adds a radio buttons field
- **THEN** required is already selected and cannot be deselected, and the editor can write an error message for it

### Requirement: Shape of a pattern

When the editor enables the pattern rule, the expression SHALL be required and SHALL be written as a slash, one or more characters, a slash, and any of the flags `g`, `i` and `m`, each at most once. A text of any other shape SHALL make the form invalid in Content Studio. The setting SHALL show a help text with the shape and an example. Only the shape is checked: an expression of the right shape can still be an invalid regular expression.

#### Scenario: Expression between slashes

- **WHEN** the editor enters `/^\d{4}$/`, `/^yes$/i` or `/^yes$/gim` as the pattern
- **THEN** the value is accepted

#### Scenario: Slashes missing

- **WHEN** the editor enters `^\d{4}$` as the pattern
- **THEN** the field is marked invalid

#### Scenario: Unknown or repeated flag

- **WHEN** the editor enters `/a/x` or `/a/ii` as the pattern
- **THEN** the field is marked invalid

#### Scenario: Right shape, invalid expression

- **WHEN** the editor enters `/[a-/` as the pattern
- **THEN** the value is accepted, although it is not a valid regular expression

### Requirement: Optional review page

The editor SHALL be able to enable a review page. When enabled, it SHALL have a required title (default "Vurder svarene dine og send inn") and a required submit button text (default "Aksepter og send inn").

#### Scenario: Review page disabled

- **WHEN** "Show review page" is not selected
- **THEN** the form has no review page and is submitted from its last form page

### Requirement: Success page

A form SHALL have a success page with an optional rich-text message that defaults to "Tusen takk. Ditt svar har blitt registrert."

#### Scenario: Message left empty

- **WHEN** the success page text is empty
- **THEN** a default localized success message is shown to the user

### Requirement: Reserved field name

A field named `_submissionId` SHALL be reported as an error to the editor in Content Studio, with a localized message, because the forms application uses that name for the submission id. This SHALL hold for every form, with or without an integration.

#### Scenario: Editor names a field `_submissionId`

- **WHEN** an editor saves a form with a field named `_submissionId`
- **THEN** Content Studio shows an error for that field, saying the name is reserved

#### Scenario: Form without an integration

- **WHEN** a form without an integration has a field named `_submissionId`
- **THEN** the same error is shown
