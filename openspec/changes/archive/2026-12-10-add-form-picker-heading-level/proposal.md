# Proposal

## Why

The `form-view` part lets the editor choose whether its page titles are `h1` or `h2` ("Heading level of page titles"), so the form can be the main heading of the web page or sit under another one. The `form-picker-view` part always renders its title as an `h2`. When a form picker is the main content of a page, such as a page whose only part is the form picker, the page has no `h1`, or the editor has to add a separate heading above it. The two parts should give the editor the same choice.

## What Changes

- The `form-picker-view` part gets a setting, "Heading level of the title", with the options h1 and h2, defaulting to h2, like `form-view`'s setting.
- The title of the first form picker shown is rendered at the chosen level, with the same sizes as `form-view`'s page titles: Designsystemet's `xl` for h1 and `md` for h2.
- A part saved before the setting existed keeps its `h2` title.
- Nested form pickers have no title, and the chosen form's first page is shown without its title, so nothing else changes level.
- The setting's label, help text and options are localized in every language the app has.

## Capabilities

### New Capabilities

(none)

### Modified Capabilities

- `form-picker-view`: "Title and text of the first form picker" renders the title at the chosen level instead of always `h2`; new requirements for the setting and for the title's size; "Names shown to editors" covers the new setting.

## Impact

- `cms/parts/form-picker-view/form-picker-view.yaml`: the new `headingLevel` radio button setting.
- `cms/parts/form-picker-view/form-picker-view.ts` and `form-picker-view.freemarker.ts`: the level is read from the part config, with the same expression as `form-view.ts`, and passed to the template as `headingLevelInt` beside `picker`. `form-view` is not changed.
- `cms/parts/form-picker-view/form-picker-view.ftlh`: the title's element and `data-size` follow the level.
- `form-picker-view.stories.ts`: a story with an `h1` title.
- `i18n/phrases*.properties` (six files): the setting's texts.
- Existing parts and their stored config are unchanged; no migration.
- Guillotine is not affected: a headless frontend decides its own heading levels.
