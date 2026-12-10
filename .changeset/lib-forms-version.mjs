// Copies the version of package.json into packages/lib-forms/package.json, run by `npm run versioning` after
// `changeset version`.
//
// Changesets versions only the root `xp-forms` package, since the repository has no npm workspaces. The types package
// @item-enonic-types/lib-forms is released with the app, and always has the app's version, prereleases included, so
// "which types match my version of the app" is the same version.
import { readFileSync, writeFileSync } from "node:fs";

const PACKAGE_JSON = "packages/lib-forms/package.json";

const { version } = JSON.parse(readFileSync("package.json", "utf8"));

if (!/^\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?$/.test(version)) {
  throw new Error(`Unexpected version in package.json: "${version}"`);
}

const packageJson = readFileSync(PACKAGE_JSON, "utf8");

// Replaces only the version, so the rest of the file keeps its formatting
const versionMember = /^( {2}"version": )"[^"]*"/m;

if (!versionMember.test(packageJson)) {
  throw new Error(`No top-level "version" found in ${PACKAGE_JSON}`);
}

const updated = packageJson.replace(versionMember, `$1"${version}"`);

if (JSON.parse(updated).version !== version) {
  throw new Error(`Could not set the version of ${PACKAGE_JSON} to ${version}`);
}

writeFileSync(PACKAGE_JSON, updated);
console.log(`${PACKAGE_JSON}: version = ${version}`);
