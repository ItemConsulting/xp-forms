# xp-forms

## Code style: functional patterns

Server code (controllers and `lib/`) is written as data transformation pipelines.
`src/main/resources/site/parts/form-picker-view/form-picker-view.ts` is the reference example.

- **The controller function gathers, then delegates.** The exported handler (`all`, `get`, `post`) reads what it
  needs (content, component, site config, request params, localized texts), passes it to other functions, and
  builds the response. It holds no transformation logic of its own.
- **No nested functions.** Don't declare functions inside the handler or close over its variables. Use top-level
  functions that get everything they need as parameters. Short inline callbacks to `map`, `filter` and `reduce`
  are fine.
- **Keep reading and transforming apart.** Functions that call XP (`getContentByKey`, `processHtml`,
  `renderFormView`, …) are kept few and are separate from the pure functions that reshape data. Look content up
  once, and pass the values on.
- **Localize in the template, not in TypeScript.** Don't call `localize` from `/lib/xp/i18n` in controllers. Make
  the string optional in the template's params, and fall back to the phrase in FreeMarker with `!`:
  `${level.label!portal.localize("part.formPickerView.label")}`.
  The exception is responses that are not rendered with FreeMarker, such as JSON answers from the APIs in `apis/`
  and messages an integration returns from `post`: there is no template to fall back in, so call `localize` with
  the form's locale where the response is built.
- **One job per function.** Split steps like "resolve what the user chose", "render the form" and "build the
  template data" into separate functions, with a named type for the data passed between them.
- **Don't mutate.** Return new objects and arrays (`{ ...level, next }`, `concat`, `map`, `filter`, `reduce`)
  instead of assigning to properties or pushing to arrays after creation. Use `const`.
- **Prefer flat data, and nest last.** Work on flat lists through the pipeline, and convert to the nested shape a
  template needs in the final step.
- **Name transforms after their result:** `toPickerLevel`, `toPickerOptions`, `getFormParams`.
- **Recursion over loops with state**, when walking a structure. Pass the depth or accumulator as a parameter.

The server runs on Nashorn (ES5), so stick to ES5 runtime APIs in these pipelines: no `Object.assign`, `Promise`,
`Array.prototype.find` or `flatMap`. Use the helpers in `/lib/forms/arrays` (`find`, `first`, `forceArray`).

## Agent skills

### Issue tracker

Issues are tracked in GitHub Issues for `ItemConsulting/xp-forms`, using the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

Uses the five default triage labels (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`). See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.
