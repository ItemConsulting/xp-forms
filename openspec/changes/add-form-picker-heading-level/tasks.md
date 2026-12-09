# Tasks

## 0. Setup

- [ ] 0.1 Before deploying task 2.1, in a sandbox running the app as it is, place the `form-picker-view` part on a page with a form picker that has a title, and save it, for the check in task 2.2 of a part saved before this change. Verified by the part's stored config having no `headingLevel`.

## 1. Shared parser

- [ ] 1.1 Add a pure `toHeadingLevel(value?: string): HeadingLevel` to a `lib/forms/` module that imports no XP library (1 for `"1"`, 2 otherwise), and use it in `form-view.ts` in place of `part.config.headingLevel === "1" ? 1 : 2` (design.md "One parser for the stored value"). Verified by unit tests in `src/test/` for `"1"`, `"2"`, `undefined` and an unexpected value, and by `npm test` and `npm run check` passing.

## 2. Setting and rendering

- [ ] 2.1 Add the `headingLevel` RadioButton setting to `cms/parts/form-picker-view/form-picker-view.yaml`, after `formPicker`: label "Heading level of the title", help text "Use h1 when the form picker's title is the main heading of the web page. Otherwise use h2.", options `1` (h1) and `2` (h2), `occurrences` 1–1, default `"2"`, with the i18n keys `part.formPickerView.headingLevel`, `part.formPickerView.headingLevelHelpText`, `part.formPickerView.headingLevel.h1` and `part.formPickerView.headingLevel.h2`. Add the four keys to all six `i18n/phrases*.properties` files, worded like the `part.formView.headingLevel*` texts in each language. Verified by `./gradlew build` passing (it regenerates the part's config type from the YAML) and, in a sandbox, the setting showing in Content Studio in English and Norwegian with h2 selected for a new part.
- [ ] 2.2 Add `headingLevel: HeadingLevel` to `FreemarkerParams` in `form-picker-view.freemarker.ts`, pass `toHeadingLevel(part.config.headingLevel)` from `form-picker-view.ts`, and render the title in `form-picker-view.ftlh` as `<h${headingLevel?c} class="ds-heading" data-size="${(headingLevel == 1)?then("xl", "md")}">` (design.md "The level is a template parameter" and "Same markup as `form-view`"). Verified by `npm run check` passing, `headingLevel` added to the args of every existing story in `form-picker-view.stories.ts` (FreeMarker fails on an undefined `headingLevel`, and `npm run check` does not type-check stories), Storybook stories for the title at level 2 (`h2`, `data-size="md"`) and level 1 (`h1`, `data-size="xl"`), and, in a sandbox, the part from task 0.1 still rendering its title as `h2`, and, with the part on a page whose language is Arabic (FreeMarker takes its locale from the page being rendered), an `h2` element at level 2 (scenario "Language with other numerals").

## 3. Integration check

- [ ] 3.1 In a sandbox, place the part on a page with a form picker that has a title, set the heading level to h1, and confirm the title is an `h1` with `data-size="xl"`, that a nested form picker and the chosen form's first page show no extra heading, and that switching back to h2 renders an `h2` with `data-size="md"`. Verified in the browser.
- [ ] 3.2 Since the form picker part has not been released (it is in the pending `.changeset/form-picker.md`, not in `CHANGELOG.md`), add a sentence about the "Heading level of the title" setting to that changeset instead of a new one; if it has been released by then, add a new minor changeset. Then run `npm run check`, `npm test`, `./gradlew build` and `openspec validate add-form-picker-heading-level --strict`. Verified by all passing.

## Workflow follow-up

- Archive after review; the delta adds "Heading level of the title" and "Size of the title" to `form-picker-view` and modifies "Title and text of the first form picker" and "Names shown to editors".
