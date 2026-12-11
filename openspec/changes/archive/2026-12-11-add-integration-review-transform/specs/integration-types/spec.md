# Spec Delta

## MODIFIED Requirements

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
