#!/usr/bin/env node
// Plant generator for security age exceptions (specs/003-security-age-exceptions, research R-06 § Plants, deviation Q8
// in plan.md). Writes an exceptions file with one advisory entry for semver@7.8.5 (in pnpm-lock.yaml), advisory
// GHSA-c2qf-rxjj-qqgw (fixed in 7.5.2), the committed evidence fragment fixtures/semver-evidence.json, and run-time
// timestamps: published = clock - 1 day, expires = published + 14 days, added = the clock's UTC date. The entry
// passes every offline check at any run time, so no plant commits a timestamp that time can turn into `expired`.
//
//   node scripts/supply-chain/plant-entry.mjs [--advisory <id>] [--now <RFC 3339>] [--out <file>]
//
// --advisory replaces the entry's advisory id (the hygiene plant uses GHSA-bad); --now moves the clock (tests only;
// plants run on the real clock); --out defaults to .github/security-age-exceptions.json under the working directory.
// Exit 0 when written, 2 on a usage error (nothing is written). Node built-ins only.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const DAY_MS = 24 * 60 * 60 * 1000;
const EVIDENCE = join(dirname(fileURLToPath(import.meta.url)), 'fixtures', 'semver-evidence.json');
const RFC3339 = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$/;

class UsageError extends Error {}

function parse(argv) {
  const opts = { advisory: 'GHSA-c2qf-rxjj-qqgw', now: Date.now(), out: join('.github', 'security-age-exceptions.json') };
  const rest = [...argv];
  const value = (flag) => {
    const v = rest.shift();
    if (v === undefined || v.startsWith('--')) throw new UsageError(`${flag} needs a value`);
    return v;
  };
  while (rest.length) {
    const a = rest.shift();
    if (a === '--advisory') opts.advisory = value(a);
    else if (a === '--out') opts.out = value(a);
    else if (a === '--now') {
      const v = value(a);
      if (!RFC3339.test(v) || !Number.isFinite(Date.parse(v))) throw new UsageError(`--now ${JSON.stringify(v)} is not an RFC 3339 timestamp`);
      opts.now = Date.parse(v);
    } else throw new UsageError(`unknown argument ${a}`);
  }
  return opts;
}

/** UTC timestamp without fractional seconds. */
const utc = (ms) => new Date(ms).toISOString().replace(/\.\d{3}Z$/, 'Z');

/** The exceptions file text for the clock `now` (ms) and the advisory id `advisory`. */
export function plantFile(now, advisory) {
  const clock = Math.floor(now / 1000) * 1000;
  const published = clock - DAY_MS;
  const entry = {
    kind: 'advisory',
    ecosystem: 'npm',
    package: 'semver',
    version: '7.8.5',
    advisory,
    reason: 'Gate plant: a run-time semver@7.8.5 entry written by scripts/supply-chain/plant-entry.mjs (research R-06).',
    added: utc(clock).slice(0, 10),
    published: utc(published),
    expires: utc(published + 14 * DAY_MS),
    fixes: { introduced: '7.0.0', fixed: '7.5.2' },
    evidence: JSON.parse(readFileSync(EVIDENCE, 'utf8')),
  };
  return `${JSON.stringify({ version: 1, entries: [entry] }, null, 2)}\n`;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const o = parse(process.argv.slice(2));
    writeFileSync(o.out, plantFile(o.now, o.advisory));
  } catch (err) {
    process.stderr.write(`plant-entry: ${err.message}\n`);
    process.exitCode = err instanceof UsageError ? 2 : 1;
  }
}
