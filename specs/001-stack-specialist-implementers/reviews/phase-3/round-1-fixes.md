# Phase 3 review round 1: fixes

Tested candidate: `0e3c2edfb28363928866c2158550de8047870f9f`. Red commit: `7eda3dbf43e92f5ad7f653fe4b20d6c58adf3868`
(`red-commits` label `fix-1`, `red-fix-1.log`). In that log, the seven new sync-check tests fail on their own
assertions: the expected check 10 problem is missing. The other three failures in the log are the three hygiene tests
of R1-01, which need `yaml` in the check worktree. This round also fixes the notes R1-03 and R1-04, because both
changes are small and touch only check 10.

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| R1-01 | disputed: environmental gap accepted by the operator (tdd-gap-phases-2-8), fails at base too; no code change | none (environmental) | - |
| R1-02 | fixed | `R1-02 (a): a level-1 heading with a rule after the end marker fails`, `R1-02 (b): a level-3 section after the end marker fails`, `R1-02 (c): a rule line directly after the end marker fails`, `R1-02 (d): a stack section after the shared contract fails, for a specialist and for implementer-ivan`, and `R1-02: a heading of another level in the intro fails; sub-headings inside the stack section pass` in `tooling/speckit/test/sync-check.test.mjs` | `tooling/speckit/bin/sync-check.mjs` check 10. `profileParts` also collects headings of levels 1 and 3-6 outside the block, the line of each heading, and the text after the end marker. `checkProfiles` reports a stack or general notes section that comes after the begin marker, other-level headings outside the stack section that differ from Ivan's (`otherHeadings`; the stack section's own sub-headings are allowed), and text after the end marker that differs from Ivan's. Case (e), the wording of the intro paragraph, stays a review matter, because the intro names the profile. The check 10 header comment says so and no longer says "top-level headings" for a check that compares every level |
| R1-03 | fixed | `R1-03: a profile whose frontmatter name is not its file name fails` | `sync-check.mjs` `checkProfiles`: every implementer profile's frontmatter `name` must equal its file stem |
| R1-04 | fixed | `R1-04: routing.json names that are not <role>-<name> are reported and never read as a path` | `sync-check.mjs` `checkProfiles`: a name in `implementers` or `specialists` that does not match `^[a-z]+-[a-z]+$` is reported as "not a profile name" and is dropped before any path is built, the same filter that check 9 uses |
| R1-05 | - (note, no change required) | - | - |

Checks on the candidate: `node --test tooling/speckit/test/*.test.mjs` 145/145, `npm run test:scripts` 408/408 with 0
skipped, `npm run hygiene` 0 findings, and `node tooling/speckit/bin/sync-check.mjs` in sync. The phase changes no
Rust code.
