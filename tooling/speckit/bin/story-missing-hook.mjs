// Missing-package hook for the story runner's node and contract suites (plan D6, FR-007). story-test.sh preloads it
// into every test file with NODE_OPTIONS=--import=<this file>, so the test file's process and every node child it
// starts (children inherit NODE_OPTIONS) load it. It registers a synchronous resolve hook (module.registerHooks,
// which sees both `import` and `require`); when resolving a bare specifier (not starting with `.`, `/`, `node:`,
// `file:` or `data:`) fails with ERR_MODULE_NOT_FOUND or MODULE_NOT_FOUND, it appends the package name to the file
// named by STORY_MISSING_LOG (one log per test file) and rethrows, so the program behaves exactly as without the
// hook. A missing package the test catches, or a child whose stderr is discarded, still leaves its name in the log,
// and the runner makes that file unusable (exit 2). The log holds package names only, never paths.
// Only imports made by the repository's own code count (an importer outside any node_modules directory: the test
// file, the code it tests, a child's entry or `-e` code). An installed package's own optional import (ws trying
// bufferutil, chokidar trying fsevents, js-yaml trying esprima) is that package's business: it is caught there on
// every clean install, and counting it would make an unchanged base unusable (FR-012, SC-002).
// Without module.registerHooks the hook cannot see a child's miss, so it writes a marker line instead: every file is
// then unusable rather than silently unchecked.
import { appendFileSync } from 'node:fs';
import * as nodeModule from 'node:module';

const log = process.env.STORY_MISSING_LOG;
const NOT_FOUND = new Set(['ERR_MODULE_NOT_FOUND', 'MODULE_NOT_FOUND']);

const isBare = (s) => typeof s === 'string' && s !== '' && !/^(\.|\/|node:|file:|data:)/.test(s);
const fromInstalledPackage = (parent) => typeof parent === 'string' && /[\\/]node_modules[\\/]/.test(parent);
const packageOf = (s) => (s.startsWith('@') ? s.split('/').slice(0, 2).join('/') : s.split('/')[0]);

function record(line) {
  try {
    appendFileSync(log, `${line}\n`);
  } catch {
    // The log is the runner's; a write failure must not change the test's behaviour.
  }
}

if (log) {
  if (typeof nodeModule.registerHooks === 'function') {
    nodeModule.registerHooks({
      resolve(specifier, context, nextResolve) {
        try {
          return nextResolve(specifier, context);
        } catch (err) {
          if (NOT_FOUND.has(err?.code) && isBare(specifier) && !fromInstalledPackage(context?.parentURL)) record(packageOf(specifier));
          throw err;
        }
      },
    });
  } else {
    record('!story-missing-hook: module.registerHooks is not available in this Node');
  }
}
