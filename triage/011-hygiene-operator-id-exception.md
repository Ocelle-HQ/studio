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
spec_prompt: "Let the private-repo-ref hygiene rule accept the operator id only as the exact value human:<id> in the decided_by frontmatter of triage/NNN-*.md, the accountable frontmatter of specs|ops/NNN-*/op.md and the Operator column of specs|ops/NNN-*/approvals.md, parsed structurally, test-first with a gate-proof plant, and flagged everywhere else (operator note 2026-12-21, no issue; triage 011)"
status: proposed
---
# Triage 011: Structural hygiene exception for the operator id in the flow's operator fields

## Issues read

No GitHub issue. The input is an operator note relayed by the orchestrator (2026-12-21) with the operator's decision
"Separate PR first". The record format has no "no issue" value, so `issues: []` and `in_scope: []` say that;
`status.sh` does not read `issues`. The number 011 was given by the orchestrator, because parallel lanes share the
numbering (#61). It is not the highest number plus one on this branch.

The note says: the `private-repo-ref` rule (`scripts/hygiene/rules.mjs`, `PRIVATE_OWNER`) flags the former private
organisation's name. The operator's GitHub id is the same string. The flow writes that id in three places:

- `decided_by: "human:<id>"`, set by `decide.sh` in the frontmatter of triage records;
- `accountable:` in `op.md`, which `op-new.sh --scaffold` copies from `decided_by`;
- the Operator column (`human:<id>`) of the `approvals.md` table that `tooling/speckit/bin/record-gate.sh` appends to.

So every lane that records an operator decision fails the hygiene gate. The operator refused to change the id.
Constitution VIII requires operator decisions to be recorded with the operator's id, while VII requires the hygiene
gate to pass. An exception reconciles the two.

Read while triaging: `scripts/hygiene/rules.mjs` (`PRIVATE_OWNER`, `publicRepoLineFindings`, `scanText`,
`ALLOW_LIST`); `scripts/hygiene/hygiene.test.mjs` (the plant-descriptor test, `--list-allowed` test);
`scripts/hygiene/public-repo.test.mjs`; `gates/plants/hygiene/plant.json`; `docs/hygiene.md` (rule table,
allow-list policy); `.specify/extensions/triage/scripts/{common,decide,op-new,status}.sh` and their sources under
`tooling/speckit/extensions/triage/scripts/`; `tooling/speckit/bin/record-gate.sh`;
`tooling/speckit/governance/classes.json`; `.specify/memory/constitution.md` (VII, VIII, IX, Governance).

## Related work found

| Ref | Kind | Relation | Reason |
|---|---|---|---|
| #61 | open issue | related, out of scope | Parallel missions and record numbering. It explains why this record is 011. It does not touch hygiene. |
| #42 | merged PR | origin | Added the public-repository rules, `private-repo-ref` among them. |
| #47 | merged PR | origin | Added the flow scripts that write the id: `decide.sh`, `op-new.sh`, `record-gate.sh`. |
| #55 / #54 | merged PR / closed issue | precedent | The latest hygiene-rule change on main: test-first, with a plant, governance-security. |
| #60 | open issue | unrelated | Hygiene `changed-files-gate`, a different rule. It is not folded in. |
| `ALLOW_LIST` in `rules.mjs` | code | precedent | The one existing exception: file plus line pattern. `--list-allowed` prints it, and a test asserts exactly one entry. |
| `gates/plants/hygiene/plant.json` | gate proof | to extend | The `private-repo-ref` plant assembles the name from fragments. New plants must do the same. |
| other lanes' records | branches | out of scope | Their records that quote the id outside the allowed fields are corrected by the lanes that own them. |

No spec or op on this branch covers this work (`specs/` does not exist; `ops/` has only a README), and no earlier
triage record does either, so there is nothing to fold into.

## Decision and class

**mission, class `governance-security`.** The operator named this class. It also follows from the paths: hygiene rules
(`scripts/hygiene/**`), the flow (`tooling/speckit/**`, `.specify/**`) and the gate proof (`gates/**`) all belong to
it. The work changes what may merge.

`governance-security` routes to a mission in `classes.json`, and `status.sh` rejects an `op` decision for it. So the
decision is `mission`, even though the branch is named `op-...`. The orchestrator may want to rename the branch.

Areas: `security` (hygiene rule, flow scripts), `ci-perf` (new hygiene plant under `gates/plants/`), `docs-hygiene`
(`docs/hygiene.md` must describe the exception). `review-plan.mjs plan governance-security --areas
security,ci-perf,docs-hygiene` gives a minimum of 12 agent calls for one phase. Squad lenses in round 1: correctness,
security, fresh, ci-perf, docs-hygiene. Review lenses: security, ci-perf, docs-hygiene. A landing review is required.

The constitution does not change. Its Governance section allows an exception with operator approval, if the pull
request records the scope, the rationale and the sunset criteria.

Semver `patch`: governance tooling only, with no product surface. The gate accepts strictly more than before, in three
exact positions.

## Scope

In scope, as one pull request to main, test first:

1. **Structural allowance in `scripts/hygiene/rules.mjs`.** It suppresses only the `PRIVATE_OWNER` match of the
   `private-repo-ref` rule, and only when that match lies entirely inside one of these values:
   - Path `^triage/[0-9]{3,}-[a-z0-9-]+\.md$`: the value of the `decided_by` key in the frontmatter. The frontmatter
     is the first `---` block, which must start on line 1. The key is at column 0, appears once, and holds exactly
     `human:<id>`, quoted or bare, with nothing else on the line (no comment).
   - Path `^(specs|ops)/[0-9]{3,}-[a-z0-9-]+/op\.md$`: the same, for the `accountable` key.
   - Path `^(specs|ops)/[0-9]{3,}-[a-z0-9-]+/approvals\.md$`: the 4th cell of a row of the table under the exact
     header `| At | Gate | Choice | Operator | HEAD | Note |` and its separator. The row has exactly six cells, and
     the cell is exactly `human:<id>`.

   Here `<id>` is the shape both scripts enforce: `[A-Za-z0-9._-]{1,64}`. The rule removes the allowed value from the
   line and tests `PRIVATE_OWNER` on what is left. So the name anywhere else on the same line is still a finding:
   another cell, the Note, or a trailing comment. The repository-name matchers (`PRIVATE_REPO_NAMES`,
   `HYGIENE_PRIVATE_REPOS`) are not masked. No other rule changes.

2. **Tests first (red commit), in `scripts/hygiene/public-repo.test.mjs` or a new test file.** These must not be
   findings: the three exact allowed positions. These must still be findings:
   - the name in the Note column of an `approvals.md` row;
   - the name in another column;
   - the name in prose in a triage record;
   - the name in prose in `op.md`;
   - a `decided_by` field in the body, not in the frontmatter;
   - a `decided_by` or `accountable` field under a path that is not allowed (for example `docs/x.md`, or
     `triage/notes.md`);
   - a value that is not exactly `human:<id>` (no prefix, extra text, a trailing comment);
   - a second frontmatter block;
   - an approvals row with a seventh cell;
   - the bare organisation as `org/name`, even inside an allowed field.

   Test text assembles the name from fragments, as `rules.mjs` and the existing plant do. The id is not spelled out in
   any new place in source, tests or plants.

3. **Gate proof.** At least one new plant in `gates/plants/hygiene/plant.json` that the proof leg must catch. The
   recommended plant: an untracked `ops/NNN-plant-hygiene/approvals.md` that carries the name in the Note column,
   with an allowed Operator cell on the same row. That proves the allowance is confined to the column. The plant
   descriptor test in `hygiene.test.mjs` asserts the plant list and fixed indices (`plants[14]`, `slice(7, 14)`,
   `plants[17]`), so it must be updated.

4. **Docs.** `docs/hygiene.md` gets the exception in its rule table and allow-list policy, with the scope, the
   rationale and the sunset criteria the constitution asks for. The PR description repeats them.

5. **Free-text guard in `record-gate.sh`** (subject to fork 2). `decide.sh` writes no free text, so it needs no
   change.

Out of scope:

- Changing the operator id (refused by the operator).
- Any other relaxation of any hygiene rule.
- Correcting existing lane records that quote the id outside the allowed fields. The owning lanes do that.
- Explicit record selection and numbering (#61).

## Risks and open questions

Forks for the operator to settle at the spec gate. Recommendations are marked; they are not decided here.

1. **Which ids the allowance accepts.**
   - (a) *Recommended:* any `human:<id>` of the valid shape. CI has no `studio.operator`, so the gate cannot know
     the real id, and nothing new hardcodes it.
   - (b) Only the id configured at scan time (`studio.operator`, or a CI variable). Tighter, but CI needs a new
     variable, and a local run without it fails.
2. **Free-text guard.**
   - (a) *Recommended:* `record-gate.sh` refuses (exit 2, like its other note checks) a note that contains the
     current operator id, case-insensitive. It compares against `$who`, so no literal is needed.
   - (b) It only warns.
   - (c) No guard; the hygiene gate catches it at commit or CI time.
   - Either way, `decide.sh` has no note and stays unchanged. Option (a) changes `tooling/speckit/bin/`, which is
     inside the class.
3. **Sunset criteria** (the constitution requires them for an exception).
   - (a) The exception ends when `PRIVATE_OWNER` is removed from `rules.mjs`, or when the operator's recorded id no
     longer matches it.
   - (b) A dated review.
   - (c) Permanent, reviewed when the constitution is ratified.
4. **Visibility.**
   - (a) *Recommended:* `--list-allowed` also prints the structural exception, so every exception stays in one place.
     The test that asserts exactly one entry changes to two.
   - (b) Only `docs/hygiene.md` documents it.

Risks:

- *Mask too wide.* If a masking bug clears the whole line, every finding on it disappears. The Note-column and
  same-line tests and the new plant guard against this.
- *Frontmatter parsing.* A naive parser could take a body line, an indented key, a later `---` block or a YAML
  multi-line value as the field. The parsing must be strict: first block only, key at column 0, a single-line value.
- *CRLF.* `scanText` already splits on `\r?\n`, and the parsing must do the same.
- *Synced copies.* `.specify/extensions/triage/scripts/*` are installed copies of
  `tooling/speckit/extensions/triage/scripts/*`, and `sync-check.mjs` fails on a hand edit. Any script change goes into
  the source and is then synced.
- *`os-username` rule.* If CI ever adds the operator id to the extra forbidden names, these fields fail again. That is
  intended (no other rule is relaxed) and is noted in the docs.
- *Merge order.* Lanes that already recorded decisions stay red until this lands on main and they rebase, which is why
  this goes first ("Separate PR first").
