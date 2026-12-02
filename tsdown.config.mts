import { existsSync, globSync } from "node:fs";
import { sep } from "node:path";
import { transform } from "@swc/core";
import { defineConfig } from "tsdown";

const SRC = "src/main/resources";
const SRC_ASSETS = `${SRC}/assets`;
const DST = "build/resources/main";
const DST_ASSETS = `${DST}/assets`;

const isDev = process.env.NODE_ENV === "development";

const logLevel: "silent" | "info" = ["QUIET", "WARN"].includes(process.env.LOG_LEVEL_FROM_GRADLE || "")
  ? "silent"
  : "info";

// Enonic XP loads each controller/service/task by its resource path, so every
// source file must become its own output file with the directory tree intact.
// Turn a glob into a tsdown `entry` map ({ "relative/name": "src/path/file.ts" }).
function entries(dir: string, exts: string, exclude: string[] = []): Record<string, string> {
  return Object.fromEntries(
    globSync(`${dir}/**/*.${exts}`, { exclude }).map((match) => {
      // globSync returns platform separators; entry keys and paths must be posix.
      const file = match.replaceAll(sep, "/");
      return [file.slice(dir.length + 1).replace(/\.[^.]+$/, ""), file];
    }),
  );
}

const serverEntry = entries(SRC, "{ts,js}", [
  `${SRC_ASSETS}/**`,
  "**/*.d.ts",
  "**/*.stories.ts",
  "**/*.freemarker.ts",
]);
const assetsEntry = entries(SRC_ASSETS, "{tsx,ts,jsx,js}", ["**/*.d.ts"]);

// XP resolves an absolute import at runtime against the app's own resources
// first, then against the modules provided by the runtime: XP's own libraries
// (/lib/xp/*), libraries `include`d in build.gradle, modules from other apps.
// Mirror that rule at build time: bundle an absolute import only when it is a
// source file of this app, and leave every other one to the runtime — no list
// of runtime modules to maintain. A mistyped specifier is caught by
// `check:types` (TS2307), not by the bundler.
const SRC_EXTS = [".ts", ".js"];
const appSourceCache = new Map<string, boolean>();
function isAppSource(id: string): boolean {
  let hit = appSourceCache.get(id);
  if (hit === undefined) {
    hit = SRC_EXTS.some((ext) => existsSync(`${SRC}${id}${ext}`) || existsSync(`${SRC}${id}/index${ext}`));
    appSourceCache.set(id, hit);
  }
  return hit;
}
const isRuntimeModule = (id: string, _importer: string | undefined, isResolved: boolean): boolean =>
  !isResolved && id.startsWith("/") && !isAppSource(id);

// Nashorn (XP's server-side JS engine) lacks ES2015 destructuring, but Oxc —
// tsdown's transformer — can't target below es2015. Re-lower the bundled server
// output to es5 with SWC after bundling, so bundled deps are covered too.
const nashornEs5 = {
  name: "nashorn-es5",
  async renderChunk(code: string) {
    const out = await transform(code, {
      jsc: {
        parser: { syntax: "ecmascript" },
        target: "es5",
        loose: true,
        externalHelpers: false,
      },
      isModule: false,
      minify: false,
      sourceMaps: false,
    });
    return { code: out.code, map: null };
  },
};

const server = {
  entry: serverEntry,
  outDir: DST,
  format: "cjs" as const,
  target: false, // no lowering by oxc (its floor is es2015); the nashornEs5 plugin lowers to es5
  platform: "neutral" as const,
  // One output file per source file, requiring each other, so a stack trace names the file an error
  // is in. Bundling would merge modules that import each other in a cycle into a shared chunk.
  unbundle: true,
  root: SRC,
  clean: false, // outDir also holds resources copied there by Gradle
  dts: false, // d.ts files are useless at runtime
  minify: false, // minifying server files makes debugging harder
  sourcemap: false,
  logLevel,
  plugins: [nashornEs5],
  tsconfig: `${SRC}/tsconfig.json`,
  inputOptions: {
    external: isRuntimeModule,
    // XP caches a module's exports only once it has finished executing, so a require cycle makes
    // XP run the modules again and again until the stack overflows. Fail the build on one instead.
    checks: { circularDependency: true },
    onLog(level, log, defaultHandler) {
      defaultHandler(log.code === "CIRCULAR_DEPENDENCY" ? "error" : level, log);
    },
    resolve: {
      mainFields: ["module", "main"],
    },
  },
  outputOptions: {
    generatedCode: { symbols: false },
  },
};

const assets = {
  entry: assetsEntry,
  outDir: DST_ASSETS,
  format: "esm" as const,
  platform: "browser" as const,
  // Packages in "dependencies" are left as imports by default, but a browser can't resolve them
  deps: { alwaysBundle: [/^@digdir\//] },
  clean: false, // outDir also holds stylesheets built by postcss
  dts: false,
  minify: !isDev,
  sourcemap: !isDev,
  logLevel,
  tsconfig: `${SRC_ASSETS}/tsconfig.json`,
  outExtensions: () => ({ js: ".mjs" }), // controllers reference the scripts as *.mjs
};

// Skip a build when there are no source files to bundle.
export default defineConfig([
  ...(Object.keys(serverEntry).length ? [server] : []),
  ...(Object.keys(assetsEntry).length ? [assets] : []),
]);
