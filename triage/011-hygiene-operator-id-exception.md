---
triage: 011
issues: []
decision: mission
class: governance-security
areas: [security, ci-perf, docs-hygiene]
target: "hygiene-operator-id-exception"
in_scope: []
out_of_scope: [61]
semver: patch
spec_prompt: "Let the private-repo-ref hygiene rule accept the bare PRIVATE_OWNER match (the operator id) in markdown flow records only (triage/NNN-*.md; *.md at the top of specs|ops/NNN-*/ and under its reviews/ and checklists/), decided by file path, while the id outside those files and any org or repo reference form of it (id/name, github.com/id, id.host) stay findings everywhere, test-first with gate-proof plants (operator answer 'Allow in flow records' 2026-12-21, no issue; triage 011)"
status: approved
decided_by: "human:MOES-Media"
decided_at: 2026-12-21T16:22:01Z
---
# Triage 011: Structural hygiene exception for the operator id in flow records

## Issues read

No GitHub issue. The input is an operator note relayed by the orchestrator (2026-12-21) with the operator's decision
"Separate PR first". The record format has no "no issue" value, so `issues: []` and `in_scope: []` say that;
`status.sh` does not read `issues`. The number 011 was given by the orchestrator, because parallel lanes share the
numbering (#61). It is not the highest number plus one on this branch.

The note says: the `private-repo-ref` rule (`scripts/hygiene/rules.mjs`, `PRIVATE_OWNER`) flags the former private
organisation's name. The operator's GitHub id is the same string. The flow writes that id into its records:

- `decided_by: "human:<id>"`, set by `decide.sh` in the frontmatter of triage records;
- `accountable:` in `op.md`, which `op-new.sh --scaffold` copies from `decided_by`;
- the Operator column (`human:<id>`) of the `approvals.md` table that `tooling/speckit/bin/record-gate.sh` appends to;
- `accepted_by: "human:<id>"` in `reviews/**/operator-accepted.md`, written by the story and squad `accept.sh`;
- `reviewer: human:<id>` in an operator review round, which `story/scripts/verdict.sh` accepts.

So every lane that records an operator decision fails the hygiene gate. The operator refused to change the id.
Constitution VIII requires operator decisions to be recorded with the operator's id, while VII requires the hygiene
gate to pass. An exception reconciles the two.

**Revision (2026-12-21, still `proposed`).** The first version of this record confined the allowance to three exact
fields (`decided_by`, `accountable`, the Operator cell). The operator answered the scope fork with "Allow in flow
records": the id may appear anywhere in the flow's markdown records, including approvals Notes, fixes, review and
check files and spec prose. That answer replaces the field-only scope below. The field allowlist and the
`record-gate.sh` note guard fall away. Path confinement, the ban on reference forms, test-first, the gate-proof plant
and the review depth stand.

Read while triaging: `scripts/hygiene/rules.mjs` (`PRIVATE_OWNER`, `publicRepoLineFindings`, `scanText`,
`ALLOW_LIST`, `RECORD_FILE`); `scripts/hygiene/hygiene.test.mjs` (the plant-descriptor test, `--list-allowed` test);
`scripts/hygiene/public-repo.test.mjs`; `gates/plants/hygiene/plant.json`; `docs/hygiene.md` (rule table,
allow-list policy); `.specify/extensions/triage/scripts/{common,decide,op-new,status}.sh` and their sources under
`tooling/speckit/extensions/triage/scripts/`; `tooling/speckit/extensions/{story,squad}/scripts/accept.sh`,
`story/scripts/verdict.sh`, `squad/scripts/evidence.mjs` (the record layout: `reviews/`, `checklists/`,
`contracts/`, `lens-*.json`, `tdd-check.json`); `tooling/speckit/bin/record-gate.sh`;
`tooling/speckit/governance/classes.json`; `ops/README.md`; `.specify/memory/constitution.md` (VII, VIII, IX,
Governance).

## Related work found

| Ref | Kind | Relation | Reason |
|---|---|---|---|
| #61 | open issue | related, out of scope | Parallel missions and record numbering. It explains why this record is 011. It does not touch hygiene. |
| #42 | merged PR | origin | Added the public-repository rules, `private-repo-ref` among them. |
| #47 | merged PR | origin | Added the flow scripts that write the id: `decide.sh`, `op-new.sh`, `record-gate.sh`, the `accept.sh` scripts. |
| #55 / #54 | merged PR / closed issue | precedent | The latest hygiene-rule change on main: test-first, with a plant, governance-security. #54 also refuses committed symlinks, which this allowance relies on. |
| #60 | open issue | unrelated | Hygiene `changed-files-gate`, a different rule. It is not folded in. |
| `ALLOW_LIST` in `rules.mjs` | code | precedent | The one existing exception: file plus line pattern. `--list-allowed` prints it, and a test asserts exactly one entry. |
| `RECORD_FILE` in `rules.mjs` | code | precedent | An existing rule already scoped by path prefix (`legacy-issue-ref`); the new allowance is scoped the same way, by path. |
| `gates/plants/hygiene/plant.json` | gate proof | to extend | The `private-repo-ref` plant assembles the name from fragments. New plants must do the same. |
| other lanes' records | branches | out of scope | Records that already carry the bare id become clean once this lands; nothing already recorded is rewritten. A record that carries a reference form stays a finding for the owning lane. |

No spec or op on this branch covers this work (`specs/` does not exist; `ops/` has only a README), and no earlier
triage record does either, so there is nothing to fold into.

## Decision and class

**mission, class `governance-security`.** The operator named this class. It also follows from the paths: the hygiene
rules (`scripts/hygiene/**`) and the gate proof (`gates/**`) are hygiene and security boundaries. The work changes
what may merge. With the note guard dropped, `tooling/speckit/**` and `.specify/**` are no longer touched.

`governance-security` routes to a mission in `classes.json`, and `status.sh` rejects an `op` decision for it. So the
decision is `mission`, even though the branch is named `op-...`. The orchestrator may want to rename the branch.

Areas: `security` (hygiene rule), `ci-perf` (new hygiene plants under `gates/plants/`), `docs-hygiene`
(`docs/hygiene.md` must describe the exception). `review-plan.mjs plan governance-security --areas
security,ci-perf,docs-hygiene` gives a minimum of 12 agent calls for one phase. Squad lenses in round 1: correctness,
security, fresh, ci-perf, docs-hygiene. Review lenses: security, ci-perf, docs-hygiene. A landing review is required.

The constitution does not change. Its Governance section allows an exception with operator approval, if the pull
request records the scope, the rationale and the sunset criteria.

Semver `patch`: governance tooling only, with no product surface. The gate accepts strictly more than before, and
only in flow record files.

## Scope

In scope, as one pull request to main, test first:

1. **Record-path allowance in `scripts/hygiene/rules.mjs`.** The `private-repo-ref` rule no longer reports a
   `PRIVATE_OWNER` match when both hold:

   - **The file is a flow record**, decided only by its repository-relative path (no line-text allow pattern, no
     parsing of frontmatter or tables). The exact rule, case-sensitive, lower-case `.md` only:
     - `^triage/[0-9]{3,}-[a-z0-9-]+\.md$` (not `triage/README.md`, nothing in a subdirectory);
     - `^(specs|ops)/[0-9]{3,}-[a-z0-9-]+/[^/]+\.md$` (the markdown files at the top of a record directory:
       `spec.md`, `plan.md`, `tasks.md`, `op.md`, `approvals.md`, `research.md`, `data-model.md`, `quickstart.md`
       and the like);
     - `^(specs|ops)/[0-9]{3,}-[a-z0-9-]+/(reviews|checklists)/(?:[^/]+/)*[^/]+\.md$` (review rounds, fixes, spec
       checks, refutes, `operator-accepted.md`, `tdd-exempt.md`, checklists).

     **Excluded, so the id stays a finding there:** everything under `contracts/` and under any other subdirectory of
     a record directory (plants, fixtures, scripts, data); every non-markdown file anywhere in `specs/`, `ops/` and
     `triage/` (`.json` such as `lens-*.json` and `tdd-check.json`, `.yaml`, `.sh`, `.mjs`, `.txt`, `base.sha`);
     `ops/README.md`, `triage/README.md` and any `specs/` or `ops/` file outside an `NNN-slug/` directory. The rule is
     an allowlist of subdirectories, so a new subdirectory is excluded until someone adds it on purpose (fork 1).
   - **The match is the bare id, not a reference form.** Even inside a record file, the line is still a finding if
     any `PRIVATE_OWNER` match on it is in a repository or organisation reference form: immediately followed by `/`
     (`<id>/<name>`, `git@host:<id>/x`, a path), immediately preceded by `/` (`github.com/<id>`, any URL path), or
     immediately followed by `.` and a letter or digit (a host such as `<id>.github.io`). The spec may extend this list
     but not shorten it. `human:<id>` (preceded by `:`, followed by `"`, `|`, a space or the line end) is bare.

   The repository-name matchers (`PRIVATE_REPO_NAMES`, `HYGIENE_PRIVATE_REPOS`) are not relaxed anywhere, records
   included. No other rule changes; in particular the other rules on a line in a record file still fire.

2. **Tests first (red commit), in `scripts/hygiene/public-repo.test.mjs` or a new test file.** Not findings: the bare
   id in each kind of allowed file and position (frontmatter, an approvals row including its Note, a fixes file, a
   review round, a spec check, spec prose, `operator-accepted.md`, a checklist, a triage record; also with CRLF). Still
   findings:
   - the bare id in a non-record file (code, `scripts/`, `docs/`, `README.md`, config, `.github/`, `packages/`,
     `apps/`, `vendor/`);
   - the bare id in `specs/NNN-x/contracts/*.md`, in another subdirectory of a record directory (`plants/`,
     `fixtures/`), in a non-markdown file in a record directory (`.json`, `.yaml`, `.mjs`, `.sh`), in `ops/README.md`,
     `triage/README.md`, `triage/notes.md`, `triage/sub/001-x.md`, `specs/x.md`, and in near-miss paths
     (`Specs/001-x/spec.md`, `specs/001-x/spec.MD`, `xspecs/001-x/spec.md`, `docs/specs/001-x/spec.md`);
   - each reference form inside a record file (`<id>/<name>`, `github.com/<id>`, `https://github.com/<id>/x`,
     `git@github.com:<id>/x`, `<id>.github.io`), also when the same line carries an allowed bare `human:<id>`;
   - a former private repository name inside a record file.

   Test text assembles the id from fragments, as `rules.mjs` and the existing plant do. The id is not spelled out in
   any new place in source, tests or plants.

3. **Gate proof.** New plants in `gates/plants/hygiene/plant.json` that the proof leg must catch, generated at run time
   from fragments as untracked files:
   - the bare id in prose in a non-record file (for example `plant-hygiene-operator-id.txt`), which proves the
     allowance is confined by path;
   - a reference form (`<id>/<name>`) inside a record file (for example an untracked
     `ops/NNN-plant-hygiene/approvals.md` whose row also carries an allowed bare `human:<id>`), which proves that
     reference forms are still caught inside records.
   - Recommended third: the bare id in `ops/NNN-plant-hygiene/contracts/x.md`, which proves the subdirectory
     exclusion.

   The bare id in record prose is the negative case and lives in the unit tests, not in a plant. The plant descriptor
   test in `hygiene.test.mjs` asserts the plant list and fixed indices (`plants[14]`, `slice(7, 14)`, `plants[17]`), so
   it must be updated.

4. **Docs.** `docs/hygiene.md` gets the exception in its rule table and allow-list policy, with the exact path rule,
   the reference-form rule, the rationale and the sunset criteria the constitution asks for. The PR description
   repeats them.

5. **Visibility.** `--list-allowed` also prints the structural exception (fork 3), so every exception stays in one
   place.

Out of scope:

- Changing the operator id (refused by the operator).
- Any other relaxation of any hygiene rule, including the private repository names.
- Rewriting anything already recorded. Existing records with the bare id become clean when this lands.
- Any change to `record-gate.sh`, `decide.sh`, `op-new.sh` or the `accept.sh` scripts: the note guard of the first
  version is dropped, since the Note column is now allowed and the hygiene gate still catches a reference form there.
- Explicit record selection and numbering (#61).

## Risks and open questions

Settled by the operator's answer: the allowance covers the flow's markdown records, not three fields; the field
allowlist and the note guard are dropped. Remaining forks for the operator at the spec gate; recommendations are
marked, not decided here.

1. **Path rule form** (new).
   - (a) *Recommended:* the allowlist above: `.md` at the top of `NNN-slug/` and under `reviews/` and `checklists/`.
     It fails closed: a new subdirectory is not allowed until someone adds it.
   - (b) A denylist: every `.md` under `NNN-slug/` except under `contracts/`. Simpler, but any future code or fixture
     directory that holds markdown is allowed silently.
2. **Review evidence in JSON** (new). `reviews/**/lens-*.json` and `tdd-check.json` are records too, written by agents.
   - (a) *Recommended:* excluded. No flow script writes the operator id into them; a lens that quotes it must redact
     it, and JSON is closer to data that tools consume.
   - (b) Included under `reviews/` only. More lenient for agents, but widens the allowance beyond markdown.
3. **Visibility.**
   - (a) *Recommended:* `--list-allowed` also prints the structural exception. The test that asserts exactly one entry
     changes to two.
   - (b) Only `docs/hygiene.md` documents it.
4. **Sunset criteria** (the constitution requires them for an exception).
   - (a) *Recommended:* the exception ends when `PRIVATE_OWNER` is removed from `rules.mjs`, or when the operator's
     recorded id no longer matches it.
   - (b) A dated review.
   - (c) Permanent, reviewed when the constitution is ratified.

Risks:

- *Path confusion.* The path is the repository-relative path the scanner already uses. The tests cover near-miss and
  case-variant paths. Committed symlinks are refused by #54, so a record-path link cannot carry another file's text;
  the spec must confirm that a link is never scanned under its own (record) path.
- *Over-wide suppression.* The suppression must drop only the `private-repo-ref` finding caused by `PRIVATE_OWNER`,
  not the line: the repository-name matchers and every other rule on the same line still fire. A test puts a private
  repository name and a credential shape on an allowed line.
- *Reference forms not enumerated.* A form not on the list (for example a percent-encoded slash) would pass in a
  record. The list is a minimum; the security lens should try to extend it, and records are prose read by people.
- *CRLF.* `scanText` already splits on `\r?\n`; the reference-form check must not treat `\r` as a separator.
- *`os-username` rule.* If CI ever adds the operator id to the extra forbidden names, records fail again. That is
  intended (no other rule is relaxed) and is noted in the docs.
- *Merge order.* Lanes that already recorded decisions stay red until this lands on main and they rebase, which is why
  this goes first ("Separate PR first").
