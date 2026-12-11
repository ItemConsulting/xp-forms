# email-form-type Specification

## Purpose

The built-in "E-mail" form type lets a site receive form submissions by email without writing an integration of its own. It is enabled and configured per site, is offered to editors as a form type, checks that a form has the fields an email needs, and sends each submission to a configured address.

## Requirements

### Requirement: Enabling the form type

The site configuration SHALL have a "Built in form types" setting where the "E-mail" form type can be enabled. It SHALL be disabled by default. The form type SHALL be offered to editors, with the full id `no.item.forms:email`, only on sites where it is enabled.

#### Scenario: Enabled on the site

- **WHEN** "E-mail" is selected under "Built in form types"
- **THEN** editors can select the email form type on forms of that site

#### Scenario: Not enabled on the site

- **WHEN** "E-mail" is not selected under "Built in form types"
- **THEN** the email form type is not listed in the form's "Form type" selector

### Requirement: Email addresses in the site configuration

When the form type is enabled, the site configuration SHALL require a "Sender email address", used as the "from" address, and a "Receiver email address", which the submissions are sent to. Each SHALL be a single value that must look like an email address.

#### Scenario: Address left empty

- **WHEN** the form type is enabled and the sender or the receiver address is empty
- **THEN** the site configuration is invalid

#### Scenario: Value is not an email address

- **WHEN** the editor enters `support` as the receiver address
- **THEN** the site configuration is invalid

#### Scenario: Both addresses configured

- **WHEN** both addresses are filled in with email addresses
- **THEN** the site configuration is valid and submissions of email forms on the site can be sent

### Requirement: Name shown to editors

The form type's display name and description SHALL be localized, using the language the editor's browser requests when a translation exists for it and the default texts otherwise.

#### Scenario: Norwegian editor

- **WHEN** the editor's browser prefers Norwegian
- **THEN** the form type's name and description are shown in Norwegian

#### Scenario: Language without translation

- **WHEN** the editor's browser prefers a language the application has no translation for
- **THEN** the default texts are shown

### Requirement: Fields an email form must have

The form type's reference schema SHALL require three text fields: `name` with a minimum length of 3, `email`, and `subject`. A form using the form type is checked against this schema as described in the `form-integrations` specification.

#### Scenario: Form without a subject field

- **WHEN** a form using the email form type has no required field named `subject`
- **THEN** the editor sees an error, and the form is not served in live mode

#### Scenario: Name field without minimum length

- **WHEN** the form's `name` field is required but has no minimum length rule
- **THEN** the editor sees a warning and the form is still served

#### Scenario: Form with additional fields

- **WHEN** the form has the three required fields and other fields as well
- **THEN** no error or warning is reported for the additional fields

### Requirement: Prepopulating name and email

For a logged-in user the form type SHALL prepopulate the `name` field with the user's display name and the `email` field with the user's email address. For a visitor who is not logged in it SHALL prepopulate nothing.

#### Scenario: Logged-in user

- **WHEN** a logged-in user opens an email form
- **THEN** `name` and `email` are filled in with their display name and email address

#### Scenario: Anonymous visitor

- **WHEN** a visitor who is not logged in opens an email form
- **THEN** `name` and `email` are empty unless the editor configured initial values

### Requirement: Sending the submission

When a form using the email form type is submitted, the application SHALL send one plain-text email from the site's sender address to the site's receiver address, with the submitted `subject` as the email's subject. It SHALL be sent in the request that submits the form, before the submission event. The addresses SHALL be read from the configuration of the site the form belongs to, in the branch the form was submitted in.

#### Scenario: Form is submitted

- **WHEN** a visitor submits an email form with subject "Question about opening hours"
- **THEN** an email with that subject is sent from the sender address to the receiver address before the user reaches the success page

#### Scenario: Two sites with different receivers

- **WHEN** two sites have the form type enabled with different receiver addresses
- **THEN** each site's submissions are sent to that site's receiver address

#### Scenario: Submission for another form type

- **WHEN** a form using a different form type, or none, is submitted
- **THEN** no email is sent

### Requirement: Replies go to the submitter

The email SHALL have the address submitted in the form's `email` field as its reply-to address, so that the receiver answers the person who submitted the form by replying. When the submitted value does not look like a single email address, the email SHALL be sent without a reply-to address.

#### Scenario: Receiver replies to a submission

- **WHEN** a visitor submits an email form with `kari@example.com` in the `email` field
- **THEN** the email's reply-to address is `kari@example.com`

#### Scenario: Submitted value is not an email address

- **WHEN** the visitor entered `kari` in the `email` field
- **THEN** the email is still sent, without a reply-to address

#### Scenario: Address a mail service refuses

- **WHEN** the visitor entered `kari@example.no.`, with a trailing full stop, or `ola,nordmann@firma.no`
- **THEN** the email is sent without a reply-to address

#### Scenario: Sending with the reply-to address fails

- **WHEN** the mail service fails to send the email with the submitter's address as reply-to
- **THEN** the email is sent again without a reply-to address, so the submission is not lost

### Requirement: Content of the email

The body SHALL list every field of the form in the order the fields appear, one per paragraph, as the field's label followed by a colon and the submitted value. Fields without a label SHALL use the field's name. For choice fields the selected options' texts SHALL be used, and several selected options SHALL be separated by commas.

#### Scenario: Text field

- **WHEN** the field labelled "Name" was answered "Kari Nordmann"
- **THEN** the body contains the paragraph `Name: Kari Nordmann`

#### Scenario: Checkboxes with two selected options

- **WHEN** the visitor selected the options with the texts "Email" and "Phone" in a field labelled "Contact me by"
- **THEN** the body contains `Contact me by: Email, Phone`

#### Scenario: Hidden field

- **WHEN** the form has a hidden field named `source` with the value `footer`
- **THEN** the body contains `source: footer`

#### Scenario: Field left empty

- **WHEN** an optional field was left empty
- **THEN** the body contains the field's label followed by a colon and no value

### Requirement: Missing configuration

If the sender or the receiver address is not configured when a submission is handled, the application SHALL NOT send an email and SHALL fail with an error naming the missing setting. The error SHALL be logged, and the user SHALL see the general failure message, with their answers kept.

#### Scenario: Receiver address missing

- **WHEN** an email form is submitted on a site with no receiver address
- **THEN** no email is sent and an error naming `formSubmissionReceiverEmail` is raised

#### Scenario: Sender address missing

- **WHEN** an email form is submitted on a site with no sender address
- **THEN** no email is sent and an error naming `formSubmissionSenderEmail` is raised

#### Scenario: User sees the failure

- **WHEN** an email form is submitted on a site with a setting missing
- **THEN** the user stays on the submitting page with the general failure message and their answers kept, and no submission event is emitted

### Requirement: One email per submission in a cluster

In a cluster, a submission SHALL be handled only in the request that submitted it, on the node that received that request, so that exactly one email is sent per submission. The application SHALL NOT send the email from a listener for the submission event.

#### Scenario: Submission in a cluster of three nodes

- **WHEN** an email form is submitted on one node of a three-node cluster
- **THEN** one email is sent

#### Scenario: Submission event after the email

- **WHEN** an email form is submitted and the submission event is emitted
- **THEN** no further email is sent because of the event

### Requirement: Email that cannot be sent

When the mail server refuses the email (after retrying without the reply-to address, when it had one), the submission SHALL fail: the user SHALL see a localized message saying the form could not be sent, their answers SHALL be kept, and no submission event SHALL be emitted.

#### Scenario: Mail server refuses the email

- **WHEN** an email form is submitted and the mail service refuses the email with and without the reply-to address
- **THEN** the submitting page is shown again with the "could not be sent" message, and the answers are kept

#### Scenario: Only the reply-to address is refused

- **WHEN** the mail service refuses the email with the submitter's address as reply-to, but accepts it without
- **THEN** the email is sent without reply-to and the submission succeeds
