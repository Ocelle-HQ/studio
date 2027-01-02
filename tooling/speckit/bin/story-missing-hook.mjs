// Missing-package and missing-module hook for the story runner's node, contract and studio-rules suites (plan D6 and
// D14, FR-007, FR-018). story-test.sh preloads it into every test file with NODE_OPTIONS=--import=<this file>,
// so the test file's process and every node child it starts (children inherit NODE_OPTIONS) load it. It
// registers a synchronous resolve hook (module.registerHooks, which sees both `import` and `require`) that rethrows
// every failure, so the program behaves exactly as without the hook, and writes two per-file logs:
// - STORY_MISSING_LOG: when resolving a bare specifier (not starting with `.`, `/`, `node:`, `file:` or `data:`) fails
//   with ERR_MODULE_NOT_FOUND or MODULE_NOT_FOUND, one JSON record {"package":"<name>","in_node_modules":<bool>}
//   (data-model.md "Missing-package log"): in_node_modules is true when the importer has a node_modules path segment;
//   the importer path is never written. The runner counts a record with in_node_modules false always (the test file,
//   a child's script, worktree source: also a caught optional import or a child whose stderr is discarded), and one
//   with in_node_modules true (a library's own import, such as ws trying bufferutil) only when the file exits
//   non-zero (operator decision R1-02 option a, phase 1 review round 1).
//   One exception (specs/030 contracts/story-suite.md): a miss of bufferutil or fsevents is not logged when the runner
//   started the file for the suite studio-rules (STORY_HOOK_SUITE, which the runner clears and sets itself) and the
//   importer, by its real path, is Playwright's or Vite's own bundle. Both tools try these helpers and do without.
// - STORY_MODULE_LOG (D14): when resolving a relative or path specifier (`./`, `../`, `/`, `file:`) fails with ESM's
//   ERR_MODULE_NOT_FOUND, one JSON record {"specifier","importer","resolved","own_process"}: the specifier as
//   written, the importer's and the resolved file's paths (absolute, or null when not a file; the log is the
//   runner's temporary file, and the runner makes them worktree-relative before anything leaves it), and
//   own_process, true when this process's entry (process.argv[1], real path) is the test file the runner named in
//   STORY_TEST_FILE. `node --test` runs each file in a subprocess whose argv[1] is the test file's absolute path
//   (Node 22.23, reviews/phase-5/measurements.md "R-12"), so a child process the test starts records false.
//   CommonJS's MODULE_NOT_FOUND is not recorded: FR-018 never counts it.
//   Since specs/032 FR-017 (plan D8) the same record is also written for a bare specifier of a workspace member with a
//   deep path (`<pkg>/<subpath>`) whose ESM resolution failed with ERR_MODULE_NOT_FOUND inside the installed package:
//   Node's error names the file it looked for under node_modules/<pkg>/ (through the member's `exports` when it has
//   them), and that node_modules/<pkg> is a link to a directory outside every node_modules directory, which is how pnpm
//   installs a workspace member (by HEAD's pnpm-workspace.yaml and member manifests in the flow's base and scaffold
//   runs, which install with HEAD's). `resolved` is that file as Node named it; the runner makes it worktree-relative.
//   No other bare specifier gets a module record; the missing-package record above is written as before, and the
//   runner reads a missing-package record that a workspace-deep module record of the same package explains as that
//   module error, not as a missing package.
// Without module.registerHooks the hook cannot see a child's miss, so it writes a marker line to the missing-package
// log instead: every file is then unusable rather than silently unchecked.
import { appendFileSync, realpathSync } from 'node:fs';
import * as nodeModule from 'node:module';
import { resolve as resolvePath, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const log = process.env.STORY_MISSING_LOG;
const moduleLog = process.env.STORY_MODULE_LOG;
const NOT_FOUND = new Set(['ERR_MODULE_NOT_FOUND', 'MODULE_NOT_FOUND']);

const isBare = (s) => typeof s === 'string' && s !== '' && !/^(\.|\/|node:|file:|data:)/.test(s);
const isRelativeOrPath = (s) => typeof s === 'string' && /^(\.{1,2}(\/|$)|\/|file:)/.test(s);
const inNodeModules = (parent) => typeof parent === 'string' && /[\\/]node_modules[\\/]/.test(parent);
const packageOf = (s) => (s.startsWith('@') ? s.split('/').slice(0, 2).join('/') : s.split('/')[0]);
const inAnyNodeModules = (p) => /[\\/]node_modules([\\/]|$)/.test(p);
const real = (p) => {
  try {
    return realpathSync(p);
  } catch {
    return p;
  }
};
const filePath = (url) => {
  try {
    return typeof url === 'string' && url.startsWith('file:') ? fileURLToPath(url) : null;
  } catch {
    return null;
  }
};

// The exception for the suite studio-rules (above).
const OPTIONAL_HELPERS = new Set(['bufferutil', 'fsevents']);
const OPTIONAL_IMPORTERS = /[\\/]node_modules[\\/](?:playwright-core[\\/]lib|vite[\\/]dist[\\/]node)[\\/]/;
const rulesSuite = process.env.STORY_HOOK_SUITE === 'studio-rules';
const isOptionalHelper = (specifier, parentURL) => {
  if (!rulesSuite || !OPTIONAL_HELPERS.has(packageOf(specifier))) return false;
  const importer = filePath(parentURL);
  return importer !== null && OPTIONAL_IMPORTERS.test(real(importer));
};

// Whether this process's entry is the test file (computed once, at load: a test may change its working directory).
const testFile = process.env.STORY_TEST_FILE;
const ownProcess = Boolean(testFile && process.argv[1]) && real(resolvePath(process.argv[1])) === real(resolvePath(testFile));

function append(file, line) {
  try {
    appendFileSync(file, `${line}\n`);
  } catch {
    // The log is the runner's; a write failure must not change the test's behaviour.
  }
}

// The file a failed relative or path specifier resolves to: the error's url when Node gives one, else the specifier
// against its importer.
function resolvedOf(specifier, parentURL, err) {
  const fromError = filePath(err?.url);
  if (fromError) return fromError;
  try {
    return filePath(new URL(specifier, parentURL).href) ?? (specifier.startsWith('/') ? specifier : null);
  } catch {
    return specifier.startsWith('/') ? specifier : null;
  }
}

// FR-017: whether a failed bare specifier is a workspace member's deep path. `resolvedPath` is the file Node looked for;
// the part up to node_modules/<pkg> is the installed package, a workspace member when its real path lies outside every
// node_modules directory (pnpm's link to the member's directory). A package-root specifier is never one.
function workspaceDeep(specifier, resolvedPath) {
  const pkg = packageOf(specifier);
  if (!resolvedPath || specifier === pkg || !specifier.startsWith(`${pkg}/`)) return false;
  const marker = `${sep}node_modules${sep}${pkg.split('/').join(sep)}${sep}`;
  const at = resolvedPath.lastIndexOf(marker);
  if (at < 0) return false;
  let dir;
  try {
    dir = realpathSync(resolvedPath.slice(0, at + marker.length - 1));
  } catch {
    return false;
  }
  return !inAnyNodeModules(dir);
}

if (log || moduleLog) {
  if (typeof nodeModule.registerHooks === 'function') {
    nodeModule.registerHooks({
      resolve(specifier, context, nextResolve) {
        try {
          return nextResolve(specifier, context);
        } catch (err) {
          if (log && NOT_FOUND.has(err?.code) && isBare(specifier) && !isOptionalHelper(specifier, context?.parentURL)) {
            append(log, JSON.stringify({ package: packageOf(specifier), in_node_modules: inNodeModules(context?.parentURL) }));
          }
          if (moduleLog && err?.code === 'ERR_MODULE_NOT_FOUND'
            && (isRelativeOrPath(specifier) || (isBare(specifier) && workspaceDeep(specifier, filePath(err?.url))))) {
            append(moduleLog, JSON.stringify({
              specifier,
              importer: filePath(context?.parentURL),
              resolved: resolvedOf(specifier, context?.parentURL, err),
              own_process: ownProcess,
            }));
          }
          throw err;
        }
      },
    });
  } else if (log) {
    append(log, '!story-missing-hook: module.registerHooks is not available in this Node');
  }
}
