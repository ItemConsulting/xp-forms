# Spec Delta

## ADDED Requirements

### Requirement: Heading level of the title

The part SHALL have a setting, "Heading level of the title", with the options h1 and h2, defaulting to h2. The title of the first form picker shown SHALL be rendered as a heading of the chosen level. A part saved before the setting existed SHALL use h2.

#### Scenario: Default

- **WHEN** the setting is not changed and the form picker has a title
- **THEN** the title is an `h2` heading

#### Scenario: Form picker is the main content of the web page

- **WHEN** the setting is h1 and the form picker has a title
- **THEN** the title is an `h1` heading

#### Scenario: Part saved before the setting existed

- **WHEN** a part whose stored config has no heading level is shown, and its form picker has a title
- **THEN** the title is an `h2` heading

#### Scenario: Language with other numerals

- **WHEN** the language of the page the part is on writes numbers with other numerals, such as Arabic, and the level is 2
- **THEN** the title is still an `h2` element

### Requirement: Size of the title

The title of the first form picker SHALL have a visual size that follows the chosen heading level, the same as the page titles of the `form-view` part: Designsystemet's heading size `xl` for h1 and `md` for h2.

#### Scenario: h2 title

- **WHEN** the setting is h2
- **THEN** the title is a `ds-heading` element with `data-size="md"`

#### Scenario: h1 title

- **WHEN** the setting is h1
- **THEN** the title is a `ds-heading` element with `data-size="xl"`

## MODIFIED Requirements

### Requirement: Title and text of the first form picker

The first form picker shown SHALL show its title as a heading of the level chosen in "Heading level of the title" and its text above its options. When the form picker is the content the part is placed on and it has no title, its display name SHALL be the title. When there is neither a title nor a text, no empty title area SHALL be rendered.

#### Scenario: Title and text

- **WHEN** the shown form picker has a title and a text, and the heading level is not changed
- **THEN** the title is shown as an `h2` heading, followed by the text, above the radio buttons

#### Scenario: Part on a form picker without a title

- **WHEN** the part shows the form picker it is placed on, and that form picker has no title
- **THEN** the form picker's display name is shown as the heading

#### Scenario: Neither title nor text

- **WHEN** a form picker chosen in the part's setting has neither a title nor a text
- **THEN** the radio buttons are the first thing the part shows

### Requirement: Names shown to editors

The part's display name, description, the labels, help texts and options of its settings, and the default label and button text shown to visitors, SHALL be localized in English, Norwegian, Danish, Finnish and Swedish.

#### Scenario: Visitor on a Swedish site

- **WHEN** a form picker without a label is shown on a site in Swedish
- **THEN** the legend is "Välj formulär" and the button is "Välj"

#### Scenario: Editor in Norwegian

- **WHEN** an editor whose Content Studio is in Norwegian opens the part's settings
- **THEN** the heading level setting, its help text and its options are shown in Norwegian
