// Publishes @item-enonic-types/lib-forms to npm, run by publish.yml after the jar is published.
//
// It runs as its own step, not inside `npm run release`: changesets/action pushes the release tag before it fails a
// publish script, so a failed npm publish there would skip the jar step, and a re-run would find nothing to release.
// As its own step, a failed npm publish leaves the jar published, and a manual run of publish.yml retries it.
//
// - Refuses when the package's version differs from the app's, which `npm run versioning` keeps the same
//   (.changeset/lib-forms-version.mjs): a release that skipped it would publish the old version.
// - Skips a version that is already on npm, so a retry does not fail.
// - Publishes a prerelease with the tag named in its version (`beta` for 1.0.0-beta.3), so it does not move `latest`.
//   npm refuses to publish a prerelease without a tag. The tag comes from the version, not from .changeset/pre.json,
//   so a retry still works after `changeset pre exit`. pre.json's tag is the fallback for a version like 1.0.0-0.
//
// `npm publish` runs in packages/lib-forms, where `prepack` builds dist. In CI it authenticates with trusted
// publishing (OIDC), and `publishConfig.provenance` adds a provenance statement.
//
// `node .changeset/publish-lib-forms.mjs --dry-run` passes `--dry-run` to `npm publish`, to check what it would do.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";

const PACKAGE_DIR = "packages/lib-forms";

// On Windows npm is npm.cmd, which only a shell finds. The arguments are plain words, so the shell changes nothing.
const NPM_OPTIONS = { shell: process.platform === "win32" };

const dryRun = process.argv.includes("--dry-run");
const { version } = JSON.parse(readFileSync("package.json", "utf8"));
const { name, version: packageVersion } = JSON.parse(readFileSync(`${PACKAGE_DIR}/package.json`, "utf8"));

if (packageVersion !== version) {
  throw new Error(
    `${name} has the version ${packageVersion}, but the app has ${version}. Run \`npm run versioning\`, which copies the app's version into it.`,
  );
}

if (isPublished(name, version)) {
  console.log(`${name}@${version} is already on npm, nothing to publish`);
  process.exit(0);
}

const tag = getPrereleaseTag(version);
const args = ["publish"].concat(tag ? ["--tag", tag] : [], dryRun ? ["--dry-run"] : []);

console.log(`npm ${args.join(" ")} (in ${PACKAGE_DIR})`);
execFileSync("npm", args, { ...NPM_OPTIONS, cwd: PACKAGE_DIR, stdio: "inherit" });

/** Whether the version is on npm. A package that has never been published answers 404. */
function isPublished(packageName, packageVersion) {
  try {
    const output = execFileSync("npm", ["view", `${packageName}@${packageVersion}`, "version"], {
      ...NPM_OPTIONS,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    });

    return output.trim() === packageVersion;
  } catch (error) {
    if (String(error.stderr).includes("E404")) {
      return false;
    }

    throw error;
  }
}

/**
 * The npm tag for a prerelease: the first identifier of its prerelease part (`beta` for 1.0.0-beta.3), or the tag in
 * .changeset/pre.json when that identifier is a number. Undefined for a stable version, which npm tags `latest`.
 */
function getPrereleaseTag(packageVersion) {
  const prerelease = /^\d+\.\d+\.\d+-([0-9A-Za-z-]+)/.exec(packageVersion);

  if (!prerelease) {
    return undefined;
  }

  if (!/^\d+$/.test(prerelease[1])) {
    return prerelease[1];
  }

  if (existsSync(".changeset/pre.json")) {
    return JSON.parse(readFileSync(".changeset/pre.json", "utf8")).tag;
  }

  throw new Error(`Found no npm tag for the prerelease ${packageVersion}: its version names none, and there is no .changeset/pre.json`);
}
