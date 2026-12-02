# honeypot Specification

## Purpose

The honeypot is the default spam prevention mechanism: a field that people cannot see and bots tend to fill in. This spec defines the field, how a post is verified with it, and how a rejected post is answered. How a site chooses its mechanism, and what a rejected post leaves unchanged, is specified in `spam-prevention`.

## Requirements

### Requirement: Honeypot field

With the honeypot mechanism, each protected page SHALL contain an extra text field that visitors cannot see or reach with the keyboard or a screen reader, and that browsers do not autofill. Its name SHALL be configurable in the site configuration and SHALL default to `website`. A post SHALL pass verification only when this field is empty.

#### Scenario: Visitor submits a page

- **WHEN** a visitor, who cannot see the field, posts a page
- **THEN** the field is empty and the post passes verification

#### Scenario: Bot fills in every field

- **WHEN** a post has a value in the honeypot field
- **THEN** the post fails verification

#### Scenario: Custom field name

- **WHEN** the honeypot field name is set to `company_url`
- **THEN** the extra field is named `company_url` and that field is the one checked

### Requirement: Silent rejection

A post rejected by the honeypot SHALL get the same page back without any error message, so that a bot is not told why it was rejected.

#### Scenario: Bot is rejected

- **WHEN** a post is rejected by the honeypot
- **THEN** the page is shown again with no error message

### Requirement: Hidden without default styles

The styles that hide the honeypot field SHALL be included whenever the honeypot mechanism is in use, regardless of the "Include default styles" setting.

#### Scenario: Default styles turned off

- **WHEN** honeypot is selected and "Include default styles" is unchecked
- **THEN** the honeypot field is still hidden from visitors

### Requirement: Used when nothing is selected

A site whose saved configuration has no mechanism selected, because it was saved before spam prevention became mandatory, SHALL be protected by the honeypot with the default field name.

#### Scenario: Configuration from an earlier version

- **WHEN** a form is shown on a site whose saved configuration has no mechanism selected
- **THEN** the honeypot field is rendered and posts are verified with it
