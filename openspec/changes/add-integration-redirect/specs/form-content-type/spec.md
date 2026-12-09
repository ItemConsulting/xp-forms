# Spec Delta

## ADDED Requirements

### Requirement: Reserved field name

A field named `_submissionId` SHALL be reported as an error to the editor in Content Studio, with a localized message, because the forms application uses that name for the submission id. This SHALL hold for every form, with or without an integration.

#### Scenario: Editor names a field `_submissionId`

- **WHEN** an editor saves a form with a field named `_submissionId`
- **THEN** Content Studio shows an error for that field, saying the name is reserved

#### Scenario: Form without an integration

- **WHEN** a form without an integration has a field named `_submissionId`
- **THEN** the same error is shown
