# Spec Delta

## ADDED Requirements

### Requirement: Email that cannot be sent

When the mail server refuses the email (after retrying without the reply-to address, when it had one), the submission SHALL fail: the user SHALL see a localized message saying the form could not be sent, their answers SHALL be kept, and no submission event SHALL be emitted.

#### Scenario: Mail server refuses the email

- **WHEN** an email form is submitted and the mail service refuses the email with and without the reply-to address
- **THEN** the submitting page is shown again with the "could not be sent" message, and the answers are kept

#### Scenario: Only the reply-to address is refused

- **WHEN** the mail service refuses the email with the submitter's address as reply-to, but accepts it without
- **THEN** the email is sent without reply-to and the submission succeeds

## MODIFIED Requirements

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

### Requirement: One email per submission in a cluster

In a cluster, a submission SHALL be handled only in the request that submitted it, on the node that received that request, so that exactly one email is sent per submission. The application SHALL NOT send the email from a listener for the submission event.

#### Scenario: Submission in a cluster of three nodes

- **WHEN** an email form is submitted on one node of a three-node cluster
- **THEN** one email is sent

#### Scenario: Submission event after the email

- **WHEN** an email form is submitted and the submission event is emitted
- **THEN** no further email is sent because of the event
