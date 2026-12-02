# Spec Delta

## MODIFIED Requirements

### Requirement: Styling hooks

The form view SHALL expose stable class names of its own for layout that Designsystemet does not cover, so a site can style the forms without the default stylesheet: `forms` on the form view's root element, `form-view--review` and `form-view--review-section` on the review page, `form-view--success` on the success page, and `forms--edit-link` on the preview's edit links. The form picker view SHALL have `forms` and `forms-picker-view` on its root element.

#### Scenario: Site styles the review page itself

- **WHEN** `includeStyles` is unchecked and the site has CSS for `.form-view--review`
- **THEN** the review page is laid out by the site's CSS

#### Scenario: Site styles the form picker itself

- **WHEN** `includeStyles` is unchecked and the site has CSS for `.forms-picker-view`
- **THEN** the form picker is laid out by the site's CSS
