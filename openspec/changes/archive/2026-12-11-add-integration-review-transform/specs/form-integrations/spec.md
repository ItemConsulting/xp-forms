# Spec Delta

## ADDED Requirements

### Requirement: Customizing the review page

An integration's `review` function SHALL receive the answers as the review page would list them, as a flat list of rows in form order, together with the submitted values of the form's fields (hidden fields included), the form's locale and the form's id. Each row SHALL carry the section it is listed under (the title of the field's page), the field's name, its label, its raw values and the texts shown for them. The function SHALL return the rows to list instead.

#### Scenario: Function receives the default listing

- **WHEN** a form using the integration has a page "About you" with the fields `name` and `email`, and the review page is shown
- **THEN** `review` receives a row for `name` and a row for `email`, both with the section "About you", each with its label, raw values and shown texts

#### Scenario: Choice field in the input

- **WHEN** the user selected the option with value `no` and text "Norway" in the field `country`
- **THEN** the row for `country` has the raw value `no` and the shown text "Norway"

#### Scenario: Only some forms customized

- **WHEN** an integration's `review` returns rows for the form with id `a1` and `undefined` for others, by reading the form's id from its input
- **THEN** only form `a1` gets the customized listing

#### Scenario: Hidden field values are available

- **WHEN** a form has a hidden field `source` with the value `campaign`
- **THEN** `review` receives no row for `source`, but the submitted values it receives contain `source` with the value `campaign`

#### Scenario: Parameters that are not fields are left out

- **WHEN** the review page is rendered after a page posted with the honeypot field and a Turnstile token
- **THEN** the submitted values `review` receives contain neither

### Requirement: Combining answers on the review page

The rows returned by `review` SHALL be listed in the order returned, so a developer can merge several rows into one, drop rows, relabel them and reorder them. Each returned row SHALL have a section, a label and a list of texts; its name is optional.

#### Scenario: Date entered in three fields

- **WHEN** the rows `day`, `month` and `year` hold `12`, `3` and `1990`, and `review` replaces them with one row labelled "Date of birth" with the text "12 March 1990"
- **THEN** the review page lists "Date of birth" with "12 March 1990", and no rows for `day`, `month` or `year`

#### Scenario: One of two fields wins

- **WHEN** the fields `prefilledEmail` and `email` both hold an email address, and `review` drops the row for `prefilledEmail` when `email` has a value
- **THEN** the review page lists only the row for `email`

#### Scenario: Function returns no rows

- **WHEN** `review` returns an empty list
- **THEN** the review page lists no answers, and still has its title, back link and submit button

### Requirement: Grouping returned rows into sections

Neighbouring rows returned by `review` that have the same section SHALL be listed under one heading with that section as its title. A heading SHALL be shown only for a run of at least one row, so a developer adds, drops or moves sections by setting the section of the rows.

#### Scenario: Function drops a whole section

- **WHEN** `review` returns no row whose section is the title of a page
- **THEN** the review page has no heading for that page

#### Scenario: Row moved to another section

- **WHEN** `review` changes the section of the row `phone` from "Contact" to "About you" and places it after the other rows of "About you"
- **THEN** the review page lists `phone` under "About you" and not under "Contact"

#### Scenario: New section

- **WHEN** `review` returns a row with the section "Summary", which is not the title of any page
- **THEN** the review page lists that row under a heading "Summary"

#### Scenario: Rows without a section title

- **WHEN** `review` returns rows whose section is an empty string
- **THEN** the review page lists those rows without a heading, and shows no empty heading

#### Scenario: Same section on rows that are not neighbours

- **WHEN** `review` returns rows with the sections "A", "B" and "A", in that order
- **THEN** the review page lists three headings: "A", "B" and "A"

### Requirement: Review customization is display only

What `review` returns SHALL change only what is listed on the review page and the read-only preview. The values that are posted from the review page, validated, saved between pages and included in the submission event SHALL be the same as without a `review` function.

#### Scenario: Combined date is submitted as separate fields

- **WHEN** `review` combines `day`, `month` and `year` into one row, and the user submits the review page
- **THEN** the submission contains `day`, `month` and `year` with the values the user entered, and no combined value

#### Scenario: Dropped row is still submitted

- **WHEN** `review` drops the row for `prefilledEmail`, and the user submits the review page
- **THEN** the submission still contains `prefilledEmail`

#### Scenario: Submission id is still posted

- **WHEN** the form's integration has a `review` function and the user submits the review page
- **THEN** the submission carries the same submission id as without a `review` function, and `review` did not receive it among the values

### Requirement: Review customization failure

When an integration's `review` function returns nothing (`undefined` or `null`), the review page and the read-only preview SHALL list the answers as they would without a `review` function, and nothing SHALL be logged. When it throws, or returns anything else that is not a list of rows, they SHALL also list the answers as without a `review` function, and the error SHALL be logged with the integration's id. The user SHALL still be able to submit the form.

#### Scenario: Function throws

- **WHEN** the `review` function throws while the review page is being shown
- **THEN** the review page lists every visible field as its own row and the user can submit the form

#### Scenario: Function returns nothing

- **WHEN** the `review` function returns `undefined` for a form it does not customize
- **THEN** the review page lists every visible field as its own row and nothing is logged

#### Scenario: Function returns an unusable value

- **WHEN** the `review` function returns a string, a row without a label, or a row without a section
- **THEN** the review page lists every visible field as its own row and the error is logged

## MODIFIED Requirements

### Requirement: Integration definition

Each integration definition SHALL be an object with a required `id` and `displayName`, and optionally a `description`, a `jsonSchema` (the reference schema), a `values` function (prepopulation), a `post` function (handling the submission) and a `review` function (what the review page lists). The `id` SHALL be unique within the application.

#### Scenario: Minimal definition

- **WHEN** a definition has only `id` and `displayName`
- **THEN** the integration is selectable, forms using it are not checked against a schema, no fields are prepopulated, submissions are only announced by the submission event and the review page lists every visible field as its own row
