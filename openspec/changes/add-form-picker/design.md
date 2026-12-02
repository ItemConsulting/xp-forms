# Design

## Context

The `form-view` part renders a `form` content one page at a time. The `page` query parameter selects the page, answers are saved per session between pages, and Turbo replaces the form's own `turbo-frame` on each submit. Sites that use the app load Turbo themselves. The server runs on Enonic XP's ES5 script engine (Nashorn), so server code can't use `Object.assign`, `Promise` or similar ES2015+ runtime APIs.

Most of this is already implemented on the `form-picker-part` branch. This document records the decisions behind it, so the remaining tasks and later changes follow the same approach.

## Goals / Non-Goals

**Goals:**

- Reuse the form view's rendering, validation, spam prevention and storage for the chosen form's first page, without a second implementation.
- Keep the whole path of choices in the URL, so it works without JavaScript, survives reloads and can be shared.
- With Turbo, update only what is below the question the visitor changed.

**Non-Goals:**

- Showing more than the first page of a form inside the picker. Later pages stay on the form's own content.
- Conditional logic inside a form (branching between pages). The picker only chooses which form to open.
- Changing how sites supply Designsystemet's CSS.

## Decisions

### Render the first page with the form view's own code

`form-view.ts` exposes `renderFormView()`, which takes the form content, the part, the request params and an `embedded` flag. `all()` in `form-view` and the picker both call it. With `embedded`:

- the current page is always 1;
- the page is rendered without title and text, with `data-turbo-frame="_top"`;
- the editor alerts (integration schema check) are left out.

A valid page 1 then redirects (303) to page 2 of the form's content, which Turbo follows as a full navigation because of `_top`.

*Alternative:* render page 1 from a separate template in the picker. That would duplicate validation, spam prevention and saving, and they would drift apart.

### Choices as GET parameters, one per level

Each level is a `<form method="get">` with the radio buttons, plus hidden inputs with the choices of the levels above it. The parameter is `_form` at level 0 and `_form-<depth>` below. Because only the levels above are sent, changing a choice clears every level below it, with no extra code.

Before the remaining params are passed to the form view, parameters that match `^form(-\d+)?$` are removed from them.

*Alternative:* keep the choices in the session store. That needs POST and JavaScript-free fallbacks, and the result can't be shared or restored with the back button.

### Option values from the option text

The value of an option is `sanitize(text)` (for example "Resident parking" → `resident-parking`), which gives readable URLs. The value is matched against the options of that level only, and the content is loaded from the matched option's `contentId`, never from the URL. So a URL can't open content the picker doesn't offer.

*Alternative:* use the content id as the value. That is stable when the text changes, but the URL is unreadable and reveals ids.

### One turbo-frame per level

Each level renders its form, then a `turbo-frame` (`<partId>-picker-frame[-<depth>]`) holding what is below it: the next level, or the form view's HTML. The level's GET form targets its own frame, with `data-turbo-action="advance"` so the URL is updated. The radio buttons the visitor uses are outside the frame that is replaced, so they keep focus. The frames are `display: contents`, so every level lines up in one flex column with the form fields' spacing.

### Picker data in a content type, and the part only points to it

Nested pickers must be content anyway, so the root picker is content too. The part has a single ContentSelector, and uses the content it's placed on when that is a form picker. The same picker can be reused on several pages and edited in one place.

The content type defines its fields inline. It doesn't use a mixin, since nothing else shares them now that the part doesn't.

### Controller as a data pipeline

`form-picker-view.ts` follows the patterns in `CLAUDE.md`:

- `all()` gathers content, component, site config and params;
- `resolvePickerChain()` walks the choices into a flat list of pickers plus the chosen form;
- `renderFormView()` renders the form;
- `toPickerLevel()` nests the list into the shape the template needs.

There are no nested functions and no mutation after creation. The template localizes default texts with `portal.localize` and the `!` fallback, instead of calling `localize` in TypeScript.

### Any error gives status 400

The form view's status is 400 whenever there are errors, including a Turnstile rejection, not only validation issues. Turbo refuses to render a form response with status 200 and shows "Form responses must redirect to another location" instead.

XP ignores the status of a part's response, so the parts also set the `x-status` header, and the app's `redirect` response processor sets the page's status from it, as it does with `x-redirect` for redirects.

### Turnstile takes no space unless interactive

The widget is rendered with `appearance: "interaction-only"`. The browser script adds the class `forms-turnstile--interactive` in `before-interactive-callback` and removes it in `after-interactive-callback`. The new stylesheet `cloudflare-turnstile.css` gives the non-interactive widget and the empty status `position: absolute`.

It doesn't use `display: none`, which would stop Turnstile from running and remove the live region. The stylesheet is included whenever Turnstile is used, regardless of `includeStyles`.

### Scripts as modules, and the picker includes every asset itself

Turnstile's and the submit-on-change scripts are loaded with `type="module"`. A module runs once per document even when Turbo re-inserts the tag, which fixes "redeclaration of const FIELD_TURNSTILE_RESPONSE".

Turbo doesn't merge `<head>` contributions when it updates a frame. So the picker's own response includes every script and stylesheet the embedded form view needs (Turnstile, submit-on-change, designsystemet.mjs, form styles), and doesn't rely on the form view's contributions.

### Depth limit

Following nested pickers stops at depth 10 (`MAX_DEPTH`), which is well beyond any realistic decision tree and protects against pickers that point to each other.

## Risks / Trade-offs

- **[Risk]** A form field with the same name as a picker's query param would be stripped from the params given to the embedded form view. → The params are named `_form`, `_form-<n>`. A name made from a label never starts with `_` (XP's `sanitize` replaces it with `-`), so only a field whose name an editor typed as `_form` can clash.
- **[Trade-off]** Changing an option's text changes its URL value, so existing links to that choice stop pre-selecting it. → They still show the picker, so the visitor can choose again. Accept for readable URLs.
- **[Trade-off]** Two options in one picker with texts that sanitize to the same value get their position added to the value (`car-private-3`), so both can be chosen. → Reordering the options changes these values, and old links to them stop pre-selecting. Rare enough to accept.
- **[Risk]** Duplicated asset lists in `form-view.ts` and `form-picker-view.ts` can drift. A fix to the form view's assets on `main` (designsystemet.mjs) was nearly lost in the rebase for this reason. → Both parts use `getFormViewHeadEnd()` from `form-view.ts`; the picker only adds `form-submit-on-change.mjs` to it.
- **[Trade-off]** In Content Studio, a part with no form picker chosen, placed on another content type, renders nothing, so the editor sees an empty part. → Accepted for now. A hint in edit mode would be a separate change, with its own scenario in `form-picker-view`.
- **[Risk]** The picker's controller has no unit tests, only Storybook stories. → The pure transforms (`toPickerOptions`, `getFormParams`, `toHiddenValues`, `toPickerLevel`, `resolvePickerChain` with stubbed content) can be exported and tested with `node --test`.

## Migration Plan

No data migration: the content type and part are new, and the earlier development versions of the part (with options in its own config) were never released. Release as a minor version with the changeset already on the branch. Rollback means removing the part from pages and releasing the previous version; `form-picker` contents are then left unused.
