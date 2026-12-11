// Loaded via `node --import` before any test. Registers the module resolver and installs the globals
// Enonic XP provides to every module: `app`, `log` and `__`.
// `log` delegates to console lazily, so a test that mocks console.error intercepts log.error.
import { register } from "node:module";

register("./loader.mjs", import.meta.url);

globalThis.app = {
  name: "no.item.forms",
  version: "1.0.0",
  config: {},
};

globalThis.log = {
  debug: (...args) => console.debug(...args),
  info: (...args) => console.info(...args),
  error: (...args) => console.error(...args),
  warning: (...args) => console.warn(...args),
};

// A view is only passed to the `/lib/freemarker` stub, so resolving it gives its path back
globalThis.resolve = (path) => path;

// Java beans are not available. A module may create its bean when it loads, but a test that reaches one of its methods
// fails loudly. Values cross between script and Java unchanged.
globalThis.__ = {
  newBean: (name) =>
    new Proxy(
      {},
      {
        get: (_target, method) => () => {
          throw new Error(`${name}.${String(method)}() is a Java bean method, not available in the tests`);
        },
      },
    ),
  toNativeObject: (value) => value,
  toScriptValue: (value) => value,
};
