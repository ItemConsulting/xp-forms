# Design

## Context

See proposal.md for why. The facts that shape the approach:

- The contract is spread over the app today:
  - `FormExtensions` and `Integration` in `lib/forms/extensions.ts`, next to the bean calls that use them;
  - `JSONSchema`, `SchemaProperty*`, `ErrorMessages`, `ValidationKeyword`, `ParsedRegExp` and `FormFieldNormalized` in `lib/forms/json-schema.ts` (the schema the app builds for each form page, which `FormExtensions.jsonSchema` also uses today although the reference check reads only part of it: `required`, the property names, `minLength`, `maxLength`, `pattern`, `minItems` and `maxItems`, in `FormChecks.java`), next to the internal helpers `Keywords` (the `json-schema-typed` interface), `Properties` (from the codegen) and `ParsedPattern`. `JSONSchema` picks its keyword types from `json-schema-typed/draft-2020-12`, so a misspelled keyword does not compile. `FormFieldNormalized.properties` comes from the XP codegen types of the form fragments (`/cms/form-fragments`), which only exist inside this app;
  - `FormEvent<Values>` in `lib/forms/submission.ts`, re-exported from `cms/parts/form-view/form-view.ts`; `SubmittedValues` in `form-view.freemarker.ts`.
- `forms/forms.ts` is both the built-in email integration and the reference example; it types `extensions(req: Request)` with `@enonic-types/core`.
- The root `package.json` is the private `xp-forms` package. Gradle runs `npm install`/`npm ci`, `npm run check`, `npm test` and `npm run build` at the root. `tsdown` compiles every `.ts` under `src/main/resources` to its own file; type-only imports are erased.
- Releases: changesets with `privatePackages: { version: true, tag: true }`, so `changeset publish` publishes nothing and only tags `v<version>`. `next` is in pre mode (`beta`). `npm run versioning` copies the root version into `gradle.properties`. CI calls `publish.yml` by `workflow_call` from `main.yml`.
- Other `@item-enonic-types/*` packages (`lib-freemarker`, `lib-cloudflare-turnstile`) are published from their app repos, with `@enonic-types/core` as a peer or regular dependency, and declarations emitted by `tsc --emitDeclarationOnly` into `dist`.

## Goals / Non-Goals

**Goals:**

- One declaration of each public type, in the package, used by the app and by integrations.
- No build step needed to type-check the app against the package locally.
- The release pipeline keeps working for the jar exactly as before, and also publishes the package.

**Non-Goals:**

- Runtime helpers for integrations (no `/lib/forms` XP library, no constants). The package is types only.
- Moving the XP app into a subfolder, or changing the Gradle build layout.
- Exposing the app's internal types (page rendering, validation, Guillotine, template params).
- Typing the editor's field properties (the option sets from the form fragments) in the public field definition.

## Decisions

### Layout: the package in a folder beside the app, without workspaces

The app stays at the root and the package lives in `packages/lib-forms`, with its own `package.json` but no npm workspaces:

```
packages/lib-forms/
  package.json      name @item-enonic-types/lib-forms, types: dist/index.d.ts, files: [dist, README.md, LICENSE]
  src/index.ts      type exports only
  tsconfig.json     declaration emit into dist (`src/**/*.test-d.ts` excluded; dist is git-ignored)
  README.md
  LICENSE
```

The app never resolves the package through `node_modules`: its tsconfigs map the specifier to the package's source (see below). The package has no dependencies of its own to install: `tsc` (which `npm run` finds in the root's `node_modules/.bin`, since it adds the `.bin` folder of every parent directory to the path), `@enonic-types/core` and `json-schema-typed` for its type test resolve from the root's `node_modules`, walking up from `packages/lib-forms`.

- *Alternative: npm workspaces (`"workspaces": ["packages/*"]`).* Rejected: changesets reads the packages of an npm monorepo from the workspace globs only, so the root `xp-forms` package would no longer be versioned, `gradle.properties` would keep the old version, and the pending changesets naming `xp-forms` would point at an unknown package. Nothing here needs the link a workspace gives.

- *Alternative: `apps/xp-forms` + `packages/*`.* Rejected by the user: it moves Gradle, `src`, CI paths and the Enonic CLI's project root for no gain.

### Hand-written types in the package, imported by the app

The public types are written in `packages/lib-forms/src/index.ts` and the app imports them with `import type … from "@item-enonic-types/lib-forms"`. The app's tsconfig maps that specifier to `packages/lib-forms/src/index.ts` in `paths`, so `check:types:server` needs no prior build of `dist`. The package's own `prepack` runs its `build` script, which emits `dist/*.d.ts`; `dist` is git-ignored, so this is what builds it when CI publishes from a clean checkout. `prepack` rather than `prepublishOnly`, because `npm pack` runs it too, so a packed tarball can be checked.

App files after the change:

- `lib/forms/extensions.ts` keeps the bean calls, imports `FormExtensions`, `Integration` and `ReferenceSchema`, and types `FormType.jsonSchema` as `ReferenceSchema`.
- `lib/forms/json-schema.ts` keeps its own `JSONSchema`, `SchemaProperty*`, `ErrorMessages`, `ValidationKeyword` and `ParsedRegExp`: they describe the schema the app builds for its pages (with `enum`, `errorMessages`, `regexp` and more), which is internal, not the contract. It also keeps `FormFieldNormalized` (see below), and `Keywords`, `Properties` and `ParsedPattern` stay internal: `Keywords` is replaced in the package by its own keyword declarations, `Properties` depends on the codegen, and `ParsedPattern` is only used while building the schema.
- `lib/forms/submission.ts` imports `FormEvent` and `SubmittedValues`.
- `cms/parts/form-view/form-view.freemarker.ts` re-exports `SubmittedValue` and `SubmittedValues` from the package, so the files that import them from there stay as they are.
- `forms/forms.ts` types `extensions` with the package's `Extensions` type, as the reference example.

The imports must be type-only, so tsdown erases them and nothing tries to `require` the package inside XP. `biome.json` turns on `style/useImportType` as an error explicitly (rather than relying on the preset), and its `files.includes` is extended to `packages/**/*.ts` (without `dist`), and the `lint` and `format` scripts, which name `src/main/resources` on the command line, get `packages` added, so the package is linted too.

- *Alternative: generate the declarations from the app's sources.* Rejected by the user: the emitted types would drag in codegen paths (`/cms/form-fragments`) and `json-schema-typed`, and anything exported for internal reasons would leak into the contract.
- *Alternative: duplicate the types and compare them in a test.* Rejected by the user: two places to edit.

### What the package exports

```ts
export type Extensions = (req: Request) => FormExtensions | FormExtensions[];
// A function typed with `Extensions` does not reject a misspelled member in the object it returns (TypeScript does
// not check excess properties there), so the READMEs annotate each returned definition with `satisfies FormExtensions`.
export type FormExtensions = { id: string; displayName: string; description?: string; jsonSchema?: ReferenceSchema; values?: () => Record<string, unknown> | undefined };
export type Integration = { id: string; displayName: string; description?: string };   // as named in the event
export type ReferenceSchema, ReferenceProperty;   // see below: ReferenceProperty is a union of a string and an array variant
export type SubmittedValue = string[] | string | undefined;
export type SubmittedValues = Record<string, SubmittedValue>;
export type FormField = { type: FormFieldType; name: string; description?: string; options?: Record<string, string> };
export type FormFieldType = "input" | "textarea" | "select" | "checkboxes" | "radiobuttons" | "hidden";
export type FormEvent<Values extends SubmittedValues = SubmittedValues> = { siteId; formId; branch?; userKey?; integration?: Integration; fields: FormField[]; values: Values };
export type FormSubmitEventType = "custom.form.submit";
```

`Request` comes from `@enonic-types/core`, declared as a peer dependency (`^8.0.0`), following `lib-cloudflare-turnstile`: the integration already has it, and two copies of `Request` would not be assignable to each other. `Request` requires `locales`, which `PortalRequestMapper` does not serialize today, so `req.locales[0]` would compile and throw. The mapper is changed to write `locales` (the request's `getLocales()` as language tags, or only the given locale when it is built with one, matching the `Accept-Language` header it then writes), so the published type holds.

Names follow the app's current names, so the move is an import change, not a rename.

### Richer internal types: `FormFieldNormalized` and the app's integration type

The app's `FormFieldNormalized` carries `properties` typed from the XP codegen, which cannot be published. The package's `FormField` leaves `properties` out. The app keeps `FormFieldNormalized` and adds a compile-time assertion that it is assignable to `FormField`, so a change on either side that breaks the event data fails `check:types:server`. `FormEvent` in the app is the package's type with `fields: FormFieldNormalized[]` passed where it is built, which is allowed because of the assertion. The same holds for every later type that carries field definitions, such as `post`'s `req.form.fields`: the public type says `FormField[]`, and the app passes its `FormFieldNormalized[]`.

The same rule applies to the integration. `IntegrationsMapper` also sends `application`, and `add-integration-redirect` adds `hasPost`; neither is part of the public `Integration`. The app declares its own type for what the mapper returns (`Integration` from the package plus those members), declared as its own object type (not an intersection with the package's type, where a conflicting member would become `never` and still pass) and asserted assignable to the package's `Integration`, and passes it where the event and `post`'s request are built. At runtime the extra members are still sent; the contract does not promise them.

- *Alternative: publish `properties` as `Record<string, unknown>`.* Rejected: the field is still sent at runtime, but promising it in the contract would make the option-set shape of the content type part of the public API.

### Schema keywords without `json-schema-typed`

`ReferenceSchema` is `{ $schema?: "https://json-schema.org/draft/2020-12/schema"; title?; description?; type: "object"; properties: Record<string, ReferenceProperty>; required?: string[] }`. `ReferenceProperty` is a union of a string variant (`type: "string"`, `minLength?`, `maxLength?`, `pattern?`) and an array variant (`type: "array"`, `items: { type: "string" }`, `minItems?`, `maxItems?`), each with `title?` and `description?`, so `minItems` on a string does not compile. It has only the keywords of the main spec's "Reference schema" requirement (of these, the check reads `required`, the property names and the validation keywords; the others describe the schema): `$schema`, `type`, `properties`, `required`, and on a property `type`, `items` (of type `string`), `minLength`, `maxLength`, `pattern`, `minItems` and `maxItems`. It also allows the annotations `title` and `description`, on the schema and on a property: they only document the schema, so writing them is not a silent mistake, and the built-in email integration and the README example use them. A validation keyword the app would ignore, such as `format`, `enum` or `errorMessages`, does not compile. `$schema` is the literal draft 2020-12 URL and `type` is a literal (`"object"` on the schema, `"string"` or `"array"` on a property), which is what makes the draft-07 URL and unsupported property types fail to compile. The package declares these keywords itself, so it has no dependency. To keep the guarantee that each name is a real draft 2020-12 keyword, the package has a type test (`src/keywords.test-d.ts`, `json-schema-typed`, a devDependency of the root) asserting that every key of `ReferenceSchema`, its properties and `items` is a key of `json-schema-typed`'s draft 2020-12 interface.

- *Alternative: publish the app's own `JSONSchema`.* Rejected: it carries `enum`, `errorMessages`, `regexp` and more, which the app builds for its pages but ignores in a reference schema, so an integration using them would compile and be silently ignored.

- *Alternative: depend on `json-schema-typed` at runtime of the types.* Rejected: it would be a dependency of every integration for twelve keyword names.

### Versioning: the root's version copied into the package

Changesets keeps versioning only the root `xp-forms` package, as today; it does not see the package. `npm run versioning` gets one more step after `gradle-version.mjs`: `.changeset/lib-forms-version.mjs` copies the root version into `packages/lib-forms/package.json`. So every release gives the package the app's version, also when only the app changed, and the Version Packages pull request commits both. The package sets `"publishConfig": { "access": "public", "provenance": true }`.

The package starts at the root's version when it is created (`1.0.0-beta.1` at the time of writing), set by hand in its `package.json`.

- *Alternative: independent versions.* Rejected by the user.
- *Alternative: a changesets fixed group of both packages.* Needs changesets to see both, which needs workspaces (see Layout).

### Publishing from CI

`npm run release` stays `changeset publish`, which still publishes nothing and tags `v<version>`. A new step in `publish.yml`, after the jar step, runs `node .changeset/publish-lib-forms.mjs` when `steps.changesets.outputs.published` is `'true'` or the run was started by hand. It is a separate step, not part of `release`, because `changesets/action` pushes the tag before it fails a step whose publish script failed: a failed npm publish inside `release` would skip the jar step, and a re-run would find the tag and report nothing published, so the jar would never go out. As its own step after the jar, a failed npm publish leaves the jar published and can be retried with a manual run, which skips an existing version. For that, the manual run's check that the jar is not already published sets an output and skips the jar step, instead of failing the job as it does today. The script runs `npm publish` in `packages/lib-forms` (where `prepack` builds `dist`) unless `npm view` already finds that version, so a re-run does not fail, and passes `--tag` with the first identifier of a prerelease version (`beta` for `1.0.0-beta.3`), so `latest` is not moved by a beta. The tag is read from the version rather than from `pre.json`, so a retry still works after `changeset pre exit`; `pre.json`'s tag is the fallback for a numeric identifier such as `1.0.0-0`. Publishing uses npm trusted publishing (OIDC): `id-token: write` on the `publish` job in `main.yml` and in `publish.yml`, npm ≥ 11.5 in CI, and a trusted publisher on npmjs.com for `ItemConsulting/xp-forms`. `npm publish` runs in `publish.yml`, which `main.yml` calls by `workflow_call`, so the workflow file to register is the one npm checks for a reusable workflow: expected to be `main.yml` (the calling workflow), but this is checked in npm's trusted-publishing documentation before the trusted publisher is added (task 4.1), and the outcome is recorded here. A manual run of `publish.yml` has `publish.yml` as its top-level workflow; if npm's trusted publisher accepts only one workflow file and that is `main.yml`, a manual run cannot publish to npm, and a maintainer publishes a missed version by hand (`--provenance=false`), as for the first one. Task 4.1 records which applies. The tags and GitHub releases stay as they are (`v<version>`, one release per version), since changesets still versions one package.

#### Trusted publisher: what npm's documentation says (task 4.1)

Checked in npm's [trusted publishers](https://docs.npmjs.com/trusted-publishers) documentation, and GitHub's
[OpenID Connect with reusable workflows](https://docs.github.com/en/actions/security-for-github-actions/security-hardening-your-deployments/using-openid-connect-with-reusable-workflows):

- **Which workflow file to register.** npm says that when a workflow uses `workflow_call` to invoke another workflow
  that runs `npm publish`, it validates the *calling* workflow's name, not the workflow that contains the publish
  command. So the trusted publisher names `main.yml`, which calls `publish.yml`.
- **A manual run of `publish.yml`.** There `publish.yml` is the top-level workflow, which a `main.yml` entry does not
  name. npm allows up to 10 trusted publishers per package, so a second entry names `publish.yml`. The documentation
  does not say outright how a manual run is matched, so if a manual run is still refused, a maintainer publishes the
  missed version by hand (`--provenance=false`), as for the first version.
- **Versions and permissions.** npm CLI 11.5.1 or later and Node 22.14.0 or later, and `id-token: write` on both the
  calling and the called workflow.
- **Provenance** is generated automatically with trusted publishing from GitHub Actions, for a public repository and a
  public package.
- **The first version.** The trusted publisher is configured in the package's settings on npmjs.com, so the package has
  to exist first: the first version is published by hand. A new trusted publisher must be used for a successful publish
  within 2 days of being added, so it is added shortly before the first CI release.
- **`latest` after a first beta.** npm's documentation does not say it, but the registry needs a `latest` tag, so a
  first publish with `--tag beta` also gets `latest`: installing without a tag gives that beta until the first stable
  release moves `latest`. Confirmed after the first publish of `1.0.0-beta.2` with `--tag beta`:
  `npm view @item-enonic-types/lib-forms dist-tags` lists it under both `beta` and `latest`.

## Risks / Trade-offs

- **Trusted publishing can only be configured for a package that exists on npm.** → The first version is published once by hand by a maintainer (`npm publish --access public --tag beta --provenance=false` from `packages/lib-forms`, since provenance can only be generated in CI, as the app's version at the time, `1.0.0-beta.1` when this was written), then the trusted publisher is added before the first CI release. Task 4.1.
- **A types-only release for every app release** publishes identical packages. → Accepted: it is what makes "which types match my app version" trivial.
- **The package's version is set by a script, not by changesets.** → A release that skips `npm run versioning` would publish the old package version; `publish-lib-forms.mjs` refuses to publish when the package's version differs from the root's.
- **Integrations that pin `@enonic-types/core` 7** get a peer warning. → The forms app is XP 8 on `next`; on `main` (XP 7) the peer range follows main's `@enonic-types/core` when this change is ported.
- **Open changes add to the contract.** → The integration changes are applied in this order: `add-integration-types-package`, `add-integration-submit-hook`, `add-integration-redirect`, `add-integration-review-transform`. Each later change adds its types to the package (`post`, `FormSubmitRequest`, `FormSubmitResponse`; `submissionId`; `review`, `ReviewRow`, `ReviewInput`), and their tasks say so.

## Migration Plan

1. Add the package; move the types; app imports them. No behaviour change; CI builds as before.
2. Add the version and publish scripts; publish the first version by hand; set up the trusted publisher.
3. The next release from `next` publishes both. Rolling back means removing the package folder and scripts and restoring the app's own types; already published package versions stay on npm (deprecate them if needed).
