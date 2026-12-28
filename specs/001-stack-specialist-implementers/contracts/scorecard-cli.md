# Contract: profile scorecard

```text
node tooling/speckit/bin/profile-scorecard.mjs measure            # JSON of every phase measurement on stdout
node tooling/speckit/bin/profile-scorecard.mjs generate           # writes docs/governance/profile-scorecard.md
node tooling/speckit/bin/profile-scorecard.mjs check              # exit 1 when the file differs from generate's output
node tooling/speckit/bin/profile-scorecard.mjs refresh            # writes docs/governance/remote-signals.json (network)
```

The script works on the repository of its working directory. Its tests run it only with a temporary fixture
repository as the working directory; no gate runs it on the repository's records (FR-024, FR-030).

Inputs of `measure`/`generate`/`check` (FR-030): `specs/*/`, `ops/*/` (routing records, review rounds with their
`tdd_check` frontmatter and findings tables, `operator-accepted.md`, `reviews/landing.json`,
`reviews/history-map.txt`), `triage/*.md`, `.claude/agents/*.md` and its history on the checked-out commit
(amendment windows, FR-026), `git log` of HEAD (revert messages: `This reverts commit <sha>`), `classes.json`
(`finding_categories`, `scorecard.min_sample`), `docs/governance/remote-signals.json`. No other ref, no network, no
clock. Exit 0 ok, 1 invalid input (malformed JSON record), check mismatch or no git in the fixed locations, 2 usage.

Amendment windows (research R11, FR-026): each window of a profile is identified by the hash of its stack (Ivan:
general notes) section, computed with `bin/lib/profile-section.mjs` from the history of `.claude/agents/<p>.md`. A
phase is in the window whose hash equals `profile_section` in its `route.json` (the latest such window if several
share it), not by the ancestry of its feature's squash-merge SHA; a hash that matches no window gives "window
unknown". A fixture lands an amendment on `main` between a feature's fork and its squash: that feature's phases stay
in the earlier window (US8 s8).

Red-first failure: a phase counts as failed when any committed `round-k.md` of it records `tdd_check: fail` or
`tdd_check: unavailable`. `tdd-check.json` is not read for this (it holds only the last run).

`refresh` is the only mode that uses the network. Head SHAs: every recorded commit of each landed feature's landing
record (phases and landing bucket), its merged head `head` when recorded, plus every old SHA in its
`reviews/history-map.txt` that maps to a recorded commit. Each SHA must match
`^[0-9a-f]{40}$`. Each call, through `execFile` with an argument array:

```text
gh api --method GET repos/<scorecard.repository>/commits/<sha>/check-runs?filter=all&per_page=100&page=<N>
```

`--method GET` is always given; paging is in the query string only (no `-f`/`-F` fields); the repository slug comes
from `classes.json` `scorecard.repository`, never from the local remote or `GH_REPO`. It writes every queried SHA; a
SHA it could not read is `{"read": false}`. It never changes GitHub state.

Binaries: the scorecard never looks up git or gh on `PATH`. It runs the first git in `GIT_LOCATIONS` (imported from
`route-implementer.mjs`) and the first gh in `GH_LOCATIONS` (`/usr/bin/gh`, `/usr/local/bin/gh`,
`/opt/homebrew/bin/gh`) that exists. With no git in those locations it refuses with exit 1 (`git not found in ...`).
With no gh in those locations, refresh reads nothing and records every queried SHA as `{"read": false}`. Tests
inject stubs through the exported `cli(argv, { gitBin, ghBin })`.

A test with a stub `gh` passed as `ghBin` asserts the exact argv of every call, and a fixture with two runs of one
check name on one SHA (one failed, one passed) gives `reruns: 1, flaky: 1`; a rerun on a pre-fold head SHA is attributed through the history map; a rerun on a
landing record's `head` (the final candidate) is queried and counted in that feature's "unattributed" row, never
dropped (US7 s18, PLAN-FRESH-2-006).

Committing: the orchestrator commits the snapshot and the regenerated scorecard together only after the operator
answered the gate. `/ocelle-run` cuts a short branch from the fetched `origin/main` (that commit is `<base>`). Gate
row (gate rows rule, spec § Words; PLAN-FRESH-2-002, option a): `record-gate.sh --approvals
docs/governance/scorecard-approvals.md scorecard approve` appends the row to that file and commits it as the
branch's first commit; no feature's `approvals.md` is touched. `/ocelle-run` then runs `refresh` and `generate` and
commits the two files; the branch's commits pass `scope-check.sh scorecard <base>` (allowed: exactly
`docs/governance/profile-scorecard.md`, `docs/governance/remote-signals.json` and
`docs/governance/scorecard-approvals.md`; any feature's `approvals.md` is outside). The branch reaches `main` through
a PR the operator merges. Naming these paths in the `scorecard` role's pattern list is not a read of the scorecard
(FR-024; `guard-rails.test.mjs` allows exactly that element).

Scorecard layout (Markdown, deterministic order: profiles by name, Ivan first; features and phases by number):

```markdown
<!-- Generated by tooling/speckit/bin/profile-scorecard.mjs generate. Do not edit by hand. -->
# Implementer profile scorecard

## Per profile
| Profile | Phases (n) | Rounds to approval (mean, n) | Accepted without approval (n) | Blocking per phase (mean, n) | Notes per phase (mean, n) | Red-first failures (n) | Commits per phase, fold-dependent (mean, n) | Reverts (n, unknown) | Follow-ups (n) | CI reruns (n, unknown) | Flaky (n, unknown) |

Commits per phase count the commits left after any history fold; a folded phase shows fewer commits than an unfolded
one for the same work.

## Findings by lens and category
## Compared with implementer-ivan
| Aggregate | <specialist> (n) | implementer-ivan (n) |   <- "insufficient data" when either n < min_sample
## Amendment windows      <- per profile, one row per window (section hash, amendment commit), phases (n) per window;
                              phases whose recorded `profile_section` matches no window listed as "window unknown"
## Amendment candidates
## Unattributed
## Uncategorized categories
```

Findings from rounds without a `Lens` column are shown under lens `unattributed`.

Determinism: means to two decimals, `unknown` rendered literally, no dates.
