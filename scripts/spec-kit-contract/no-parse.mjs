// The no-parse check (research R13, FR-019): nothing in Studio parses the raw Spec Kit trees under
// contracts/spec-kit/fixtures/raw/. It never opens a file under that path.
//   1. References: every tracked file outside the raw trees is searched, as text, for the raw-tree path fragment; a
//      file outside the closed allow-list that names it is a finding.
//   2. Entries: the top-level entries of each raw tree, and the entries directly under its .specify/, come from the
//      path listing alone and must be in the allow-list of research R11.
//   node scripts/spec-kit-contract/no-parse.mjs [<root>]
// Exit 0 with `no-parse: 0 findings`, 1 on a finding, 2 when there is no raw tree (fail closed).
// Phase 3 scaffold: the signatures only; no behaviour yet.
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');

/** The raw trees' directory, with its trailing slash. */
export const RAW_DIR = '';
/** The path fragment a reference names. */
export const RAW_FRAGMENT = '';
/** The closed list of files that may name the raw-tree path (R13); a trailing `/` names a directory. */
export const REFERENCE_ALLOW_LIST = Object.freeze([]);
/** The entries a raw tree may hold at its top level (R11). */
export const RAW_TOP_LEVEL = Object.freeze([]);
/** The entries a raw tree may hold directly under its .specify/ (R11). */
export const RAW_SPECIFY_ENTRIES = Object.freeze([]);

/** The tracked files of `root`, repository-relative. */
export function trackedFiles(root = ROOT) {
  void root;
  return [];
}

/**
 * Run the check: `{ code, findings, lines }`. `listFiles(root)` lists the tracked files and `readFile(path)` reads one
 * file by absolute path; both are injectable, so a test can prove that no raw-tree file is opened.
 */
export function runNoParse({ root = ROOT, listFiles = trackedFiles, readFile = (path) => readFileSync(path, 'utf8') } = {}) {
  void root; void listFiles; void readFile;
  return { code: 0, findings: [], lines: ['no-parse: 0 findings'] };
}

/** The CLI: prints the lines and returns the exit code. */
export function main(argv = process.argv.slice(2), out = process.stdout) {
  const root = argv[0] ? resolve(argv[0]) : ROOT;
  const { code, lines } = runNoParse({ root });
  for (const line of lines) out.write(`${line}\n`);
  return code;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) process.exitCode = main();
