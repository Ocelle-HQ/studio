// Missing-package hook for the story runner's node and contract suites (plan D6, FR-007). story-test.sh preloads it
// into every test file with NODE_OPTIONS=--import=<this file>, so the test file's process and every node child it
// starts (children inherit NODE_OPTIONS) load it. It registers a synchronous resolve hook (module.registerHooks,
// which sees both `import` and `require`); when resolving a bare specifier (not starting with `.`, `/`, `node:`,
// `file:` or `data:`) fails with ERR_MODULE_NOT_FOUND or MODULE_NOT_FOUND, it appends one JSON record to the file
// named by STORY_MISSING_LOG (one log per test file) and rethrows, so the program behaves exactly as without the
// hook. The record is {"package":"<name>","in_node_modules":<bool>} (data-model.md "Missing-package log"):
// in_node_modules is true when the importer has a node_modules path segment; the importer path is never written.
// The runner counts a record with in_node_modules false always (the test file, a child's script, worktree source:
// also a caught optional import or a child whose stderr is discarded), and one with in_node_modules true (a
// library's own import, such as ws trying bufferutil) only when the file exits non-zero (operator decision R1-02
// option a, phase 1 review round 1).
// Without module.registerHooks the hook cannot see a child's miss, so it writes a marker line instead: every file is
// then unusable rather than silently unchecked.
import { appendFileSync } from 'node:fs';
import * as nodeModule from 'node:module';

const log = process.env.STORY_MISSING_LOG;
const NOT_FOUND = new Set(['ERR_MODULE_NOT_FOUND', 'MODULE_NOT_FOUND']);

const isBare = (s) => typeof s === 'string' && s !== '' && !/^(\.|\/|node:|file:|data:)/.test(s);
const inNodeModules = (parent) => typeof parent === 'string' && /[\\/]node_modules[\\/]/.test(parent);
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
          if (NOT_FOUND.has(err?.code) && isBare(specifier)) {
            record(JSON.stringify({ package: packageOf(specifier), in_node_modules: inNodeModules(context?.parentURL) }));
          }
          throw err;
        }
      },
    });
  } else {
    record('!story-missing-hook: module.registerHooks is not available in this Node');
  }
}
