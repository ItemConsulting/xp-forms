# Setting up trusted publishing for `@item-enonic-types/lib-forms`

CI publishes `@item-enonic-types/lib-forms` to npm with
[trusted publishing](https://docs.npmjs.com/trusted-publishers): GitHub Actions proves to npm which repository and
workflow it is, so no npm token is stored in the repository. This is done once, by a maintainer of the
`@item-enonic-types` scope on npm, in this order:

1. Publish the first version by hand
2. Add the trusted publishers on npmjs.com
3. Release through CI within 2 days

## Why the first version is published by hand

A trusted publisher is configured in the package's settings on npmjs.com, so the package has to exist before one can
be added. Until then, CI's npm step fails, because it has no token to fall back on.

## 1. Publish the first version by hand

Publish the version the app is on, so that the package and the jar share a version:

```shell
npm login
cd packages/lib-forms
npm publish --dry-run --access public --tag beta --provenance=false
npm publish --access public --tag beta --provenance=false
```

- Check the dry run lists only `LICENSE`, `README.md`, `package.json` and `dist/index.d.ts`. `prepack` builds `dist`.
- `--provenance=false` is needed because `publishConfig` asks for provenance, which only works from CI.
- Leave out `--tag beta` when the version is not a prerelease (no `-beta.N`).
- npm may ask for a one-time password if your account uses two-factor authentication.

Then check the tags:

```shell
npm view @item-enonic-types/lib-forms dist-tags
```

npm also points `latest` at the first version published, so a first beta is what people get without `@beta` until
the first stable release. The package's README says so. If `latest` is missing, update the README.

## 2. Add the trusted publishers

On [npmjs.com](https://www.npmjs.com/package/@item-enonic-types/lib-forms), open **Settings → Trusted Publisher**,
choose **GitHub Actions**, and add two entries:

| Field                 | Entry 1 (releases)  | Entry 2 (manual runs) |
|-----------------------|---------------------|-----------------------|
| Organization or user  | `ItemConsulting`    | `ItemConsulting`      |
| Repository            | `xp-forms`          | `xp-forms`            |
| Workflow filename     | `main.yml`          | `publish.yml`         |
| Environment name      | *(leave empty)*     | *(leave empty)*       |

- **Entry 1, `main.yml`:** releases run in `main.yml`, which calls `publish.yml` with `workflow_call`. npm checks the
  *calling* workflow, so this is the entry that matters.
- **Entry 2, `publish.yml`:** a manual run of `publish.yml` (Actions → Publish → Run workflow) has no caller, so npm
  sees `publish.yml`. npm's documentation does not say outright how this case is matched. If a manual run is still
  refused, publish the missed version by hand as in step 1.
- Neither job uses a GitHub environment, so the environment field stays empty. A value there that the job doesn't use
  makes npm refuse the publish.

A trusted publisher that isn't used for a successful publish within 2 days stops working, so add them shortly before
the first release in step 3.

## 3. Release through CI

Merge a changeset to `next` (or `main`), then merge the "Version Packages" PR. The publish job releases the jar and
then runs `.changeset/publish-lib-forms.mjs`, which publishes a prerelease with the tag in its version (`beta` for
`1.0.0-beta.3`), and a stable version as `latest`. In the run's log, check:

- **Check the npm version** prints npm 11.5.1 or later. Trusted publishing needs it, with Node 22.14.0 or later.
- **Publish @item-enonic-types/lib-forms to npm** ends with the new version published.

Then check that it worked:

```shell
npm view @item-enonic-types/lib-forms dist-tags
```

The new version should be under `beta` (or `latest` for a stable release), and the package's page on npmjs.com
should show a provenance badge linking to the run.

## Optional: turn off tokens

Once a CI release has worked, you can set **Settings → Publishing access** to *Require two-factor authentication and
disallow tokens*. Trusted publishing keeps working, and nobody can publish with a leaked token. A version published by
hand after that needs your one-time password.

## When it fails

| Symptom in the npm step                         | Likely cause                                                                                           |
|-------------------------------------------------|--------------------------------------------------------------------------------------------------------|
| `E404` / `Not found` on `PUT`                   | The package doesn't exist yet (step 1), or no trusted publisher matches the workflow (step 2).          |
| `E403` mentioning OIDC or trusted publishing    | Workflow filename, repository or environment in step 2 doesn't match, or more than 2 days passed.       |
| `ENEEDAUTH`                                     | npm is older than 11.5.1, or `id-token: write` is missing in `main.yml` or `publish.yml`.               |
| "is already on npm, nothing to publish"        | Nothing to do: that version is on npm. The script skips it, so a re-run is safe.                        |
| Refused, versions differ                        | `npm run versioning` didn't copy the version into `packages/lib-forms/package.json`.                    |

A version CI failed to publish can be published by a manual run of `publish.yml` from the same branch, which skips the
jar when it is already published, or by hand as in step 1.
