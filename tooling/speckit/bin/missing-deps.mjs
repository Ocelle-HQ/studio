#!/usr/bin/env node
// Prints the npm packages a test file needs (through its static imports, following relative imports) that are not
// installed, one per line; exit 0 always. Used by story-test.sh to skip a suite that cannot load without npm install,
// without loading (and so running) the test file. Reads the files named on the command line; starts no process.
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';

const IMPORT = /(?:^|[;\s])(?:import|export)\s[^'"]*?from\s*['"]([^'"]+)['"]|(?:^|[;\s])import\s*['"]([^'"]+)['"]/gm;
const missing = new Set();
const seen = new Set();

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
      if (err.code === 'MODULE_NOT_FOUND') missing.add(spec.startsWith('@') ? spec.split('/').slice(0, 2).join('/') : spec.split('/')[0]);
    }
  }
}

for (const f of process.argv.slice(2)) walk(resolve(f));
for (const m of [...missing].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0))) process.stdout.write(`${m}\n`);
