# Spec Delta

## MODIFIED Requirements

### Requirement: Typing the submission event

The package SHALL export the type of the submission event's data: submission id, site id, form id, branch, user key, the integration, the field definitions and the submitted values. The submission id SHALL be optional in the type, so listeners also compile against events from older versions. The type of the submitted values SHALL be a parameter, so an integration can name the fields it expects. `post`'s request type SHALL carry the submission id too, in `form.submissionId`, also optional, since a forms application with the submit hook but without submission ids calls `post` without it.

#### Scenario: Listener typed with the package

- **WHEN** an integration's listener for `custom.form.submit` types its event data with the package and reads `data.values.email`, `data.formId` and `data.fields[0].name`
- **THEN** it compiles

#### Scenario: Integration names its fields

- **WHEN** the event data is typed with values `{ email: string; subject: string }` and the listener reads `data.values.phone`
- **THEN** it does not compile

#### Scenario: Submit hook reads the submission id

- **WHEN** a `post` typed with the package passes `req.form.submissionId` to a function that takes a `string`
- **THEN** it does not compile until `post` handles the case where it is missing

#### Scenario: Listener reads the submission id

- **WHEN** a listener typed with the package passes `data.submissionId` to a function that takes a `string`
- **THEN** it does not compile until the listener handles the case where it is missing
