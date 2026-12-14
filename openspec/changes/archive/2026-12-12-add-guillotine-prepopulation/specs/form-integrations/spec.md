# Spec Delta

## MODIFIED Requirements

### Requirement: Prepopulating fields

An integration's `values` function SHALL return an object mapping field names to values. The forms application SHALL use these as the initial values of the matching fields for forms using the integration, both in the `form-view` part and in the `prepopulatedValues` a form has in Guillotine. Values the user has entered SHALL take precedence over prepopulated values.

#### Scenario: Logged-in user opens an email form

- **WHEN** a logged-in user opens a form using the email integration
- **THEN** the `name` and `email` fields are filled in with the user's display name and email

#### Scenario: User overrides a prepopulated value

- **WHEN** the user changes a prepopulated value and submits the page
- **THEN** the user's value is kept

#### Scenario: Headless frontend reads the values

- **WHEN** a headless frontend queries a form that uses the email integration through Guillotine, with the identity of a logged-in user
- **THEN** the form's `prepopulatedValues` has the user's display name and email as `name` and `email`

#### Scenario: values() throws

- **WHEN** an integration's `values()` throws while a form using it is shown by the `form-view` part
- **THEN** the form is shown without prepopulated values, and the error is logged with the integration's id and the form's id

### Requirement: Form context of the integration's functions

Every function of an integration definition (`extensions`, `values`, `post` and any later member function) SHALL run with the form as the current content and its nearest site as the current site, so that `getContent()`, `getSite()` and `getSiteConfig()` return the form, its site and the application's configuration there, wherever the form is shown or submitted. Without a saved form the user can read, or without a site, the request's content or site SHALL stay.

#### Scenario: Submit hook reads the form

- **WHEN** an integration's `post` calls `getContent()` while a form is submitted on the form's page, in a form picker or through the headless submit API
- **THEN** it gets the form content, with the form's id

#### Scenario: Prepopulation reads the form

- **WHEN** an integration's `values()` calls `getContent()` and `getSiteConfig()` while a form is shown in a form picker
- **THEN** it gets the form content and its own configuration on the form's site, not the picker's page

#### Scenario: Form check on save

- **WHEN** an editor saves a form that names an integration, and its `extensions` calls `getContent()` while the form is checked
- **THEN** it gets the form as stored before this save, without the editor's unsaved changes

#### Scenario: Prepopulation through Guillotine

- **WHEN** an integration's `values()` calls `getContent()` and `getSiteConfig()` while a frontend queries the form through Guillotine, which is served outside any site
- **THEN** it gets the form content and its own configuration on the form's site
