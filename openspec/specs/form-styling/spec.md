# form-styling Specification

## Purpose

Defines how forms get their look: the markup is built from Designsystemet (https://designsystemet.no) components, the forms application ships only a small default stylesheet of its own, and the site configuration decides whether that stylesheet is included.

## Requirements

### Requirement: Designsystemet components

Everything the forms application renders for visitors SHALL be built from Designsystemet components, using Designsystemet's CSS class names and data attributes. The application SHALL NOT define its own visual design for buttons, links, headings, fields, labels, inputs, fieldsets, tags, validation messages, lists or the error summary.

#### Scenario: Text field

- **WHEN** an input field is rendered
- **THEN** it is a `ds-field` containing a `ds-label` and a `ds-input`

#### Scenario: Group of checkboxes or radio buttons

- **WHEN** a checkboxes or radio buttons field is rendered
- **THEN** it is a `ds-fieldset` whose legend is a `ds-label` and whose options are `ds-field` elements

#### Scenario: Buttons and links

- **WHEN** a submit button or a back link is rendered
- **THEN** the button has the class `ds-button` and the link has the class `ds-link`

#### Scenario: Validation error on a field

- **WHEN** a field has a validation error
- **THEN** the message is rendered as a `ds-validation-message`

#### Scenario: New markup is added

- **WHEN** a new element is added to a form page
- **THEN** it uses the matching Designsystemet component when one exists

### Requirement: Designsystemet variants through data attributes

Variants of a component (size, colour, weight) SHALL be expressed with Designsystemet's `data-*` attributes, not with classes or styles of the application's own.

#### Scenario: Page title

- **WHEN** a form page title is rendered as an `h2`
- **THEN** it is a `ds-heading` with `data-size="md"`

#### Scenario: Optional marker

- **WHEN** a field that is not required is rendered
- **THEN** its label contains a `ds-tag` with `data-size="sm"`

### Requirement: Error summary component

The error summary SHALL be rendered as Designsystemet's `ds-error-summary` element containing a heading, the message when there is one, and a `ds-list` of the errors, linked when they are on visible fields of the form. The form view SHALL load Designsystemet's web component for `ds-error-summary` on the page, and only that component. Loading it SHALL NOT conflict with a site that loads Designsystemet's web components itself. The summary SHALL remain usable when scripts are not run.

#### Scenario: Page with validation errors

- **WHEN** a form page is shown with validation errors
- **THEN** a `ds-error-summary` lists one link per error, each pointing to the failing field

#### Scenario: Message without a link

- **WHEN** the submitting page is shown again with a message from the integration's `post`
- **THEN** the `ds-error-summary` shows the message as text, before the list

#### Scenario: Site already loads Designsystemet's web components

- **WHEN** the site's own scripts have already registered `ds-error-summary`
- **THEN** the form view's script does not register it again and causes no error

#### Scenario: Scripts disabled

- **WHEN** the browser does not run scripts
- **THEN** the summary is still shown as a heading, the message if any, and the list of errors with their links

### Requirement: Designsystemet styles come from the site

The forms application SHALL NOT include Designsystemet's own stylesheet or theme on the page. The site, or another application on the site, SHALL supply CSS based on Designsystemet, including a theme with its design tokens, for the forms to be styled. This holds whether or not "Include default styles" is checked.

#### Scenario: Site supplies Designsystemet

- **WHEN** the site loads Designsystemet's stylesheet and a theme
- **THEN** the forms take their look from that theme

#### Scenario: Site supplies no Designsystemet CSS

- **WHEN** nothing on the site loads CSS for the Designsystemet class names
- **THEN** the form controls are rendered with the browser's default look

### Requirement: Include default styles setting

The site configuration SHALL have a checkbox `includeStyles` ("Include default styles"), checked by default. When it is checked, the form view SHALL include the application's default stylesheet. When it is unchecked, the default stylesheet SHALL NOT be included, and the site or another application is responsible for the forms' layout in addition to the Designsystemet styles.

#### Scenario: Setting checked

- **WHEN** `includeStyles` is checked
- **THEN** the application's default stylesheet is added to the page

#### Scenario: Setting unchecked

- **WHEN** `includeStyles` is unchecked
- **THEN** the default stylesheet is not added and the forms rely entirely on CSS from elsewhere

#### Scenario: Setting never saved

- **WHEN** the site configuration has no value for `includeStyles`
- **THEN** the default stylesheet is included

### Requirement: Content of the default stylesheet

The default stylesheet SHALL contain layout only: the spacing between the elements of a form page and the layout of the review page's list of answers. It SHALL take its sizes from Designsystemet's design tokens (`--ds-size-*`). It SHALL NOT restyle Designsystemet components.

#### Scenario: Form page with default styles

- **WHEN** the default stylesheet is included
- **THEN** the fields of a form page are stacked with even spacing and the buttons and links are left-aligned

#### Scenario: Review page with default styles

- **WHEN** the default stylesheet is included and the review page is shown
- **THEN** each question and its answer are laid out side by side in two columns

### Requirement: Styles that do not depend on the setting

Styles that are needed for the forms to work SHALL be included regardless of `includeStyles`. The stylesheet for editor alerts SHALL be included outside live mode. The styles that hide the honeypot field are specified in `honeypot`.

#### Scenario: Editor alerts in preview

- **WHEN** a form is shown in preview or edit mode and `includeStyles` is unchecked
- **THEN** the stylesheet for the editor alerts is included

#### Scenario: Live mode

- **WHEN** a form is shown in live mode
- **THEN** the stylesheet for the editor alerts is not included

### Requirement: Styling hooks

The form view SHALL expose stable class names of its own for layout that Designsystemet does not cover, so a site can style the forms without the default stylesheet: `forms` on the form view's root element, `form-view--review` and `form-view--review-section` on the review page, `form-view--success` on the success page, and `forms--edit-link` on the preview's edit links. The form picker view SHALL have `forms` and `forms-picker-view` on its root element.

#### Scenario: Site styles the review page itself

- **WHEN** `includeStyles` is unchecked and the site has CSS for `.form-view--review`
- **THEN** the review page is laid out by the site's CSS

#### Scenario: Site styles the form picker itself

- **WHEN** `includeStyles` is unchecked and the site has CSS for `.forms-picker-view`
- **THEN** the form picker is laid out by the site's CSS
