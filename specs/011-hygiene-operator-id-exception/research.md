# Research: Hygiene exception for the operator id in flow records

"The id" is the string `PRIVATE_OWNER` (`scripts/hygiene/rules.mjs`) matches as the former private organisation; it is
never spelled out here.

## R1. Where the exception lives

- **Decision**: a new frozen export `RULE_EXCEPTIONS` in `rules.mjs`, listed by `--list-allowed` after `ALLOW_LIST`.
- **Rationale**: `ALLOW_LIST` entries are consumed by `isAllowed` (`file` + `linePattern`) and `stripAllowed`
  (`filePattern` + `stripPattern`), both only for the path rules. An entry of a third shape would be misread by
  `stripAllowed` (it tests `filePattern` and replaces `stripPattern`) and by the `--list-allowed` printer
  (`e.file ?? e.filePattern.source`, `(e.linePattern ?? e.stripPattern).source`). A separate list keeps the path
  allow-list and its test ("holds only the vendored README example", `ALLOW_LIST.length === 1`) untouched, and keeps
  every exception printed by one command (FR-008).
- **Alternatives**: a fourth `ALLOW_LIST` shape with a `rule` field (rejected: touches `isAllowed`/`stripAllowed` and
  their test for no gain); documentation only (rejected by the operator at triage: fork 3 (a)).

## R2. Bare vs reference form

- **Decision** (squad round 1, PLAN-SECURITY-1-001, operator decision (b)): per match of a global copy of
  `PRIVATE_OWNER` (built from `PRIVATE_OWNER.source`, flags `gi`), the match is bare only if the character before it
  is the line start, a space, `"`, `'`, `|`, `(` or a backtick, or the six characters before it are exactly `human:`;
  the character after it is the line end, a space, `"`, `'`, `|`, `)`, `,`, `;` or a backtick, or `.`/`:` not followed
  by an ASCII letter or digit; and its whitespace-delimited token holds no `://`. Every other match is a reference
  form, and any reference-form match makes the whole line a finding.
- **Rationale**: the first design listed four reference forms and called everything else bare. The security lens
  showed common organisation references that list missed (`org:<id>`, `user:<id>`, `owner=<id>`, `<id>&#47;x`,
  `<id>%2Fx`, `<id>\/x`, `<id>@…`), against the plan's fail-closed constraint. A closed set of bare neighbours covers
  FR-004's three forms, the two of SPEC-1-05 (`<id>:main`, `\<id>`) and every spelling nobody listed. The set covers
  what the flow writes: frontmatter `decided_by: "human:<id>"`, table cells `| human:<id> |`, prose `by <id>.`, YAML
  keys `<id>: x`. A trailing sentence `.` (end of line or followed by a space) stays bare.
- **Cost**: legitimate record prose with any other neighbour (a tab, `**<id>**`, `[<id>]`, an uppercase `HUMAN:`) is
  a finding; the author rewrites it in the bare form. The docs list the neighbours.
- **Alternatives**: extend the denylist (fork option (a), rejected by the operator: unforeseen spellings would still
  pass); a line-level negative regex (rejected: the spec forbids a line-text allow pattern; a per-match check is what
  decides); parsing frontmatter or table cells (rejected by the operator's widened scope).

## R3. The path the rule sees

- **Decision** (squad round 1, PLAN-SECURITY-1-002, operator decision (a)): `isOperatorRecord(file)` tests the `file`
  argument of `scanText`, and the exception applies only when the caller passes `operatorRecords: true`, which only
  the repository scan of `check-hygiene.mjs` does.
- **Rationale**: the repository scan lists files with `git ls-files -co --exclude-standard -z` and passes each path
  as git prints it: repository-relative, forward slashes, no `./` and no `..`. Every existing path-scoped rule
  (`RECORD_FILE`, `EMAIL_SCOPE`, `KITTIFY_FILE`) relies on the same form. `--record` passes its argument verbatim
  (`check-hygiene.mjs:264-267`), so `specs/001-x/reviews/../../../README.md` would match the third FR-002 pattern, and
  a PR draft kept under a record path would get the allowance although `--record` is the documented check for text
  bound for a PR. Restricting the exception to the git-listed scan removes both; `--scan-dir` and the built-output
  scan never see flow records anyway.
- **Alternatives**: keep `--record` eligible with a canonical-path check (fork option (b), rejected by the operator).
- **Symlinks** (FR-014): `readText` uses `readFileSync`, which follows links, so a link's target text is scanned
  under the link's path. Committed links are reported by `checkSymlinks` unless their path matches a
  `SYMLINK_ALLOW_GLOBS` entry; none covers `specs/`, `ops/` or `triage/`, so a committed link at a record path is a
  `symlink` finding. Untracked links are not in the index; that local-only gap is documented, not fixed (operator
  answer, spec check 1).

## R4. Plants and cleanup

- **Decision**: three generator plants appended at the end of `gates/plants/hygiene/plant.json`; (b) and (c) under
  `ops/999-plant-hygiene/`; generators `mkdirSync(..., { recursive: true })` then `writeFileSync`. The harness
  removes the directories a plant created (squad round 1, PLAN-CI-PERF-1-001, operator decision (b)):
  `applyPlant` records the target's missing ancestor directories before a `source` or `generator` overlay, and
  `restorePlant` removes the whole recorded list sorted by path depth descending (children before parents, whatever
  order the overlays recorded them in), each only once empty.
- **Rationale**: `restorePlant` removes an untracked target with `rmSync(force)` but left its directories. An empty
  directory is invisible to `git status --porcelain` and `git ls-files`, but `op-new.sh` (both copies) numbers the
  next op from the `ops/[0-9]*-*/` directories on disk, so a leftover `ops/999-plant-hygiene/` after
  `gate-proof.mjs leg` in a working checkout would make the next op `ops/1000-<slug>`. `local` runs in a throwaway
  worktree that `localGateRun` removes, so only `leg` was affected. Only directories that did not exist before the
  plant ran, and only empty ones, are removed, so no other plant and no pre-existing directory is touched.
  Appending keeps the fixed indices of the descriptor test (`plants[14]`, `slice(7, 14)`, `slice(15, 17)`,
  `plants[17]`). `999` matches FR-002's `[0-9]{3,}` and is unused.
- **Alternatives**: a plant that creates no numbered directory (fork option (a), rejected: needs a spec amendment of
  US4 sc. 2 and FR-009); keep the harness and document a manual cleanup (fork option (c), rejected by the operator);
  a lower number such as `900` (no difference; `999` is the most obviously synthetic).

## R5. Governance approvals files (operator scope amendment 1)

- **Decision** (operator scope amendment 1, 2026-12-21, relayed by the orchestrator after squad round 1): a fourth
  pattern `^docs/governance/[a-z0-9][a-z0-9-]*-approvals\.md$` in the same `RULE_EXCEPTIONS` entry, under the same
  bare-match rule (R2) and the same repository-scan-only restriction (R3).
- **Rationale**: mission #52's scorecard records operator gate answers in `docs/governance/*-approvals.md` (first one:
  `docs/governance/scorecard-approvals.md`), with the operator's id in the Operator cell, exactly as the flow's
  `approvals.md` does; without the pattern those files would fail the gate. The operator limited the amendment to
  markdown files matching exactly this one glob. The pattern reads the glob closed: one segment (no `/` in the name),
  case-sensitive lower-case `.md`, and a stem of the existing record-name alphabet `[a-z0-9-]` that is non-empty and
  does not start with `-`, so `-approvals.md`, `Scorecard-approvals.md` and hidden names are not allowed. Keeping it
  in the one existing entry keeps one scope, one reason, one sunset and one `--list-allowed` line.
- **Alternatives**: a second `RULE_EXCEPTIONS` entry (rejected: same rule, scope and sunset; a second line adds
  nothing and changes T-LIST's single-entry shape); `[^/]+-approvals\.md` (rejected: admits upper case, spaces, a
  leading `-` or `.`, wider than the operator's lower-case glob); any other file under `docs/governance/` (not
  allowed by the operator).
- **State**: `docs/governance/` does not exist on `main`; this change creates no file there. The tests use in-memory
  paths and a throwaway repository.

## R6. Secrets

- Neither `HYGIENE_FORBIDDEN_NAMES` nor `HYGIENE_PRIVATE_REPOS` contains the id (operator answer, spec check 1), so the
  `os-username` rule and the repository-name matchers do not interfere in CI.
