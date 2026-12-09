# Design

## Context

`form-view` stores its setting as the string `"1"` or `"2"` in `part.config.headingLevel`. `form-view.ts` turns it into the type `HeadingLevel = 1 | 2` (declared in `form-page-form.freemarker.ts`) with `part.config.headingLevel === "1" ? 1 : 2`, so a part saved before the setting existed gets 2. The templates render `<h${headingLevel?c} class="ds-heading" data-size="${(headingLevel == 1)?then("xl", "md")}">`; `?c` keeps the number ASCII in any locale.

`form-picker-view.ftlh` renders the title in its recursive `renderPicker` macro as a fixed `<h2 class="ds-heading" data-size="md">`. Only the top `PickerLevel` has a title: `toNestedPickerConfig` gives nested form pickers none, and the embedded form's first page is rendered without its title (`embedded: true` in `renderFormView`).

## Goals / Non-Goals

**Goals:**
- The same setting, values, default and rendering as `form-view`, so editors meet one concept.

**Non-Goals:**
- Changing the heading level of anything inside the embedded form. Its first page has no title, and the pages after it are shown by the `form-view` part on the form's own content, with that part's own setting.
- More levels than h1 and h2, or a level per nested form picker.

## Decisions

### One parser for the stored value

A pure `toHeadingLevel(value?: string): HeadingLevel` in a `lib/forms/` module that imports no XP library returns 1 for `"1"` and 2 for anything else, including `undefined`. Both `form-view.ts` and `form-picker-view.ts` use it, replacing the inline expression, so the two parts cannot drift on the default. It is unit-tested under `node --test`.

### The level is a template parameter, not part of `PickerLevel`

`FreemarkerParams` gets `headingLevel: HeadingLevel` beside `picker`, and `renderPicker` reads it. `PickerLevel` describes one form picker and is built recursively by `toPickerLevel`; the level belongs to the part, and only the top level has a title. Putting it on `PickerLevel` would mean threading it through `toPickerLevel` for every level, for a value only one of them uses.

- *Alternative: `headingLevel` on each `PickerLevel`.* Rejected for the reason above.

### Same markup as `form-view`

The title becomes `<h${headingLevel?c} class="ds-heading" data-size="${(headingLevel == 1)?then("xl", "md")}">`, the expression `form-page-form.ftlh` uses, so a picker and a form on the same site look alike at the same level.

### New phrase keys

The setting's texts get their own keys under `part.formPickerView.` (`headingLevel`, `headingLevelHelpText`, `headingLevel.h1`, `headingLevel.h2`), since the label speaks of "the title" rather than "page titles", and the help text of the form picker. The option labels repeat `h1` and `h2`; they are separate keys so a language could label them differently, as `form-view` does.

## Risks / Trade-offs

- **An editor sets h1 on a page that already has an `h1`.** → The help text says when to use h1, as `form-view`'s does; the default stays h2.
- **A form picker without a title gets the setting but shows no heading.** → The setting has no effect then; the help text says it applies to the title.
