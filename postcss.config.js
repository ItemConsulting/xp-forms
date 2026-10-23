const path = require("node:path");

module.exports = (ctx) => {
  return {
    map: ctx.options?.map,
    plugins: {
      // Inlines `@import`, so each stylesheet in assets/styles is served as a single file
      "postcss-import": {
        resolve: resolveImport,
      },
      "postcss-nesting": {},
      autoprefixer: {},
      cssnano: {},
    },
  };
};

/**
 * Resolves npm packages with Node's resolver, which supports the `exports` field in package.json
 * (e.g. `@import "@digdir/designsystemet-css"`). postcss-import's default resolver only reads `main` and `style`.
 */
function resolveImport(id, basedir) {
  return id.startsWith(".") || path.isAbsolute(id)
    ? path.resolve(basedir, id)
    : require.resolve(id, { paths: [basedir] });
}
