# Fixes for architecture execution review 3

Receipt: `reviews/execution/architecture-3.json` (head 9b6b2245). The low findings I9 and I10 of `analysis-report.md`
are resolved in the same edit. `spec.md` is not changed (orchestrator instruction), so analysis I3 stays open.

| ID | Resolution | Where |
|----|------------|-------|
| ARCH-001 | fixed | data-model.md "Where types live" (runtime vocabulary imports in Node code use the deep contract path; `src/controller/**` and `src/ui/**` take 030's vocabulary types, `IntentName` included, only with `import type` from the mission-ui root, and contain no text 030's guard scans for, comments included) and the `SettingsPort` `intent` row; research.md R1 "Import paths" (new item: the guard's scanned texts, root type import, the probe), R2 "030 guard" (matches by text; no amendment; T001 records the form), R13 (kinds 1 and 2 only; the `settings-surface.test.ts` row is "no amendment"); tasks.md header (new "030 guard" item; "030 surface" narrowed to runtime imports), phase 1 Touches (the conditional `settings-surface.test.ts` removed), T001 (records the guard form: text match over `Shell.svelte`, `src/ui/**`, `src/controller/**` with its scanned texts; a different form stops the phase), T007 (no amendment of 030's guard; Modifies drops it), T010, T033, T052 (`settings-port.ts` takes vocabulary types from the mission-ui root by `import type`, view types from `src/logic/external-tools-types`, never the deep contract path; the guard passes unchanged); plan.md Primary Dependencies, D1 (third kind not used), D2, phase 1 row; quickstart.md "Expected" (the guard passes unamended) |
| I9 | fixed | quickstart.md red-evidence sentence (CI-gated Node tests: mission-shell `test:logic` and phase 4's `scripts/check-manifest.test.mjs` in the story tooling's `node` suite); plan.md D13 ("CI-gated Node tests") |
| I10 | fixed | plan.md Project Structure (root `scripts/manifest-rules.mjs`, new, rules extracted from `check-manifest.mjs`, R12) |

## Notes

- **Choice between the two remedies.** The receipt allows the mission-ui root or a type re-export through
  `packages/mission-ui/src/logic/external-tools-types.ts`. The root is used: it already re-exports 030's vocabulary at
  every phase base (`packages/mission-ui/src/index.ts`), the receipt's probe showed it passes the guard, the layering
  lint and svelte-check, and it adds no re-export surface to a 029 module that exists only from phase 3. The
  operator can ask for the re-export instead; only T010, T033, T052 and the data-model sentence would change.
- **SC-003 is unaffected.** The spec allows amendments of three kinds; this mission now uses two. No spec text changes.
- After this edit the analysis report's `input_digest` is stale; `/speckit-squad-analyze` should run again.
