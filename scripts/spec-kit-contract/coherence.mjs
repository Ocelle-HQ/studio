// The coherence check (data-model.md § Coherence): the documents of one view describe one project.
// Scaffold: the exported signatures only, no behaviour.
import { fileURLToPath } from 'node:url';

/** The `UnknownValue` reasons each field allows (data-model.md § Project). */
export const UNKNOWN_REASONS = {};

/** Rule 5 over one document: `{ check, rule, file, featureId, message }[]`. */
export function reasonProblems(document, context = {}) {
  void [document, context];
  return [];
}

/** Rules 1 to 6 (or the ones named in `rules`) over a view `{ file, reads: [{ op, params, document }] }`. */
export function coherenceProblems(view, options = {}) {
  void [view, options];
  return [];
}

if (process.argv[1] === fileURLToPath(import.meta.url)) process.exitCode = 0;
