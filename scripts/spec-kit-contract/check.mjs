// pnpm contract:check (Spec Kit part): the gate check of the Studio-owned Spec Kit read model (research R10).
// Scaffold: the exported signatures only, no behaviour.
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');

/** Run every check over `root`: `{ problems, count }`, `count` being the number of documents validated. */
export async function runChecks({ root = ROOT } = {}) {
  void [root];
  return { problems: [], count: 0 };
}

/** The CLI: prints the problems and the count; returns the exit code. */
export async function main(argv = process.argv.slice(2), out = process.stdout) {
  void [argv, out];
  return 0;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) process.exitCode = 0;
