# Implementation Plan: Hygiene exception for the operator id in flow records

**Branch**: `claude/op-hygiene-operator-id` | **Date**: 2026-12-21 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/011-hygiene-operator-id-exception/spec.md` (approved 2026-12-21),
triage `triage/011-hygiene-operator-id-exception.md`; operator scope amendment 1 (2026-12-21, relayed by the
orchestrator, after squad round 1): `docs/governance/*-approvals.md` is allowed too
(`reviews/plan/operator-amendment-1.md`).

As in the spec, **the id** is the string `PRIVATE_OWNER` in `scripts/hygiene/rules.mjs` matches as the former
private organisation. No artifact, source, test, plant or doc of this change spells it out (FR-007, SC-004).

## Summary

The `private-repo-ref` rule stops reporting a line in an allowed markdown flow record, or in a governance approvals
file `docs/governance/*-approvals.md` (operator scope amendment 1), when every `PRIVATE_OWNER` match on that line is a
bare occurrence. The decision is made by the file path (four anchored patterns), by the scan
mode (only the repository scan of git-listed paths applies it; `--record`, `--scan-dir` and built output never do) and
by the characters around each match (a closed set of bare neighbours; everything else is a reference form), never by a
line-text allow pattern. The repository-name matchers and
every other rule are untouched. The exception is exported as a frozen, separately listed rule exception that
`--list-allowed` prints next to the existing path allow-list entry. Three gate-proof plants and a unit-test suite
written first prove both sides: the allowance where it applies, and the finding everywhere else. The gate-proof
harness learns to remove the directories a plant created, so the record-directory plants leave nothing behind.

## Technical Context

**Language/Version**: Node.js ESM (`.mjs`), the version the repository pins (`.nvmrc` / `engines`); no new runtime.

**Primary Dependencies**: none new. `node:test`, `node:assert/strict` for tests; the existing hygiene scanner
(`scripts/check-hygiene.mjs`) and pure rules (`scripts/hygiene/rules.mjs`); the gate-proof harness
(`scripts/gate-proof/lib.mjs`) and `gates/plants/hygiene/plant.json`.

**Storage**: N/A (files in the repository).

**Testing**: `pnpm test:scripts` (`node --test scripts/hygiene …`, so a new `scripts/hygiene/*.test.mjs` is picked
up with no `package.json` change); `pnpm hygiene`; `node scripts/gate-proof.mjs local --only hygiene`.

**Target Platform**: the CI hygiene gate and local runs (Linux, macOS).

**Project Type**: repository tooling (a lint-style gate).

**Performance Goals**: no measurable change in the hygiene run: four anchored path regexes per file and one extra
global match per line only on lines that already match `PRIVATE_OWNER`.

**Constraints**: no literal id in any non-record file (FR-007); `PRIVATE_OWNER` stays the single source of the id;
fail closed (a path, a scan mode or a neighbour not explicitly allowed stays a finding); no change to the scanner's
file reading or to the `symlink` rule (FR-014); no flow-script change (FR-013); the only gate-proof harness change is
the removal of plant-created directories (FR-009).

**Scale/Scope**: one rule in one file; in the CLI, one listing line and one option at the repository-scan call site;
one new test file, small edits to two existing hygiene tests; three plants; a narrow `applyPlant`/`restorePlant`
change with one new gate-proof test; `docs/hygiene.md` (rule table, allow-list policy, redaction table, plants) and
one README bullet.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Check | Result |
|---|---|---|
| VII Public-repository hygiene | The gate keeps rejecting the id everywhere outside markdown flow records and the governance approvals files `docs/governance/*-approvals.md`, in every scan but the repository scan, and in every match whose neighbours are not on the closed bare list, records included (fail closed). Nothing else is relaxed. The id is never spelled out in source, tests, plants, docs or the PR description. | Pass (an exception, recorded below) |
| VIII Test-first, evidence | Phase 1 starts with a red commit holding only the new and changed tests (FR-012); the operator decisions keep the operator's id, which is what this change makes possible. | Pass |
| IX Independent review | Class governance-security: spec check, five-lens squad, analysis, review with the security, ci-perf and docs-hygiene lenses, landing review. | Pass |
| X Signed-off commits | Every commit `-s`, conventional subject. | Pass |
| Governance: exceptions | Scope (FR-002, FR-004), rationale (VII vs VIII) and sunset (FR-011) are recorded in `docs/hygiene.md`, in the exception's `reason`, and in the PR description, whose text is fixed in D6 and checked by quickstart step 6; the operator approved the scope at triage and spec and the fork decisions of squad round 1, and widened it by operator scope amendment 1 (2026-12-21, `docs/governance/*-approvals.md`). | Pass |

Re-check after design (squad round 1): unchanged; the design adds no dependency and no new surface beyond the listing
line. The scan-mode restriction and the closed bare-neighbour set narrow the exception; the harness change only
removes directories a plant created. Re-check after operator scope amendment 1: the fourth path pattern is one
anchored, case-sensitive, single-segment, `.md`-only pattern under the same bare-match rule and scan-mode restriction;
no other relaxation, still Pass.

## Design

### D1. Where the exception lives (research R1, R5)

A new frozen export in `scripts/hygiene/rules.mjs`, separate from `ALLOW_LIST`:

```text
RULE_EXCEPTIONS = frozen [ frozen {
  rule: 'private-repo-ref',
  filePatterns: frozen [ four anchored RegExps of FR-002 ],
  scope: 'bare organisation-name matches only; reference forms stay findings',
  reason: '<rationale + sunset, no id>',
} ]
```

The fourth pattern (operator scope amendment 1) is `^docs/governance/[a-z0-9][a-z0-9-]*-approvals\.md$`, no flags:
one segment directly under `docs/governance/`, a lower-case stem that is non-empty and does not start with `-`, and the
literal lower-case suffix `-approvals.md`. It sits in the same entry as the three flow-record patterns, so the
exception stays one rule exception with one scope, one reason and one sunset; the `reason` names the governance
approvals files next to the flow records.

`ALLOW_LIST` keeps exactly its one path-rule entry, so `isAllowed`, `stripAllowed` and the test "the allow-list holds
only the vendored README example" are untouched. `--list-allowed` prints the `ALLOW_LIST` lines first (unchanged
format), then one line per rule exception:
`<rule>  <filePatterns sources joined by ' | '>  <scope>  (<reason>)`.

### D2. The rule change (research R2, R3)

`scanText(file, text, options)` gains one option, `options.operatorRecords` (default `false`). It is passed only to
`publicRepoLineFindings(file, n, lineText, repoMatchers, operatorRecords)`:

```text
ownerHit = PRIVATE_OWNER.test(lineText)
           && !(operatorRecords && isOperatorRecord(file) && onlyBareOwner(lineText))
if (ownerHit || repoMatchers.some(...)) → finding (unchanged message)
```

- Scan mode (PLAN-SECURITY-1-002, decision (a)): in `scripts/check-hygiene.mjs`, only the repository scan call,
  `scanFiles(files.map(...), ..., { names, privateRepos, operatorRecords: true })` over `listFiles(root)` (git
  output), sets the option. The built-output scan of `DEFAULT_STATIC`, `--scan-dir` and every `--record` path do not,
  so they keep today's behaviour whatever path they are given; a record draft or PR body checked with `--record` is
  held to the full rule.
- `isOperatorRecord(file)`: `RULE_EXCEPTIONS[0].filePatterns.some((re) => re.test(file))`; with the fourth pattern it
  is also true for a governance approvals file. With the option set, `file`
  is always the repository-relative, forward-slash path git prints (confirmed in R3), so `./x`, backslashes, `..`
  segments or case variants never reach it.
- `onlyBareOwner(lineText)` (PLAN-SECURITY-1-001, decision (b)): iterate a global, case-insensitive copy built from
  `PRIVATE_OWNER.source` (no second copy of the id). For each match at index `i` with length `L`, it is bare only if
  all three hold; otherwise it is a reference form and the function returns false:
  - before: `i === 0`, or `lineText[i - 1]` is one of space, `"`, `'`, `|`, `(`, backtick, or
    `lineText.slice(i - 6, i) === 'human:'` (case-sensitive);
  - after: `i + L === lineText.length`, or `lineText[i + L]` is one of space, `"`, `'`, `|`, `)`, `,`, `;`, backtick,
    or it is `.` or `:` and `lineText[i + L + 1]` is not `[A-Za-z0-9]` (absent counts as not);
  - the whitespace-delimited token holding the match does not contain `://`.
  This is fail closed: a tab, `*`, `[`, `=`, `/`, `\`, `&`, `%`, `@`, `org:`/`user:` (any `:` before but `human:`) and
  any match in a URL are reference forms. It covers FR-004's three forms and the two of SPEC-1-05 (`<id>:main`,
  `\<id>`). CRLF needs nothing: `scanText` splits on `/\r?\n/`.
- `@<id>/…` is never matched by `PRIVATE_OWNER` (its look-behind excludes `@`), so it never reaches the check and
  stays a non-finding in records and elsewhere (pinning test T-AT below). The look-behind is not changed.

### D3. Tests (written first; Phase 1 red commit)

New file `scripts/hygiene/operator-id.test.mjs` (picked up by `node --test scripts/hygiene`). The id is assembled
from fragments exactly as `public-repo.test.mjs` does; test titles avoid bracketed rule ids.

Import style (PLAN-FRESH-1-001): the file imports the rules as a namespace, `import * as rules from './rules.mjs'`,
and reads `rules.RULE_EXCEPTIONS` and `rules.scanText`. A named import of `RULE_EXCEPTIONS` would be a `SyntaxError`
before D1 exists, so no test in the file would run and `story-test.sh` would classify the run as unusable (exit 2),
which `tdd-check.sh` rejects. Helpers: `repoScan(file, text)` is `rules.scanText(file, text, { operatorRecords: true })`
(what the repository scan passes after D2); `plainScan(file, text)` passes no option (what `--record` passes).

- **T-ALLOW** (US1, SC-001), through `repoScan`: the bare id is no finding in `triage/011-x.md` (frontmatter
  `decided_by: "human:<id>"`, prose), `specs/011-x/approvals.md` and `ops/002-y/approvals.md` (Operator and Note
  cells), a multi-row `approvals.md` (several gate rows, `human:<id>` in every Operator cell and the id in a Note
  cell), `specs/011-x/spec.md`, `specs/011-x/plan.md`, `ops/002-y/op.md`, `specs/011-x/reviews/phase-1/round-1.md`,
  `specs/011-x/reviews/phase-1/round-1-fixes.md`, `specs/011-x/reviews/phase-1/operator-accepted.md`,
  `ops/002-y/reviews/phase-1/operator-accepted.md` (`accepted_by: "human:<id>"`),
  `specs/011-x/reviews/squad/round-1/refute.md`, `specs/011-x/reviews/spec/check-1.md`,
  `specs/011-x/checklists/requirements.md`, and `docs/governance/scorecard-approvals.md` (operator scope amendment 1:
  a gate-row table whose Operator cell is `human:<id>` and whose Note cell holds the bare id); in upper, lower and
  mixed case; the same text with CRLF. One case per bare
  neighbour of D2: line start and end, ` <id> `, `"<id>"`, `'<id>'`, `| <id> |`, `(<id>)`, a backticked id,
  `human:<id>`, `<id>,`, `<id>;`, `<id>.` at line end, `<id>. Next`, `<id>: x`, `<id>:` at line end.
- **T-PATH** (US2 sc. 1-4, SC-002), through `repoScan`: every path in US2 scenarios 1-4 yields `private-repo-ref` for
  the bare id, including `specs/011-x/contracts/x.md`, `ops/002-y/plants/x.md`, `specs/011-x/fixtures/a.md`, the
  `.json`, `.yaml`, `.mjs`, `.sh`, `.txt`, `base.sha` files, the READMEs, `triage/notes.md`, `triage/sub/001-x.md`,
  `specs/x.md` and the near-miss paths (`Specs/…`, `….MD`, `xspecs/…`, `docs/specs/…`, `specs/1-x/…`,
  `specs/001_X/…`, `triage/011-x.markdown`, `./specs/011-x/spec.md`); and the `docs/governance/` negatives of US2
  sc. 6 (operator scope amendment 1): `docs/governance/scorecard.md`, `docs/governance/x-approvals.json`,
  `docs/governance/sub/x-approvals.md`, `docs/governance/Scorecard-approvals.md`, `docs/governance/-approvals.md`,
  `docs/governance/scorecard-approvals.MD`, `docs/Governance/scorecard-approvals.md`,
  `docs/governance/scorecard-approvals.md.bak`, plus `./docs/governance/scorecard-approvals.md`.
- **T-MODE** (US2 sc. 5, FR-002, PLAN-SECURITY-1-002): `plainScan('specs/011-x/approvals.md', <bare human:<id> row>)`
  and `plainScan('docs/governance/scorecard-approvals.md', <bare human:<id> row>)` each yield `private-repo-ref`.
  End to end, in a throwaway git repository (the `repo()` pattern of `hygiene.test.mjs`) holding
  `specs/011-x/approvals.md` and `docs/governance/scorecard-approvals.md`, each with only the bare `human:<id>` row,
  the test asserts on stdout, as the existing `repo()` tests do, and not on the exit code (PLAN-FRESH-2-001: such a
  repository always exits 1 on its unrelated `[lockfile]`, `[vendor-integrity]` and `[workflow-missing]` findings,
  which the repository scan reports in every mode, `--record` included): `check-hygiene.mjs --root <dir>` prints no
  `[private-repo-ref]` line for either file (the repository scan sets the option), and
  `check-hygiene.mjs --root <dir> --record specs/011-x/approvals.md` prints the line
  `[private-repo-ref] specs/011-x/approvals.md` exactly once (the `--record` pass never sets the option; the
  repository-scan pass before it reports nothing for that file).
- **T-REF** (US3, SC-002), through `repoScan`: in an allowed record, each of these is a finding: `<id>/<name>`,
  `github.com/<id>`, `https://github.com/<id>/x`, `git@github.com:<id>/x`, `<id>.github.io`, `<id>:main`, `\<id>`;
  the security lens's forms `org:<id>`, `user:<id>`, `https://github.com/search?q=org:<id>+x`, `?owner=<id>&repo=x`,
  `<id>&#47;x`, `<id>%2Fx`, `<id>\/x`, `<id>@users.noreply.github.com`; a match in a `scheme://` token whose
  neighbours are otherwise bare (`https://example.com/a(<id>)`); a tab before the id, `**<id>**`, `[<id>]`; a line that
  starts with a bare `human:<id>` Operator cell and has `<id>/<name>` in the Note cell; a line with one bare and one
  reference match; the prefix in another letter case, `Human:<id>` and `HUMAN:<id>` (operator request after spec
  check 4, SPEC-4-01: `human:` is case-sensitive, so a differently cased prefix is a `:` before the id other than
  `human:`, a reference form). The same Operator-cell-plus-reference row (`<id>/<name>`, and
  `https://github.com/<id>/x`) in `docs/governance/scorecard-approvals.md` is a finding (US3 sc. 5).
- **T-OTHER** (US3 sc. 3-4, FR-005, FR-006): in an allowed record, a built-in former repository name and an
  `HYGIENE_PRIVATE_REPOS` name are findings; a line with a bare id plus a private host, a credential shape or a sandbox
  path keeps that rule's finding.
- **T-AT** (pinning, operator request): `@<id>/name` (and `'@<id-lower>/mission-ui'`) is no `private-repo-ref`
  finding in `specs/011-x/plan.md` and in `docs/x.md` and `packages/x/a.ts`.
- **T-LINK** (FR-014): `checkSymlinks([{ path: 'specs/011-x/spec.md', target: '../../docs/x.md', real: 'docs/x.md' }], tracked)`
  and the same for `triage/011-x.md` and `ops/002-y/approvals.md` each return one `symlink` finding.
- **T-LIST** (FR-008): `rules.RULE_EXCEPTIONS` is frozen (array, entries and pattern arrays), has exactly one entry for
  `private-repo-ref` with four patterns, and the `.source` of each pattern, in order, equals the FR-002 text of that
  pattern with each `/` written `\/` as `RegExp.prototype.source` prints it (so the capturing `(specs|ops)` and
  `(reviews|checklists)` of FR-002, not a non-capturing variant; PLAN-FRESH-2-002), with no flags; and neither its
  `JSON.stringify` (patterns as sources) nor the `--list-allowed` output matches `PRIVATE_OWNER`.
- **T-PLANT-CONTROL** (US4 sc. 3, FR-009, PLAN-CI-PERF-1-002), bound to the descriptor, not to hand-written text: the
  test loads `gates/plants/hygiene/plant.json`, takes the three new plants by their `expectFailPattern`, and runs each
  generator (`sh -c`) in a fresh temporary directory. For (b) it reads the file at the plant's `target` and asserts
  `repoScan(target, text)` has exactly one `private-repo-ref` finding, and none once the reference form (`<id>/x`,
  assembled in the test) is replaced by `x`, the bare `human:<id>` Operator cell kept. It asserts that (b)'s target
  matches one of `rules.RULE_EXCEPTIONS[0].filePatterns`, and that (a)'s and (c)'s targets match none.

New gate-proof test in `scripts/gate-proof/gate-proof.test.mjs` (PLAN-CI-PERF-1-001, decision (b)):

- **T-RESTORE-DIRS**: in a scratch repository (`scratchRepo` of that file) with a tracked `ops/001-a/x.md`, a plant
  with two generator overlays writing `ops/999-p/approvals.md` and `ops/999-p/contracts/x.md` and one writing
  `ops/001-a/new.md`, applied with `applyPlant(dir, dir, plant, created)` and restored with
  `restorePlant(dir, written, created)`: `created` is `[ops/999-p, ops/999-p/contracts]` after apply (the shallower
  first, so the test pins the depth sort of D4, not the push order); afterwards `ops/999-p/` does not exist,
  `ops/001-a/` and `ops/` still exist, and `git status --porcelain` is empty. A second case leaves an untracked extra file in `ops/999-p/` before restore:
  that directory is kept (not empty) and the file survives.

Existing tests changed (FR-008, SC-005), in the same red commit:

- `scripts/hygiene/hygiene.test.mjs` "--list-allowed prints the one entry…": expect two lines; the first unchanged,
  the second starting `private-repo-ref ` and containing the `.source` of each of the four patterns (taken from
  `rules.RULE_EXCEPTIONS[0].filePatterns`, whose sources T-LIST pins to the FR-002 text), joined by ` | ` as D1
  prints them. Retitled accordingly.
- `scripts/hygiene/hygiene.test.mjs` plant descriptor test: three new `expectFailPattern` values appended at the end
  of the list (D4), so `plants[14]`, `plants.slice(7, 14)`, `plants.slice(15, 17)` and `plants[17]` keep their
  meaning; add an assertion that each new plant's generator creates its directory and writes exactly its target.
- `ALLOW_LIST.length === 1` (`hygiene.test.mjs` "the allow-list holds only the vendored README example") is **not**
  changed, because the exception is not in `ALLOW_LIST` (D1).
- The existing `applyPlant`/`restorePlant` tests in `gate-proof.test.mjs` are not changed: the new parameter is
  optional and the return value stays the list of written targets.

Red state: every test file loads (namespace import; `applyPlant` and `restorePlant` already exist). Before D1, D2 and
D4 only these fail, on assertions (exit 1): T-ALLOW, T-MODE's end to end half (the `--root <dir>` run still prints a
`[private-repo-ref]` line for both files, and the `--record` run prints the approvals line twice, once from the
repository scan and once from the record; the two `plainScan` assertions already pass), T-LIST, T-PLANT-CONTROL (no new
plants yet), T-RESTORE-DIRS, and the two edited existing tests. The rest pass and pin today's behaviour.
`tdd-check.sh` records it.

### D4. Plants and harness (research R4)

Appended to `gates/plants/hygiene/plant.json`, same `gate` and `ciCommand` as the other hygiene plants, each a
`generator` that assembles the id from fragments at run time and writes one new untracked file:

| # | target | content | expectFailPattern |
|---|---|---|---|
| a | `plant-hygiene-operator-id.txt` | `operator <id>` (bare) | `[private-repo-ref] plant-hygiene-operator-id.txt` |
| b | `ops/999-plant-hygiene/approvals.md` | approvals header + a row with Operator `human:<id>` and Note `moved to <id>/x` | `[private-repo-ref] ops/999-plant-hygiene/approvals.md` |
| c | `ops/999-plant-hygiene/contracts/x.md` | `operator <id>` (bare) | `[private-repo-ref] ops/999-plant-hygiene/contracts/x.md` |

Number `999`: three digits (FR-002), unused by any op or spec, and far from the sequence the flow assigns. Generators
for (b) and (c) call `mkdirSync(dirname(target), { recursive: true })` before `writeFileSync('<target>', …)`. In a
`leg` run the planted files are untracked, so the repository scan (git `-co` listing) scans them with the exception
applied, and (b) fails only through its reference form.

Harness (`scripts/gate-proof/lib.mjs`, PLAN-CI-PERF-1-001 decision (b)): `op-new.sh` numbers a new op from the
`ops/[0-9]*-*/` directories on disk, so a leftover `ops/999-plant-hygiene/` from `gate-proof.mjs leg` in a working
checkout would make the next op `ops/1000-…`. Therefore:

- `applyPlant(cwd, plantRoot, plant, created = [])`: before applying a `source` or `generator` overlay, it pushes onto
  `created` every ancestor directory of `o.target` below `cwd` that does not exist yet. The push order carries no
  meaning: across overlays a shallower directory can come before a deeper one (T-RESTORE-DIRS gives
  `[ops/999-p, ops/999-p/contracts]`). The return value (the written targets) is unchanged. `edits` overlays create
  nothing.
- `restorePlant(cwd, targets, created = [])`: after restoring the files as today, it takes a copy of the whole
  `created` list sorted by path depth descending (number of `/`-separated segments, most first; equal depths in any
  order) and removes each directory in that order, only if it exists and is empty (`rmdirSync`; a non-empty or
  missing directory is left alone). So every child is tried before its parent, whatever the push order. A directory
  that existed before the plant ran is never in `created`, so it is never removed.
- `runLeg`: declares `const created = []` per plant before `try`, passes it to both calls, so a generator that fails
  after creating directories is cleaned up too.

Every other plant writes to existing directories or to the root, so its `created` stays empty and its behaviour is
unchanged. `local` runs in a throwaway worktree that `localGateRun` removes, so it never left anything; `leg` in a
working checkout now leaves no directory either.

### D5. Docs

`docs/hygiene.md`:

- rule table, `private-repo-ref` row (PLAN-DOCS-HYGIENE-1-004): the Rejects cell's "the bare organisation name"
  becomes "the bare organisation name outside markdown flow records and governance approvals files". The Notes cell
  adds: "the bare organisation name passes in markdown flow records (`triage/NNN-*.md`; `*.md` at the top of
  `specs/NNN-*/` or `ops/NNN-*/` and under their `reviews/` and `checklists/`) and in the governance approvals files
  (`docs/governance/<name>-approvals.md`, one level, lower-case name, `.md` only; mission #52's scorecard gate rows) in
  the repository scan only, and only between the listed bare neighbours; every other
  form (`name/…`, `…/name`, `name.host`, `name:ref`, `org:name`, `owner=name`, encoded slashes, `name@…`, URLs) stays
  a finding; see [allow-list policy](#allow-list-policy)".
- allow-list policy (PLAN-DOCS-HYGIENE-1-003): lines 60-64 are rewritten to describe both shapes. A path entry names
  one file and one line pattern (the vendored README entry). A rule exception names one rule, anchored path patterns,
  its scope, a reason with rationale and sunset, and the operator approval, and is listed by `--list-allowed`. The
  sentence "the scope of each rule is in the rule, not in an exemption" is qualified accordingly. "The allow-list has
  one entry" becomes "one path entry and one rule exception". A new paragraph states the exact path rule (all four
  patterns; the fourth, `docs/governance/*-approvals.md`, added by operator scope amendment 1 for mission #52's
  scorecard gate rows, and every other file under `docs/governance/` stays a finding), the
  repository-scan-only scope (`--record` and `--scan-dir` never apply it, so a PR body or draft is checked in full),
  the closed list of bare neighbours, the rationale (VIII records operator decisions with the operator's id, which
  equals the former organisation name, and the governance approvals files record operator gate answers the same way;
  VII is kept by confining the allowance to markdown records and to bare occurrences), the sunset (FR-011), the
  symlink note (committed links fail the `symlink` rule; an untracked link at a record path is a local-only gap), and that `--list-allowed` prints it.
- rule-table cells hold no raw `|`, inside a code span or not (PLAN-FRESH-2-003): markdown-it, the repository's
  renderer, cuts a GFM table cell at a raw pipe, so the Rejects and Notes cells above write alternatives in words
  (`specs/NNN-*/` or `ops/NNN-*/`), and any pipe a cell must show is escaped as `\|`. Quickstart step 8 checks the
  rendered row.
- Redacting section (PLAN-DOCS-HYGIENE-1-002): the row "a person's name, login or actor value → `<user>`" gains the
  exception "except the operator's id in the operator-decision fields and prose of markdown flow records and of the
  governance approvals files `docs/governance/*-approvals.md` (see
  [allow-list policy](#allow-list-policy)), which constitution VIII requires and which is never rewritten". A new row:
  "the former organisation in a reference form inside a record → a description, or the public repository it now
  names".
- plants paragraph: the three new plants, and that restoring a plant removes the directories it created.

`README.md` (PLAN-DOCS-HYGIENE-1-001): the bullet at lines 643-646 ("No allow-list; … `pnpm hygiene --list-allowed`
prints nothing") is rewritten: CLI state files are still scanned like everything else and nothing exempts them;
`pnpm hygiene --list-allowed` prints the vendored README path entry and the `private-repo-ref` record exception; link
`docs/hygiene.md#allow-list-policy`.

### D6. Pull request description (PLAN-CORRECTNESS-1-003)

The landing pass (`/ocelle-land`) copies this section into the PR body under a heading "Hygiene exception" (FR-010,
constitution Governance). It never names the id:

> **Hygiene exception (constitution Governance).** Rule `private-repo-ref` no longer reports the bare former
> organisation name, which is also the operator's GitHub id, in markdown flow records and in the governance approvals
> files `docs/governance/*-approvals.md` (mission #52's scorecard gate rows; operator scope amendment of 2026-12-21).
> **Scope**: repository scan only (not `--record` or `--scan-dir`); paths `^triage/[0-9]{3,}-[a-z0-9-]+\.md$`,
> `^(specs|ops)/[0-9]{3,}-[a-z0-9-]+/[^/]+\.md$`,
> `^(specs|ops)/[0-9]{3,}-[a-z0-9-]+/(reviews|checklists)/(?:[^/]+/)*[^/]+\.md$` and
> `^docs/governance/[a-z0-9][a-z0-9-]*-approvals\.md$`; every other file under `docs/governance/` stays a finding;
> a match is allowed only between the listed bare neighbours; every reference form (`name/…`, `…/name`, `name.` + letter or digit, and every other
> neighbour or URL) stays a finding, records included. The repository-name matchers and all other rules are unchanged.
> **Rationale**: constitution VIII records operator decisions with the operator's id, in flow records and in the
> governance gate rows alike; constitution VII is kept by confining the allowance to these markdown records and bare
> occurrences.
> **Sunset**: the exception is removed when the organisation pattern is removed from the rules or no longer matches
> the operator's recorded id (FR-011).
> Listed by `node scripts/check-hygiene.mjs --list-allowed`; documented in `docs/hygiene.md#allow-list-policy`.

Quickstart step 6 checks the body with `--record` before the PR is opened (SC-004's PR-description clause).

## Project Structure

### Documentation (this feature)

```text
specs/011-hygiene-operator-id-exception/
├── spec.md
├── plan.md              # this file
├── research.md          # Phase 0
├── data-model.md        # Phase 1
├── quickstart.md        # Phase 1
├── checklists/requirements.md
├── reviews/             # spec checks, squad rounds, operator amendment notes, phase reviews
└── tasks.md             # /speckit-tasks
```

No `contracts/`: the change has no external interface beyond the `--list-allowed` line, specified in D1.

### Source Code (repository root)

```text
scripts/hygiene/rules.mjs              # RULE_EXCEPTIONS (four path patterns), isOperatorRecord, onlyBareOwner, operatorRecords option
scripts/check-hygiene.mjs              # --list-allowed prints RULE_EXCEPTIONS; repository scan sets operatorRecords
scripts/hygiene/operator-id.test.mjs   # new (red first)
scripts/hygiene/hygiene.test.mjs       # --list-allowed count, plant descriptor list
scripts/gate-proof/lib.mjs             # applyPlant/restorePlant/runLeg: remove plant-created directories
scripts/gate-proof/gate-proof.test.mjs # T-RESTORE-DIRS (red first)
gates/plants/hygiene/plant.json        # three plants
docs/hygiene.md                        # rule table, allow-list policy, redaction table, plants
README.md                              # hygiene allow-list bullet
```

**Structure Decision**: one phase. The change is one rule with its tests, listing, plants, the harness cleanup the
plants need, and docs; splitting it would leave a phase whose tests cannot go green alone (the plant tests need both
the rule and the harness change). All tests are Node `node:test` files under `scripts/`; the phase has no Rust code.

## Complexity Tracking

No constitution violation to justify. The exception itself is recorded under Governance (D5, D6).
