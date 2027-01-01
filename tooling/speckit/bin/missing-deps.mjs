#!/usr/bin/env node
// Prints the npm packages a test file needs (through its static imports, following relative imports) that are not
// installed, one per line; exit 0 always. Used by story-test.sh to skip a suite that cannot load without npm install,
// without loading (and so running) the test file. Reads the files named on the command line; starts no process.
// A deep path of an installed workspace member (specs/032 FR-017: `<pkg>/<subpath>`, node_modules/<pkg> a link to a
// directory outside every node_modules directory, as pnpm installs a member) whose target is missing is not a missing
// package: the test runs, and its ERR_MODULE_NOT_FOUND is the runner's to classify (story-missing-hook.mjs).
import { existsSync, readFileSync, realpathSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';

const IMPORT = /(?:^|[;\s])(?:import|export)\s[^'"]*?from\s*['"]([^'"]+)['"]|(?:^|[;\s])import\s*['"]([^'"]+)['"]/gm;
const missing = new Set();
const seen = new Set();
const packageOf = (spec) => (spec.startsWith('@') ? spec.split('/').slice(0, 2).join('/') : spec.split('/')[0]);

// Whether `spec` is a deep path of a workspace member installed for `file` (the nearest node_modules/<pkg> above it).
function installedMemberDeepPath(file, spec) {
  const pkg = packageOf(spec);
  if (spec === pkg || !spec.startsWith(`${pkg}/`)) return false;
  for (let d = dirname(file); ; d = dirname(d)) {
    const link = join(d, 'node_modules', pkg);
    if (existsSync(link)) {
      try {
        return !/[\\/]node_modules([\\/]|$)/.test(realpathSync(link));
      } catch {
        return false;
      }
    }
    if (dirname(d) === d) return false;
  }
}

function walk(file) {
  if (seen.has(file) || !existsSync(file)) return;
  seen.add(file);
  const text = readFileSync(file, 'utf8');
  const req = createRequire(file);
  for (const m of text.matchAll(IMPORT)) {
    const spec = m[1] ?? m[2];
    if (!spec || spec.startsWith('node:') || spec.includes('${')) continue;
    if (spec.startsWith('.') || spec.startsWith('/')) {
      walk(resolve(dirname(file), spec));
      continue;
    }
    try {
      req.resolve(spec);
    } catch (err) {
      if (err.code === 'MODULE_NOT_FOUND' && !installedMemberDeepPath(file, spec)) missing.add(packageOf(spec));
    }
  }
}

for (const f of process.argv.slice(2)) walk(resolve(f));
for (const m of [...missing].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0))) process.stdout.write(`${m}\n`);
