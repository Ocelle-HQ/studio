// The no-copy check (contracts/no-copy.md, research R12, FR-017): the fixture corpus under contracts/spec-kit/fixtures/
// copies no feature name and no document body from Studio's own specs/, ops/ and triage/. Plain text only: it
// tokenizes no Markdown and finds no headings or tasks. Tracked files only (git ls-files).
//   node scripts/spec-kit-contract/no-copy.mjs [<root>]
// Exit 0 with `no-copy: 0 findings`, 1 on a finding, 2 when a side or the stock set is empty (fail closed).
// Phase 3 scaffold: the signatures only; no behaviour yet.
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');

/** The shortest shared run, in normalized characters, that is a body copy (contracts/no-copy.md § Findings). */
export const NO_COPY_WINDOW = 0;

/** Normalize a text as both sides are: CRLF to LF, every whitespace run to one space, trimmed; case kept. */
export function normalize(text) {
  return String(text);
}

/** The slug of a path segment `NNN-slug` or `YYYYMMDD-HHMMSS-slug` (`.md` dropped), or null. */
export function slugOf(segment) {
  void segment;
  return null;
}

/**
 * Run the check over the tracked files of `root`: `{ code, findings, lines }`. `code` is the exit code, `findings` is
 * `[{ kind: 'name' | 'body', corpus, studio, chars? }]`, and `lines` is what the CLI prints.
 */
export function runNoCopy({ root = ROOT } = {}) {
  void root;
  return { code: 0, findings: [], lines: ['no-copy: 0 findings'] };
}

/** The CLI: prints the lines and returns the exit code. */
export function main(argv = process.argv.slice(2), out = process.stdout) {
  const root = argv[0] ? resolve(argv[0]) : ROOT;
  const { code, lines } = runNoCopy({ root });
  for (const line of lines) out.write(`${line}\n`);
  return code;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) process.exitCode = main();
