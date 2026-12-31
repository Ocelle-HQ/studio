// The derivation check (contracts/spec-kit/read-model/stage-derivation.md, FR-003a): a feature's stage and evidence
// agree with the normative table. Scaffold: the exported signatures only, no behaviour.
import { fileURLToPath } from 'node:url';

/** The machine form of the table, stage-derivation.yaml. */
export function loadDerivationTable(root) {
  void [root];
  return null;
}

/** The first row of the table that matches `evidence`: `{ row, stage }`. */
export function deriveStage(evidence, table) {
  void [evidence, table];
  return { row: null, stage: null };
}

/** Invariants 1 to 3 over a stage alone: `{ check, rule, file, featureId, message }[]`. */
export function stageProblems(stage, context = {}) {
  void [stage, context];
  return [];
}

/** Invariants 1 to 8 over a FeatureDetail (or 1 to 3 and 7 over a FeatureSummary, `summary: true`). */
export function derivationProblems(feature, context = {}) {
  void [feature, context];
  return [];
}

if (process.argv[1] === fileURLToPath(import.meta.url)) process.exitCode = 0;
