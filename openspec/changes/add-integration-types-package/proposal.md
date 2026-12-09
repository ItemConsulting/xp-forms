# Proposal

## Why

An application that provides a form integration writes a `forms/forms.ts` that exports `extensions()`, and listens for the submission event in its `main.ts`. Today the only typed version of that contract is inside this app (`FormExtensions` in `lib/forms/extensions.ts`, `FormEvent` in `lib/forms/submission.ts`), so integration authors copy the README example untyped and find mistakes (a misspelled member, a schema keyword the forms app ignores, the wrong shape of `values`) only at runtime. Publishing the contract as types lets their compiler catch them, and the open changes that add `post` (`add-integration-submit-hook`) and `review` (`add-integration-review-transform`) to the definition, and a submission id to the event (`add-integration-redirect`), make the contract larger and easier to get wrong.

## What Changes

- A new npm package, `@item-enonic-types/lib-forms`, containing only TypeScript types: no runtime code, nothing for XP to load.
- It describes what an integration needs:
  - the `extensions(req)` function and the integration definition it returns (`id`, `displayName`, `description`, `jsonSchema`, `values`);
  - the reference schema (`ReferenceSchema`), limited to the keywords of the "Reference schema" requirement (`$schema`, `type`, `properties`, `required`, `items`, `minLength`, `maxLength`, `pattern`, `minItems`, `maxItems`), plus `title` and `description`;
  - the submission event an integration listens for (`custom.form.submit`): its data, the submitted values, the field definitions and the integration it names.
- The XP app stays at the root; the package lives in `packages/lib-forms`, with its own `package.json` (no npm workspaces, so changesets keeps versioning the app as today).
- The package is the single source of truth for these types: the app imports them from the package instead of declaring its own copies, so the published contract and what the app does cannot drift apart.
- The package is released with the app, with the same version (beta versions from `next` included), through the existing changesets pipeline, and published publicly on npm.
- The README's "Registering a form type" and "Listening for form submissions" examples are typed with the package.
- The request passed to `extensions(req)` gets the `locales` member that `@enonic-types/core`'s `Request` declares, which the app does not send today, so the published type matches what arrives.

## Capabilities

### New Capabilities

- `integration-types`: the published TypeScript types for writing a form integration, what they cover, how they stay in step with the app, and how they are versioned and released.

### Modified Capabilities

None. The behaviour of integrations (`form-integrations`) does not change; only how it is typed.

## Impact

- **New package** `packages/lib-forms` (`package.json`, type sources, README, tsconfig).
- **Root `package.json`**: scripts that check and lint the package too and copy the version into it (publishing is a step in `publish.yml`, not a root script).
- **App sources**: `lib/forms/extensions.ts`, `lib/forms/submission.ts`, `lib/forms/json-schema.ts`, `cms/parts/form-view/form-view.freemarker.ts` and `forms/forms.ts` import the public types from the package; the app's internal types that are richer than the public ones (field definitions with editor properties) are checked to stay compatible with them.
- **Release pipeline**: a script that copies the app's version into the package, a script that publishes it after `changeset publish`, the package's `publishConfig` (public access), and `main.yml`/`publish.yml` (npm publishing with provenance). Tags and GitHub releases stay `v<version>`.
- **Order of the integration changes**: `add-integration-types-package`, `add-integration-submit-hook`, `add-integration-redirect`, `add-integration-review-transform`. This change is applied first, so the later ones add their types to the package: `post`, `FormSubmitRequest` and `FormSubmitResponse` (submit hook), `submissionId` on the event and on `post`'s request (redirect), and `review`, `ReviewRow` and `ReviewInput` (review transform).
- **Dependencies**: the package needs `@enonic-types/core` (for the request type) as a peer dependency, nothing at runtime.
