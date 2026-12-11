# form-review-api Specification

## Purpose

The API a headless frontend posts a form's answers to, to get the review listing that the FreeMarker review page would
show for them, so that the frontend can build the same review page with its own texts.

## Requirements

### Requirement: Review API

The application SHALL provide a `review` API that sites mount beside the submit API. A frontend SHALL post the answers of every page of a form to it as form parameters (`application/x-www-form-urlencoded`), with the form's id as the last segment of the path, as it posts them to the submit API. The API SHALL answer with status 200 and a JSON body that is never cached (`Cache-Control: no-store`).

#### Scenario: Frontend posts the answers

- **WHEN** a frontend posts `name=Ann&email=ann@example.com` to `.../_/no.item.forms:review/<formId>` for a form on the site
- **THEN** the API answers with status 200 and a JSON body with the review listing of those answers

#### Scenario: Not a POST

- **WHEN** a frontend sends a GET to the review API
- **THEN** it does not get a review listing

### Requirement: Which forms can be reviewed

The review API SHALL answer with status 404 when the path has no form id, when the id is not a form's, or when the form is not on the site the API is called on, as the submit API does. A form that is not valid SHALL NOT be reviewed, as it cannot be sent.

#### Scenario: Form on another site

- **WHEN** a frontend posts to the review API on site A with the id of a form on site B
- **THEN** the API answers with status 404

#### Scenario: Unknown id

- **WHEN** a frontend posts to the review API with an id that is not a form's
- **THEN** the API answers with status 404

### Requirement: Same listing as the review page

The review API SHALL answer with the sections and rows that the FreeMarker review page would list for the same answers to the same form, grouped into sections the same way. The input that the form type's `review` receives SHALL be built from the posted parameters the same way as on the review page.

#### Scenario: Form type combines a date

- **WHEN** a form's type has a `review` that replaces the rows `day`, `month` and `year` with one row labelled "Date of birth", and a frontend posts `day=12&month=3&year=1990`
- **THEN** the listing has the row "Date of birth" with the text "12 March 1990", and no rows for `day`, `month` or `year`

#### Scenario: Default listing

- **WHEN** a form without a form type has a page "About you" with the fields `name` and `email`, and a hidden field `source`, and a frontend posts values for all three
- **THEN** the listing has one section titled "About you", with a row for `name` and a row for `email`, and no row for `source`

#### Scenario: Two pages with the same title

- **WHEN** a form without a form type has two pages both titled "Details", and a frontend posts answers for both
- **THEN** the listing has two sections titled "Details", one for each page, as the review page does

#### Scenario: Hidden field available to review

- **WHEN** a form has a hidden field `source`, and a frontend posts `source=campaign`
- **THEN** the values `review` receives contain `source` with the value `campaign`

### Requirement: Default listing in the review API

When the form has no form type, its form type has no `review`, or `review` returns nothing, throws or returns something unusable, the review API SHALL answer with the default listing of the form's visible fields, with status 200, as the review page does.

#### Scenario: Review throws

- **WHEN** a form type's `review` throws
- **THEN** the API answers with the default listing, with status 200, and the error is logged with the form type's id

#### Scenario: Review returns nothing for the form

- **WHEN** a form type's `review` returns `undefined` for the form
- **THEN** the API answers with the default listing

### Requirement: Shape of the review listing

The JSON body SHALL be an object with `sections`, a list in display order. Each section SHALL have a `title`, which is the empty string for a section to list without a heading, and `rows`, a list of at least one row. Each row SHALL have a `label` and `texts`, the texts shown for the answer, one per value, and an empty list for an empty answer. A row SHALL have `name` when the field it comes from is known.

#### Scenario: Choice field

- **WHEN** a frontend posts `country=no` for a select field `country` whose option `no` has the text "Norway"
- **THEN** the row for `country` has `"name": "country"` and `"texts": ["Norway"]`

#### Scenario: Empty answer

- **WHEN** a frontend posts no value for the optional field `phone`
- **THEN** the row for `phone` has `"texts": []`

#### Scenario: Form type returns no rows

- **WHEN** a form type's `review` returns `[]`
- **THEN** the body is `{ "sections": [] }`

### Requirement: Texts in the review listing are plain text

Labels, texts and section titles in the review listing SHALL be plain text, as the form and the form type gave them, never markup made safe for HTML. The frontend escapes them. A text MAY contain line breaks.

#### Scenario: Markup in a label

- **WHEN** a form type's `review` returns a row with the label `<i>Address</i>`
- **THEN** the row's `label` in the body is the string `<i>Address</i>`, not escaped

### Requirement: No interface texts in the review listing

The review API SHALL NOT answer with interface texts from the application's phrases: no text for an empty answer, no title of the review page and no button text. The frontend supplies its own. Only the texts of the form (page titles, labels and option texts) and the texts a form type's `review` returns SHALL be in the listing.

#### Scenario: Empty answer has no placeholder

- **WHEN** a field has no answer
- **THEN** its row has no "not provided" text, only an empty `texts` list

### Requirement: Reviewing is display only

The review API SHALL NOT validate the answers, check spam prevention, read or record a submission id, save the answers, call the form type's `post` or emit the submission event. Parameters that are not fields of the form, such as `_submissionId`, the honeypot field and a Turnstile token, SHALL be ignored.

#### Scenario: Invalid answers

- **WHEN** a frontend posts an email field with the value `not-an-email`
- **THEN** the API answers with the listing, with status 200, and the row shows `not-an-email`

#### Scenario: Nothing is sent

- **WHEN** a frontend posts answers to the review API
- **THEN** no submission event is emitted, `post` is not called, and a later post of the same `_submissionId` to the submit API is handled as a first submission

#### Scenario: Turnstile token is not used up

- **WHEN** a frontend posts a Turnstile token to the review API on a site with Turnstile
- **THEN** the token is not verified, and the frontend can still send it to the submit API

### Requirement: Form context of the review API

The review API SHALL run the form type's `review` in the form's context, with the identity of the requesting user, as the review page does, and SHALL read the form from the project and branch of the site it is called on.

#### Scenario: Review reads the current content

- **WHEN** a form type's `review` calls `getContent()` while the review API answers
- **THEN** it gets the form

### Requirement: Review URL in Guillotine

A form in Guillotine SHALL have a `reviewUrl` field: the absolute URL of the review API for the form, on the form's site, beside `submitUrl`. It SHALL never be null.

#### Scenario: Frontend reads the URL

- **WHEN** a frontend queries a form with `reviewUrl` through Guillotine
- **THEN** it gets an absolute URL on the form's site, ending in `/_/no.item.forms:review/<formId>`
