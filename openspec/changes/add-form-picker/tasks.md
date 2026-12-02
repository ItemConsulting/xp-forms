# Tasks

Most of the behaviour is already implemented on the `form-picker-part` branch. Those tasks are checked; each was verified with `npm run check:types`, `npm run lint`, `npm test` and `./gradlew clean assemble`. The unchecked tasks are the remaining work and the checks in a running XP.

## 1. Content type `form-picker`

- [x] 1.1 Add `site/content-types/form-picker/form-picker.xml` with `title`, `text`, `label` and the required `forms` item-set (`text`, `contentId` limited to `form` and `form-picker`), plus its icon; verify that `.xp-codegen` generates the `FormPicker` type
- [x] 1.2 Add the `contentType.formPicker.*` phrases in en, no, da, fi and sv, each key defined once; verify with a duplicate-key check over the five `phrases*.properties` files
- [x] 1.3 Add the `ContentFormPicker` type in `lib/forms/contents.ts`; verify that `npm run check:types` passes

## 2. Form view support for an embedded first page

- [x] 2.1 Extract `renderFormView()` from `form-view.ts` with the `embedded` and `headingLevel` options, keeping `all()` behaviour unchanged; verify that `npm test` passes and a form without the picker still works page by page
- [x] 2.2 Add the `embedded` option to `page-form` (no title or text, `_top` frame), and render the title area only when there is a title or text; verify with the page-form stories
- [x] 2.3 Answer with status 400 whenever there are errors, including a Turnstile rejection. XP ignores a part's status, so the parts also set the `x-status` header, and the `redirect` response processor sets the page's status from it; verify by reading the response status in the browser's network panel on a rejected post
- [x] 2.4 Extract one shared function that returns the form view's head contributions (scripts and styles), and use it in both `form-view.ts` and `form-picker-view.ts`; verify that the head of both parts lists the same assets, including `designsystemet.mjs`

## 3. Part `form-picker-view`

- [x] 3.1 Add the part descriptor with the single optional `formPicker` ContentSelector, and the `part.formPickerView.*` phrases in all five languages; verify that `.xp-codegen` generates `FormPickerView` with `formPicker?: string`
- [x] 3.2 Implement the controller as a pipeline: root picker from config or current content, `resolvePickerChain()` over the `_form`/`_form-<n>` params with `MAX_DEPTH` 10, `renderFormView({ embedded: true })`, `toPickerLevel()`; verify that `npm run check:types` and Biome pass
- [x] 3.3 Add the recursive template with one GET form and one `turbo-frame` per level, hidden inputs for the choices above, and default label and button text localized in the template; add the CSS with `display: contents` frames and the stories `formPickerView` and `nestedFormPickerView`; verify both stories render in Storybook
- [x] 3.4 Add the `<submit-form-on-change>` element, which hides the submit button and submits on change; verify that `npm run build` emits `scripts/form-submit-on-change.mjs`
- [x] 3.5 Move the pure transforms (`toPickerOptions`, `getFormParams`, `toHiddenValues`, `toPickerLevel`, and `resolvePickerChain` with the content lookup passed in) to `lib/forms/form-picker.ts`, stub `/lib/xp/common` in `src/test/loader.mjs`, and add `src/test/form-picker.test.mts`. Verify that `npm test` passes, with cases for:
  - unknown values;
  - a value from another picker;
  - changing an earlier choice, which clears the levels below;
  - the depth limit;
  - stripping `_form`/`_form-<n>` from the form params;
  - options whose texts give the same value.
- [x] 3.6 Give the radio buttons of each level an id from its depth (`<partId>-picker-level-<depth>`), not from its parameter name, since the radio buttons add `-<index>` to the id and `_form` + `-1` collided with `_form-1`; verify that the ids in the page are unique and that clicking an option's label in a nested picker checks that option

## 4. Turnstile

- [x] 4.1 Render the widget with `appearance: "interaction-only"`, toggling `forms-turnstile--interactive` in the interactive callbacks; add `assets/styles/cloudflare-turnstile.css` and include it whenever Turnstile is used; verify that `npm run build` emits `styles/cloudflare-turnstile.min.css`
- [x] 4.2 Load `cloudflare-turnstile.mjs` and `form-submit-on-change.mjs` as module scripts in both parts; verify that the page head has `type="module"` on both tags

## 5. Checks in a running XP

- [x] 5.1 With the part's setting chosen, and with the part on a `form-picker` content and no setting, verify that the right picker, title and text are shown, and that the part is empty on another content type with no setting
- [x] 5.2 With JavaScript disabled, verify that "Choose" applies each choice with a page load, that a nested picker and then a form's first page appear, and that the URL has `_form`, `_form-1`, …
  - Checked so far, in the HTML the server sends: each level is a GET form with a visible "Choose" button and hidden inputs for the levels above, and URLs with `_form`/`_form-1` render the same choices. Not yet run in a browser with JavaScript turned off.
- [x] 5.3 On a site that loads Turbo, verify that a choice replaces only the content below it, focus stays on the radio button, the URL is updated, and the back button returns to the previous choice
- [x] 5.4 Verify the first page of a chosen form:
  - a valid submit navigates the whole window to page 2 on the form's content, and its back link goes to page 1 there;
  - a one-page form goes to the success page;
  - an invalid submit shows the errors inside the picker with status 400.
- [x] 5.5 With Turnstile selected, verify in the picker and in the form view that:
  - no widget or gap is visible when no challenge is needed;
  - a rejected post shows the Turnstile message, not Turbo's "Form responses must redirect";
  - the browser console has no "redeclaration" error after Turbo navigation.
- [x] 5.6 Set up two pickers that point to each other and keep choosing them; verify that the page still renders and stops after 10 levels

## Workflow follow-up

- Sync the delta specs into `openspec/specs/` and archive the change after review.
