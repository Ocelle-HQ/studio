---
triage: 024
issues: []
decision: op
class: docs-only
areas: [docs-hygiene]
target: "open-kitty-rename"
in_scope: []
out_of_scope: []
semver: none
spec_prompt: "Op per triage 024 (operator request of 2026-12-27, Q1 option B): in kitty-specs/LEGACY-REFERENCES.md change line 11 so spec-kitty#N names open-kitty/spec-kitty (formerly spec-kitty/spec-kitty, issue numbers carried over), and add one dated note mapping spec-kitty/spec-kitty references in older records to open-kitty/spec-kitty with the same numbers and stating spec-kitty/spec-kitty-design has not moved; history, spec-kitty/spec-kitty-design citations, the vendored contract, PIN.json, the formerly notes, scripts/ and every log stay as written; no new hygiene rule; no bare #N introduced."
status: approved
decided_by: "human:MOES-Media"
decided_at: 2026-12-27T22:13:26Z
---
# Triage 024: Rename spec-kitty/spec-kitty mentions to open-kitty/spec-kitty

## Issues read

- **No GitHub issue.** The operator asked in the orchestrator session on 2026-12-27: "we should rename every
  spec-kitty/spec-kitty mention to the new openkitty one". The orchestrator then corrected the spelling: the new owner
  is `open-kitty`, with a hyphen. `openkitty/spec-kitty` does not exist. If `spec-kitty/spec-kitty-events` is
  mentioned anywhere, its new name is `open-kitty/spec-kitty-events`.
- **What resolves upstream (checked 2026-12-27 with read-only `git ls-remote`):** `open-kitty/spec-kitty` and
  `open-kitty/spec-kitty-events` resolve. `openkitty/spec-kitty` does not. **`open-kitty/spec-kitty-design` does not
  resolve, but `spec-kitty/spec-kitty-design` still does.** The design-library repository has not moved. The GitHub
  API for these repositories cannot be reached from this session, so the state of individual issues was not checked.
- Read while triaging: `.specify/memory/constitution.md` ("What this replaces", which says `kitty-specs/` missions
  are history and are not migrated; Governance); `tooling/speckit/governance/classes.json`; `triage/013`,
  `ops/013-issue-25-upstream-research/`, `docs/research/025-phase-4-upstream-status.md`;
  `scripts/hygiene/legacy-refs.mjs` with its test, `scripts/hygiene/rules.mjs` (`bareIssueRefs`, `legacy-issue-ref`);
  `scripts/contract/{common,check,drift,remote}.mjs` with their tests; `contracts/spec-kitty/PIN.json`;
  `.github/workflows/contract-drift.yml`; `NOTICE`; `README.md`; `docs/ci.md`; `kitty-specs/LEGACY-REFERENCES.md`.

## Related work found

| Ref | Kind | Relation | Reason |
|---|---|---|---|
| dc8558c, e524ce8 | commits | done | These moved the live surfaces to `open-kitty/spec-kitty`: drift fetch, credits, the record of where the contract lives now. |
| 6e093cd (#49, #48) | PRs (merged) | done | Re-pinned the contract to `open-kitty/spec-kitty-events` tag `service-v0.1.0-rc.5`. `PIN.json`, `REPO` and `CORE_REPO` already use the new owner. |
| triage/013, ops/013 | flow records | historical | They describe the mapping `spec-kitty/spec-kitty#N` to `open-kitty/spec-kitty#N` itself. Both spellings are what the records say. |
| docs/research/025-phase-4-upstream-status.md | dated report | historical-adjacent | Line 27 states the rename as a fact ("is now"). The old name is the subject of the sentence. |
| kitty-specs/ (7 records) | Spec Kitty mission records | historical | Citations such as `gh pr view 5881 --repo spec-kitty/spec-kitty`, `"repo": "spec-kitty/spec-kitty"` in a contract-pin record, and issue-matrix evidence. The constitution says these "are history and are not migrated". |
| ops/*/reviews, specs/*/reviews `*.log` | evidence logs | never touch | These are captured tool output. They already show `open-kitty/...` test names. Editing them would falsify evidence. |

## Operator answers (2026-12-27)

The operator answered the open questions in the orchestrator session on 2026-12-27. Relayed verbatim:

- **Q1:** "B. Fix LEGACY-REFERENCES.md:11, and add one dated note mapping old spec-kitty/spec-kitty references to
  open-kitty/spec-kitty (same numbers), saying spec-kitty-design has not moved. History stays as written. Op, class
  docs-only."
- **Q2:** "no hygiene rule."
- **Q3:** "spec-kitty-design references stay as they are."

## Decision and class

**Decision: `op`, class `docs-only`, areas `[docs-hygiene]`, semver `none`.** This follows the operator's answers
above. The record first decided `decision-needed` (commit 759b13d) because Q1 set the scope. With option B chosen,
the work is prose in one file, `kitty-specs/LEGACY-REFERENCES.md`. That file is a current reader's key, not a
mission record. The change opens no design question, adds no public surface and moves no responsibility across the
screen, shell, host or core boundary. It does not touch `contracts/`, `scripts/` or tooling. So `docs-only` holds,
and nothing here calls for re-triage as a mission. The analysis below is kept as written when the record was first
made, for the reasoning behind the routes.

### What the live tooling already does (inventory)

Every runtime value already names the new owner. The remaining `spec-kitty/spec-kitty` strings fall into these groups:

1. **Correct already, keep.** These are deliberate "formerly" notes that record the move: `README.md:585`, `:674`;
   `NOTICE:14-15`; `docs/ci.md:396-397` ("which redirects"); `scripts/contract/common.mjs:28-29`. If the old name is
   removed from them, the provenance trail is lost.
2. **Not this repository: `spec-kitty/spec-kitty-design`.** About 40 sunset citations in `stylelint.config.mjs`,
   `eslint.config.mjs:412`, `README.md:206-208`, `scripts/hygiene/legacy-refs.mjs:49`,
   `kitty-specs/LEGACY-REFERENCES.md:12` and several `kitty-specs/` records. This repository has **not** moved. The
   string contains `spec-kitty/spec-kitty` as a substring, so a mechanical search-and-replace would point every one of
   them at the non-existent `open-kitty/spec-kitty-design`. Any rename must match `spec-kitty/spec-kitty` only when no
   `-design` (or `-events`) follows. These citations stay unless upstream moves the design library.
3. **Vendored, do not touch.** `contracts/spec-kitty/_shared/schemas/WpWindow.yaml:6` cites
   `spec-kitty/spec-kitty-events#229`. The file is copied byte for byte from tag `service-v0.1.0-rc.5`, its sha256 is
   pinned in `contracts/spec-kitty/PIN.json`, and `NOTICE` states it is unmodified. Editing it would fail the contract
   check (hash mismatch) and break the byte-for-byte claim. It changes only through `pnpm contract:update` when
   upstream re-releases. `vendor/ocelle/` has no mention. `PIN.json` (`repo: open-kitty/spec-kitty-events`), the
   pinned commit and the checksums need no change, and none of the URLs they imply needs one either.
4. **Current statements that name the old repository as its present location.** Candidates for the rename:
   - `kitty-specs/LEGACY-REFERENCES.md:11`: the reader's key says `spec-kitty#N` is an issue of "the upstream
     `spec-kitty/spec-kitty` repository". It would become `open-kitty/spec-kitty` (formerly `spec-kitty/spec-kitty`;
     issue numbers carried over). The file is excluded from the rewrite (`SKIP_RECORD`). It sits under `kitty-specs/`
     but is a current key, not a mission record.
   - `scripts/hygiene/legacy-refs.mjs:47`: a doc comment only.
5. **Test fixtures (behaviour unaffected).** See the next section.
6. **Historical records:** `kitty-specs/` records, `.kittify/doctrine/PROVENANCE.md:15` (an upstream-generated file
   with a redirecting issue URL), `ops/013`, `triage/013`, `docs/research/025`. Q1 decides these.

### legacy-refs.mjs and scripts/contract: how they stay right

- **`scripts/hygiene/legacy-refs.mjs` matches no owner name.** It rewrites bare `#N` into the short namespaces
  `spec-kitty#N` and `spec-kitty-design#N`. `bareIssueRefs` skips an already-namespaced prefix. The namespace labels
  name the *repository*, not the owner, so they stay `spec-kitty` after the move. Renaming the label would rewrite
  every record and break `legacy-refs.test.mjs` (it needs `` `spec-kitty` `` and `` `spec-kitty-design` `` in
  `LEGACY-REFERENCES.md:64-65`). Editing lines 11-12 of that file does not affect the test. The "check mode changes
  nothing" test stays green as long as no bare `#N` is introduced. If Q1 option C rewrites `kitty-specs/` records, the
  executor must run `node scripts/hygiene/legacy-refs.mjs` and the hygiene gate (`legacy-issue-ref`) afterwards.
- **`scripts/contract/check.mjs` requires `PIN.json.repo === REPO` exactly** (`open-kitty/spec-kitty-events`).
  `check.test.mjs:245` uses `'spec-kitty/spec-kitty'` deliberately as a *wrong* repo that must be refused. Keep it.
  A stale pin naming the old owner is exactly the case that test should refuse. If anything is added, it should be a
  second negative value, `CORE_REPO` (`open-kitty/spec-kitty`), which pins down the subtler mistake. Do not replace
  the old value with the new one, because that would make the negative case positive for `CORE_REPO` and lose the
  old-name case.
- **`drift.test.mjs:70`.** The fixture pin's `repo: 'spec-kitty/spec-kitty'` is inert: `drift.mjs` fetches `REPO`
  and never reads `pin.repo`. Changing it to `REPO` would be cosmetic and would not change behaviour.
  `relocationFrom` accepts any `owner/name`, so it already parses either owner.
- **Should a rule accept both names during the move? No.** No rule matches the owner today, so there is nothing to
  widen. The one exact-match check (`pin.repo === REPO`) already uses the new name, and accepting the old one would
  only loosen a guard. GitHub redirects the old name, so links in history keep working. A new hygiene rule that
  *forbids* `spec-kitty/spec-kitty` (not followed by `-design` or `-events`) outside history and logs is possible, but
  it is new governance surface. It belongs to Q2.

## Scope

**Chosen: option B (operator, 2026-12-27).** In scope:

- `kitty-specs/LEGACY-REFERENCES.md:11`: name `open-kitty/spec-kitty` as the upstream repository for `spec-kitty#N`
  (formerly `spec-kitty/spec-kitty`, issue numbers carried over).
- One dated note in the same file: references to `spec-kitty/spec-kitty` in records written before the move now
  live at `open-kitty/spec-kitty` with the same numbers; `spec-kitty/spec-kitty-design` has not moved.

Out of scope, by the operator's answers: rewriting any historical record (`kitty-specs/` mission records,
`.kittify/doctrine/PROVENANCE.md`, `ops/013`, `triage/013`, `docs/research/025`); any hygiene rule against the old
name (Q2); every `spec-kitty/spec-kitty-design` citation (Q3); and option A+ (`scripts/hygiene/legacy-refs.mjs:47`,
`drift.test.mjs:70`, `check.test.mjs`). The namespace labels `spec-kitty` and `spec-kitty-design` at
`LEGACY-REFERENCES.md:64-65` stay, because `legacy-refs.test.mjs` needs them. The executor must not add a bare `#N`,
and should run `node scripts/hygiene/legacy-refs.mjs` in check mode and the hygiene gate afterwards.

The routes considered when the record was first made:

| Option (Q1) | Files | Route |
|---|---|---|
| **A. Leave history as written** (the constitution's default for `kitty-specs/`) | `kitty-specs/LEGACY-REFERENCES.md:11` only | `op`, class `docs-only`, areas `[docs-hygiene]` |
| **A+.** A, plus the `legacy-refs.mjs:47` comment and the `drift.test.mjs:70` fixture (with or without the extra `CORE_REPO` negative case in `check.test.mjs`) | adds `scripts/hygiene/**`, `scripts/contract/**` | Under the path rule, touching hygiene tooling is `governance-security`, so this is a `mission` with areas `[security, contract, docs-hygiene]`. That is heavy for a comment and a fixture, which is why A is recommended without these. |
| **B. Annotate, do not rewrite.** A, plus one dated note in `LEGACY-REFERENCES.md` (and optionally a line in `docs/research/025` or `triage/README.md`): "`spec-kitty/spec-kitty` in records written before 2026-12-15 now lives at `open-kitty/spec-kitty`, same numbers; `spec-kitty-design` has not moved" | prose only | `op`, `docs-only`, `[docs-hygiene]` |
| **C. Rewrite history in place.** Rewrite the `kitty-specs/` records, `.kittify/doctrine/PROVENANCE.md`, `ops/013`, `triage/013` and `docs/research/025` | many records, an approved triage record, review rounds | Needs a constitution ruling first ("existing `kitty-specs/` missions are history and are not migrated"). It also changes approved records and review evidence (`ops/013` rounds quote the old name as the thing being mapped). If the operator still wants it: `mission`, `governance-security`, areas `[docs-hygiene, security]`. Not recommended. |

Out of every option: `spec-kitty/spec-kitty-design` citations, the vendored `WpWindow.yaml`, `PIN.json`, the
"formerly" notes, the `check.test.mjs` negative value, and every `*.log` evidence file.

## Risks and open questions

- **Q1 (operator): historical records. Answered 2026-12-27: B.** Fix line 11 and add one dated mapping note; history
  stays as written; `op`, `docs-only`. (Recommended at first triage: B.)
- **Q2 (operator): guard against the old name returning. Answered 2026-12-27: no hygiene rule** (option (a)). (a) No rule. GitHub redirects, and the remaining old-name
  strings are deliberate. (b) A hygiene rule that refuses `spec-kitty/spec-kitty(?!-design|-events)` outside
  `kitty-specs/`, `.kittify/`, `ops/`, `specs/`, `triage/`, `*.log` and the "formerly" notes, with an allow-list.
  This is a separate `governance-security` mission. Recommended: (a).
- **Q3 (operator, confirm): leave `spec-kitty/spec-kitty-design` alone. Answered 2026-12-27: those references stay as
  they are.** On 2026-12-27 it still resolves under the
  old owner and `open-kitty/spec-kitty-design` does not. If the operator knows of a planned move, that is a later,
  separate rename.
- **Risk: substring replace.** `spec-kitty/spec-kitty` is a prefix of `spec-kitty/spec-kitty-design` and
  `spec-kitty/spec-kitty-events`. Any executor must match with a negative lookahead and review every hit by hand.
- **Risk: vendored contract.** Touching `contracts/spec-kitty/**` would change a pinned, hash-checked, byte-for-byte
  copy, and it would turn the work into `cross-runtime-contract`. No option here touches it.
- **Numbering.** This record is 024 as instructed. The highest record on this branch is 021. 022 and 023 are not
  present here, presumably on other branches.
- Not verified: issue-by-issue states under `open-kitty`. The GitHub API for those repositories cannot be reached
  from this session. The move and the carried-over numbers rest on `core:pins/README.md:22` as cited in
  `docs/research/025`.
