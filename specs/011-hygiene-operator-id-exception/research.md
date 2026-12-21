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

- **Decision**: per match of a global copy of `PRIVATE_OWNER` (built from `PRIVATE_OWNER.source`, flags `gi`), a
  reference form is: next char `/`; previous char `/` or `\`; next char `.` followed by `[A-Za-z0-9]`; next char `:`
  followed by `[A-Za-z0-9]`. Any reference-form match makes the whole line a finding.
- **Rationale**: FR-004's three forms cover `<id>/<name>`, every URL path (`github.com/<id>`), scp remotes
  (`git@github.com:<id>/x`: next char `/`) and hosts (`<id>.github.io`). The spec check (SPEC-1-05) suggested GitHub's
  `owner:branch` label and a backslash path; both are cheap and fail closed. `human:<id>` has the `:` before the
  match, and a YAML key `<id>: x` has a space after `:`, so both stay bare. A trailing sentence `.` (end of line or
  followed by a space) stays bare.
- **Alternatives**: a line-level negative regex (rejected: the spec forbids a line-text allow pattern; a per-match
  check is what decides); parsing frontmatter or table cells (rejected by the operator's widened scope).

## R3. The path the rule sees

- **Decision**: `isOperatorRecord(file)` tests the `file` argument of `scanText`, unchanged.
- **Rationale**: `check-hygiene.mjs` lists files with `git ls-files -co --exclude-standard -z` and passes each path
  as git prints it: repository-relative, forward slashes, no `./`. Every existing path-scoped rule (`RECORD_FILE`,
  `EMAIL_SCOPE`, `KITTIFY_FILE`) relies on the same form. Case-variant and near-miss spellings therefore never match
  the anchored patterns.
- **Symlinks** (FR-014): `readText` uses `readFileSync`, which follows links, so a link's target text is scanned
  under the link's path. Committed links are reported by `checkSymlinks` unless their path matches a
  `SYMLINK_ALLOW_GLOBS` entry; none covers `specs/`, `ops/` or `triage/`, so a committed link at a record path is a
  `symlink` finding. Untracked links are not in the index; that local-only gap is documented, not fixed (operator
  answer, spec check 1).

## R4. Plants and cleanup

- **Decision**: three generator plants appended at the end of `gates/plants/hygiene/plant.json`; (b) and (c) under
  `ops/999-plant-hygiene/`; generators `mkdirSync(..., { recursive: true })` then `writeFileSync`; no harness change.
- **Rationale**: `applyPlant` runs the generator and records `o.target`; `restorePlant` removes an untracked target
  with `rmSync(force)`. The empty directories left behind are invisible to `git status --porcelain` (the local
  clean-after check) and to `git ls-files`, so the leg stays clean and later scans are unaffected. Appending keeps
  the fixed indices of the descriptor test (`plants[14]`, `slice(7, 14)`, `slice(15, 17)`, `plants[17]`).
  `999` matches FR-002's `[0-9]{3,}` and is unused.
- **Alternatives**: teach `restorePlant` to remove created directories (rejected: widens the change into the
  gate-proof harness, which other gates share); a lower number such as `900` (no difference; `999` is the most
  obviously synthetic).

## R5. Secrets

- Neither `HYGIENE_FORBIDDEN_NAMES` nor `HYGIENE_PRIVATE_REPOS` contains the id (operator answer, spec check 1), so the
  `os-username` rule and the repository-name matchers do not interfere in CI.
