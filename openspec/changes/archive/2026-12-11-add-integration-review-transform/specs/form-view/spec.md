# Spec Delta

## ADDED Requirements

### Requirement: Customized review listing

When the form's integration has a `review` function, the review page and the read-only preview SHALL list the rows it returns, grouped under their section titles, in place of one row per visible field. The back link, title, edit links and submit button SHALL be unchanged.

#### Scenario: Integration customizes the listing

- **WHEN** the form's integration has a `review` function that combines the rows `day`, `month` and `year` into one row "Date of birth"
- **THEN** the review page lists "Date of birth" with the combined text, and the back link, title and submit button are unchanged

#### Scenario: Customized row without texts

- **WHEN** the `review` function returns a row with an empty list of texts
- **THEN** the review page shows the "not provided" text for that row

#### Scenario: Read-only preview uses the customized listing

- **WHEN** the read-only preview of a form whose integration has a `review` function is shown
- **THEN** the preview lists the rows returned by `review`, grouped under their section titles, with the edit links above and below

## MODIFIED Requirements

### Requirement: Review page

When the review page is enabled, it SHALL show the review title and, for each form page, the page title and every visible field's label with the user's answer, unless the integration's `review` function returns other rows. For choice fields the option's text SHALL be shown instead of its value. Answers without a text SHALL show a localized "not provided" text. The page SHALL have a back link to the previous page and a submit button with the review page's submit button text.

#### Scenario: Choice field answered

- **WHEN** the user selected the option with value `no` and text "Norway"
- **THEN** the review page shows "Norway"

#### Scenario: Field left empty

- **WHEN** the user left an optional field empty
- **THEN** the review page shows the "not provided" text for that field

#### Scenario: Integration with a review function

- **WHEN** the form's integration has a `review` function that returns rows
- **THEN** the review page lists those rows under their section titles instead of one row per visible field

### Requirement: Answers are shown as text

Answers SHALL be written into the review page and the read-only preview as text, never as markup, since they come from the user. This SHALL also hold for the labels, section titles and texts returned by an integration's `review` function. Line breaks in an answer SHALL be kept as line breaks.

#### Scenario: Answer that contains markup

- **WHEN** an answer is `<img src=x onerror=alert(1)>`
- **THEN** the page shows that text literally, and no element is created from it

#### Scenario: Answer with several lines

- **WHEN** a textarea was answered with two lines
- **THEN** the review page shows the two lines on separate lines

#### Scenario: Customized text that contains markup

- **WHEN** the `review` function returns a row whose text joins answers into `<b>Oslo</b>, Norway`
- **THEN** the page shows that text literally, and no element is created from it

### Requirement: Hidden fields are not listed as answers

Hidden fields SHALL NOT be listed among the answers on the review page or on the read-only preview, since the user never saw or answered them. A row the integration's `review` returns MAY use a hidden field's value, for example a hidden currency shown with a visible amount. Their values SHALL still be part of the submission, also when the form's integration has a `review` function.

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

- **WHEN** a form page has only hidden fields, and the integration has no `review` function or returns no row under that page's title
- **THEN** the review page has no section for that page, not even its title

#### Scenario: Hidden value is submitted with a customized listing

- **WHEN** the form's integration has a `review` function, and the user submits the review page of a form with a hidden field `source` with the value `campaign`
- **THEN** the submission contains `source` with the value `campaign`
