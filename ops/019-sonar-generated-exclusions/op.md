---
op: 019
triage: triage/035-sonar-generated-exclusions.md
issues: [237]
class: bounded-op
mode_of_work: task_execution
accountable: "human:MOES-Media"
semver: none
status: started
---

# Op 019: Exclude generated files from SonarCloud analysis

## Intent

The operator decided in #237 that SonarCloud analyses no generated file: no bugs, smells, duplication or coverage
on generated code. The generated files have their own gates: `pnpm contract:check` regenerates and byte-compares
`packages/mission-ui/src/contract/types.generated.ts` and `packages/mission-ui/src/contract/fixtures.generated.ts`,
and `pnpm manifest:check` runs `node scripts/typings.mjs --check`, which refuses a stale
`packages/mission-shell/src/generated/elements.d.ts` and any foreign file in that directory.

The op adds one entry to `.sonarcloud.properties`,
`sonar.exclusions=**/*.generated.ts,**/src/generated/**`, with a comment that gives the reason and names those
gates, and leaves the `sonar.cpd.exclusions` entry of 006 D3 byte-for-byte as it is. A new hygiene test, committed
red first, holds the patterns to the generated set: every generated file in the tree matches them, no hand-written
file does, and the two files mission 018 (#126) will add match them too.

Excluding the files also removes them from coverage. The operator asked for that (#237: "no bugs, smells,
duplication or coverage"); it is intended, not a side effect.

The route is the operator's (triage 035, re-routed from `governance-security` to `bounded-op`, relayed by
orchestrator session_01PdRUzLLMTUsYhrGHpfXHck). No new public surface, no contract change and no open design
question: the content is decided in #237, so the work stays an op.

### Settled here, for approval at the op gate

Implementation detail inside the operator's decision:

- **Independent source of the generated set.** The test does not derive "generated" from the patterns. It uses two
  sources: the generators' declared outputs (`ELEMENTS_FILE` exported by `scripts/typings.mjs`, `LAYOUT.types` and
  `LAYOUT.fixtures` exported by `scripts/contract/common.mjs`), and a header marker scan: a tracked or untracked,
  not ignored, code file (`.ts`, `.tsx`, `.js`, `.mjs`, `.cjs`, `.svelte`, `.rs`) whose first 8 lines contain both
  `generated` and `do not edit` (case-insensitive). Today both give the same three files. Markdown and JSON files
  with such a header (`kitty-specs/*/tasks.md`, `vendor/ocelle/VENDOR.json`) are not code and are not in the set;
  they match neither pattern, so they are checked as hand-written.
- **Mission 018's files.** They are not on main, so they are checked as literal paths taken from #126:
  `packages/mission-ui/src/contract/spec-kit.types.generated.ts` and
  `packages/mission-shell/src/contract/spec-kit.generated.ts` must match the patterns. When 018 lands them with a
  generated header, the marker scan covers them as files in the tree as well.
- **Exact value.** The test asserts that `sonar.exclusions` is exactly the two patterns, so a later widening fails
  the test and needs its own decision (#183's guard).

### Left to the operator (not agent work)

- Whether to cross-reference #237's decision in #183, whose guard asks for an operator decision recorded there
  (triage 035, risks). Agents touch no GitHub state.
- Whether `sonar.exclusions` is also set in the SonarCloud project UI, where it would interact with the file. That is
  a SonarCloud setting.
- The merge: this is a gate-configuration change, so the operator merges (#237).

## Acceptance

Each check 1 to 5 is a test in `scripts/hygiene/sonar-exclusions.test.mjs` that fails on the red commit (the file
has no `sonar.exclusions` entry yet) and passes on the green commit.

1. **Exact entry.** `.sonarcloud.properties` has exactly one `sonar.exclusions` key, and its value, split on commas
   and trimmed, is exactly `**/*.generated.ts` and `**/src/generated/**`, in that order.
2. **Comment names the reason and the gates.** The comment block directly above the `sonar.exclusions` line mentions
   `#237`, `contract:check` and `manifest:check`.
3. **Every generated file matches.** Each file of the generated set (declared outputs and marker scan, plan.md
   "The generated set") exists and matches at least one pattern; the test names any that does not. The set has at
   least the three files on main today.
4. **No hand-written file matches.** No tracked or untracked, not ignored, file outside the generated set matches
   either pattern; the test lists every such file at once.
5. **Mission 018's paths match.** `packages/mission-ui/src/contract/spec-kit.types.generated.ts` and
   `packages/mission-shell/src/contract/spec-kit.generated.ts` match the patterns.
6. **Matcher semantics.** A test of the file's Sonar wildcard matcher passes on both commits: `**` matches zero or
   more directories, `*` matches zero or more characters other than `/`, `?` matches one such character; for
   example `**/*.generated.ts` matches `a.generated.ts` and `a/b/c.generated.ts` but not `a/b.generated.tsx` or
   `a/generated.ts`, and `**/src/generated/**` matches `p/src/generated/x.d.ts` and `p/src/generated/a/b.ts` but not
   `p/src/generated.ts` or `p/src/generatedx/y.ts`.
7. **cpd entry unchanged.** The line `sonar.cpd.exclusions=crates/studio-core/examples/support/**` is present
   exactly once, and `git diff <base>..HEAD -- .sonarcloud.properties` shows only added lines. (The first is a test
   that passes on both commits; the second is evidence.)
8. **Suite green.** On the green commit `node --test scripts/hygiene/sonar-exclusions.test.mjs`,
   `pnpm test:scripts`, `pnpm hygiene`, `pnpm contract:check` and `pnpm manifest:check` pass.
9. **External evidence.** The pull request's SonarCloud analysis no longer lists the generated files. This is
   recorded as external evidence (link and what it shows), not as a local test result, and only once the PR exists.

## Constitution principles touched

- **VIII. Test-first, evidence-based acceptance.** The red commit is the new test file alone and fails for the named
  reason (no `sonar.exclusions` entry). The SonarCloud result is recorded as external evidence; a check that did not
  run is reported as not run. No Rust, so no `tdd-exempt.md`.
- **VII. Public-repository hygiene.** The test writes no files and embeds no temporary paths; evidence is redacted
  with `tooling/speckit/bin/redact-sandbox-paths.sh`.
- **IX. Independent review; the operator decides.** Phase review for class `bounded-op` with lenses `security` (the
  new hygiene test under `scripts/hygiene/**`, and a narrower merge gate) and `ci-perf` (the signal of a required
  check). The narrowing is the operator's decision in #237; the operator merges.
- **X. Signed-off, conventional commits.** Every commit signed off; no CI check skipped.
- **Quality gates.** No gate condition, threshold or quality profile changes. Only generated files leave Sonar's
  analysis; no hand-written path is excluded, and the test fails if one ever is.
- Not touched: I to VI (no app, host, contract, UI, design-system or naming change).
