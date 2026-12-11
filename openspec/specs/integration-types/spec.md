# integration-types Specification

## Purpose

The npm package `@item-enonic-types/lib-forms` gives applications that provide a form integration the TypeScript types of the integration contract, so their compiler checks the definition they register and the submission event they handle.

## Requirements

### Requirement: Types-only package

The package `@item-enonic-types/lib-forms` SHALL contain only TypeScript type declarations. Importing its types SHALL add no code to an integration's compiled application, and the package SHALL have no runtime dependencies.

#### Scenario: Type import is erased

- **WHEN** an integration's `forms/forms.ts` has `import type { FormExtension } from "@item-enonic-types/lib-forms"` and is compiled
- **THEN** the compiled `forms/forms.js` contains no import or require of the package

#### Scenario: Package contents

- **WHEN** the published package is unpacked
- **THEN** it contains declaration files, `package.json`, `README.md` and `LICENSE`, and no JavaScript files

### Requirement: Typing the integration definition

The package SHALL export a type for the `extensions` function, taking the request and returning one integration definition or an array of them, and a type for the definition with a required `id` and `displayName` and an optional `description`, `jsonSchema`, `values` function, `post` function and `review` function. It SHALL also export the types of `post`'s request and response, and of `review`'s input and rows.

#### Scenario: Valid definition compiles

- **WHEN** an integration's `extensions` returns `{ id: "email", displayName: "Email", values: () => ({ name: "Ola" }) }` typed with the package
- **THEN** it compiles

#### Scenario: Missing display name

- **WHEN** a definition typed with the package has an `id` but no `displayName`
- **THEN** it does not compile

#### Scenario: Misspelled member

- **WHEN** a definition annotated with the package's definition type (a typed constant, or `satisfies`) has a member `value` instead of `values`
- **THEN** it does not compile

#### Scenario: Several definitions

- **WHEN** an `extensions` function typed with the package returns an array of two definitions
- **THEN** it compiles

#### Scenario: Submit hook typed with the package

- **WHEN** a definition typed with the package has a `post` that reads `req.params.email` and `req.form.formId` and returns `{ status: 400, body: { errors: { email: ["taken"] } } }`
- **THEN** it compiles

#### Scenario: Hook response with no known member

- **WHEN** a `post` typed with the package returns `{ stauts: 400 }`, which has none of the response's members
- **THEN** it does not compile

#### Scenario: Review function typed with the package

- **WHEN** a definition typed with the package has a `review` that returns `input.rows` with one row relabelled
- **THEN** it compiles

#### Scenario: Combined row without raw values

- **WHEN** a `review` typed with the package returns a row with only `section`, `label` and `texts`
- **THEN** it compiles

#### Scenario: Returned row without a label

- **WHEN** a `review` typed with the package returns a row with `section` and `texts` but no `label`
- **THEN** it does not compile

### Requirement: Typing the reference schema

The package SHALL export the type of the reference schema: a JSON Schema draft 2020-12 object schema with only `$schema`, `type`, `properties` and `required`, whose properties are strings (`minLength`, `maxLength`, `pattern`) or arrays with `items` of type `string` (`minItems`, `maxItems`), plus the annotations `title` and `description`. A schema using a keyword outside that set SHALL NOT compile.

#### Scenario: Schema of the email integration

- **WHEN** the schema of the built-in email integration (a `title`, `name` with `minLength: 3`, `email` and `subject`, each with a `description`, all required) is typed with the package
- **THEN** it compiles

#### Scenario: Unsupported keyword

- **WHEN** a property in a schema typed with the package uses `format: "email"`
- **THEN** it does not compile

#### Scenario: Keyword the reference check ignores

- **WHEN** a property in a schema typed with the package uses `errorMessages` or `enum`
- **THEN** it does not compile

#### Scenario: Wrong schema dialect

- **WHEN** a schema typed with the package has `$schema` set to the draft-07 URL
- **THEN** it does not compile

### Requirement: Typing the submission event

The package SHALL export the type of the submission event's data: submission id, site id, form id, branch, user key, the integration, the field definitions and the submitted values. The type of the submitted values SHALL be a parameter, so an integration can name the fields it expects. `post`'s request type SHALL carry the submission id in `form.submissionId`. In both, the submission id SHALL be optional, since older versions of the forms application do not send it.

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

### Requirement: Single source of truth

The forms application SHALL use the package's types for the integration definition, the reference schema and the submission event, and SHALL NOT declare its own copies of them. Where the application works with a richer type internally, that type SHALL be checked at compile time to be assignable to the package's type.

#### Scenario: Member added to the definition

- **WHEN** a member is added to the integration definition in the package
- **THEN** the forms application sees the new member without any change to its own type declarations

#### Scenario: App's event data drifts from the package

- **WHEN** the forms application changes the data it sends in the submission event so that it no longer matches the package's event type
- **THEN** the application's type check fails

### Requirement: Released with the application

The package SHALL be released from this repository together with the forms application and SHALL always have the same version as the application, prereleases included. It SHALL be published publicly on npm.

#### Scenario: Stable release

- **WHEN** the forms application is released as `1.0.0`
- **THEN** `@item-enonic-types/lib-forms@1.0.0` is published on npm

#### Scenario: Beta release from the prerelease branch

- **WHEN** the forms application is released as `1.0.0-beta.2` from `next`
- **THEN** `@item-enonic-types/lib-forms@1.0.0-beta.2` is published on npm under the `beta` dist-tag, and `latest` is unchanged

#### Scenario: Change that touches only the application

- **WHEN** a release contains changes to the application only
- **THEN** the package is still published with the new version
