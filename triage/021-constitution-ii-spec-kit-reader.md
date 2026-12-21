---
triage: 021
issues: [99]
decision: mission
class: governance-security
areas: [security, rust-host, docs-hygiene]
target: "constitution-ii-spec-kit-reader"
in_scope: [99]
out_of_scope: [16, 32, 34, 35, 84, 76]
semver: none
spec_prompt: "Amend constitution principle II so the Spec Kit reader may read Spec Kit repositories read-only while the Spec Kitty rule (published contracts and documented --json verbs only) stays as strict as it is and screens still do no I/O, with the amendment wording, its form and the constitution version chosen by the operator in an operator round from options the spec lays out (not worded by agents), and the docs that cite principle II brought in line (#99; triage 021)"
status: approved
decided_by: "human:MOES-Media"
decided_at: 2026-12-21T23:58:07Z
---
# Triage 021: Amend constitution principle II for reading Spec Kit repositories

## Issues read

- **#99** (open, no labels): governance amendment to principle II. Split out of #16's "Spec Kit exception" bullet on
  2026-12-21, when the operator decided to settle it as a separate governance change before the wave-2 Spec Kit
  missions that parse files. It asks for three things: the Spec Kitty rule stays as strict as it is; a narrow,
  permanent allowance for Spec Kit (only the Rust reader of #34 reads Spec Kit files, read-only; screens still do no
  I/O); and the docs and checks that cite principle II updated. It blocks missions 019 (#34) and 020 (#35), not
  018 (#33). No comments.
- **#16** (open): Charter, gates and docs rewritten for Ocelle. Its "Spec Kit exception" bullet asked for the
  exception in `.kittify/charter`. The constitution has since replaced the charter ("What this replaces"), so that
  bullet now lands here. The rest of #16 (lint rules, brand rules, terminology gate, README) is unrelated.
- **#32** (open epic): Spec Kit support. Its Architecture section calls the reader "an explicit exception to 'no
  scanner of our own', which the charter (#16) must record". That text is now stale (charter, not constitution).
- **#34** (open): the Rust reader and watcher. It reads `.specify/feature.json`, feature folders, `.specify/memory/`
  and `.specify/workflows/runs/`, may call `specify workflow status --json` when the CLI is installed, watches the
  files, and serves the model through the dashboard's same-origin API. Its limits: size and count caps, no symlinks
  out of the repository, no execution, read-only opens.
- **#35** (open): project-kind detection by the `.specify/` and `.kittify/` markers, client choice in the shell.
- Operator direction relayed by the orchestrator: settle this as its own governance change; the amendment wording is
  chosen by the operator in an operator round with options, not worded by agents.

Read while triaging: `.specify/memory/constitution.md` (II, I, "What this replaces", Governance);
`.kittify/charter/charter.md` (the old Hosts rule); `tooling/speckit/governance/classes.json`;
`tooling/speckit/bin/scope-check.sh`; `tooling/speckit/extensions/story/scripts/tdd-check.sh` (exemption kinds);
`docs/development-workflow.md`, `docs/hygiene.md`, `docs/governance-validation.md`; `.claude/skills/` and
`.claude/agents/` for citations of II; `triage/` records 001 to 013; `specs/` and `ops/`; and
`docs/research/025-phase-4-upstream-status.md`. That report covers Phase 4 (#25) against upstream Spec Kitty; it
does not mention principle II, Spec Kit or #99, so it gives background on the Spec Kitty side only (the service and
`--json` verbs that the unchanged rule keeps as the only routes).

## Related work found

| Ref | Kind | Relation | Reason |
|---|---|---|---|
| #16 | open issue | origin, out of scope | #99 was split out of its Spec Kit bullet. The charter it targets is superseded; removing `.kittify/` belongs to the change that owns it. |
| #32 | open epic | context, out of scope | States the need. Its "charter (#16) must record" line is stale; editing it is GitHub state, left to the operator. |
| #34 | open issue | blocked by this, out of scope | The reader the allowance is for. Its design (CLI call, watcher, limits) must fit what the amendment allows. |
| #35 | open issue | blocked by this, out of scope | Marker detection: who performs it, and whether an existence check counts as reading, is an open question below. |
| #33 | open issue | unrelated to the amendment | A contract and stub, no file reads; #99 says it does not depend on this. |
| #84 | open issue | context, out of scope | Dual-marker choice; builds on #35's detector and forbids parsing files in a component. |
| #76 | open issue | context, out of scope | Discovers the `specify` CLI and says file-only viewing works without it; relevant to whether the allowance covers `specify --json` calls. |
| `.specify/memory/constitution.md` II | constitution | to amend | The rule reads "hosts read Spec Kitty state only through published contracts and documented `--json` CLI verbs, never by parsing another tool's files, worktrees or logs". |
| `.kittify/charter/charter.md:34` | superseded charter | not touched | The old wording of the same rule. The constitution supersedes it; it is left as is. |
| `ops/004-supervisor-exit-race/op.md:85` | op record | history | Cites II as respected. Records are not rewritten. |
| `.claude/skills/speckit-converge/SKILL.md:225` | skill | not affected | Uses "Constitution II" only as an example citation format. |
| `classes.json` lens `rust-host` | review lens | maybe to extend | No lens or mechanical check enforces II today; see fork 6. |
| `scope-check.sh` `[implement]` | flow guard | constraint | Denies `.specify/memory/constitution.md` to the implementer role. |
| triage 011 / spec 011 | precedent | pattern | The last governance-security change: exception scope, rationale and sunset recorded in the PR, operator rounds for the forks. |

No spec, op or earlier triage covers principle II or Spec Kit, so there is nothing to fold into.

## Decision and class

**mission, class `governance-security`.** `classes.json` puts "changes the constitution" in this class, and the
constitution's Governance section requires amendments to go through a pull request labelled as a governance-security
change with operator approval. It routes to a mission, so the decision is `mission`, not `op`. It is not
`decision-needed`: the operator has already decided to make this change and how the wording is chosen; the remaining
choices are bounded and belong in the spec's operator round, listed below.

It is not `architectural` in its own right: it moves no responsibility across the screen, shell, host or core
boundary (screens still do no I/O, and the I/O stays in a `crates/*` adapter). It changes the rule that governs that
boundary, which is the governance class. #34 and #35 carry their own architectural weight in their own missions.

Areas:

- `security`: required by the class; the change edits `.specify/**` and a rule that decides what may merge.
- `rust-host`: the amendment sets what the Rust reader and the hosts may read and run (files, symlinks, CLI calls,
  write access). A rust-host lens should check that the allowance is precise enough to review #34 against. Chosen
  as the heavier option; the operator may drop it.
- `docs-hygiene`: constitution and docs prose in a public repository.

`review-plan.mjs plan governance-security --areas security,rust-host,docs-hygiene`: minimum 12 agent calls for one
phase. Squad lenses in round 1: correctness, security, fresh, rust-host, docs-hygiene. Review lenses: security,
rust-host, docs-hygiene. A landing review is required.

Semver `none`: no package, contract or product surface changes. The constitution has its own version line
(`1.0.0`, ratification pending); what it becomes is fork 5.

## Scope

In scope, as one pull request to main:

1. **Amend principle II** in `.specify/memory/constitution.md` with the wording the operator chooses. #99 sets the
   requirements the options must all meet:
   - the Spec Kitty rule (published contracts and documented `--json` CLI verbs only; no parsing of `kitty-specs/`,
     `.kittify/`, worktrees or logs) is no weaker than today;
   - Spec Kit repositories may be read only by the Rust reader of #34, read-only;
   - screens still do no I/O (principle I is unchanged);
   - the allowance is permanent, not an exception with a sunset.
2. **Bring the constitution's own references in line**: the "What this replaces" paragraph (it lists II among the
   charter decisions carried over) and the version and amendment lines (fork 5).
3. **Docs that cite principle II.** None of `docs/*.md` cites it today. The spec confirms this with a fresh search at
   the mission base and updates what it finds. It also decides fork 6 (the rust-host lens text).
4. **Pull request record.** The PR description states the amendment, its rationale (Spec Kit has no status service;
   #32) and its limits, as the Governance section requires.

Out of scope:

- The reader itself (#34), detection and client choice (#35), the dual-marker choice (#84), `specify` discovery (#76).
- Editing `.kittify/charter/` or removing `.kittify/` (#16 or the change that owns it).
- Editing GitHub issue text (#32's stale charter line, #16's bullet): operator only.
- Any other change to principle II (loopback binding, Host and Origin checks, webview rules) or to any other
  principle.

## Risks and open questions

Forks for the operator round at the spec gate. Recommendations are marked where there is one, and are not decided
here. The wording itself is not drafted in this record.

1. **Form of the change.**
   - (a) *Recommended:* amend the text of principle II. #99 asks for a permanent allowance, and the Governance
     section requires sunset criteria for exceptions, so an exception does not fit.
   - (b) Keep II and record a Governance exception with sunset criteria. Contradicts "permanent" in #99.
2. **Who may read.**
   - (a) The one Spec Kit reader crate (#34), named or described.
   - (b) Any `crates/*` adapter, for Spec Kit only, read-only.
   - #99 asks for (a). (b) is looser and makes reviewing #35 easier, but weakens the boundary.
3. **What reading covers.**
   - Files only, or also the `specify` CLI's documented `--json` verbs (#34 calls `specify workflow status --json`).
     The current wording allows `--json` verbs for Spec Kitty only.
   - Marker detection for #35 (whether `.specify/` or `.kittify/` exists): is an existence check "reading", and must
     it live in the reader, or may another host adapter do it? If this stays open, #35 is still blocked.
   - Watching (#34 watches files): the wording should not leave room to read it as "reads only, never watches".
4. **How much of #34's limits goes into the constitution.** Read-only, no execution, no symlink out of the
   repository, size caps. Option (a): the constitution states read-only and no execution only, and leaves the rest
   to #34's spec. Option (b): it lists every limit.
5. **Version and ratification.** The constitution reads `1.0.0`, "Ratified: pending operator approval".
   - (a) Amend it as `1.1.0` with a new Last Amended date.
   - (b) Fold the amendment into the pending ratification and keep `1.0.0`.
6. **Checks.** Nothing enforces II mechanically today; no review lens names it.
   - (a) *Recommended:* prose only.
   - (b) Extend the `rust-host` lens text in `classes.json` to name the rule and the allowance. That is a flow file
     and stays in this class.
   - (c) A mechanical check (for example, only the reader crate may open files under a project's `.specify/`). It
     belongs to #34, where the code exists.

Risks:

- *Who commits the edit.* `scope-check.sh` denies `.specify/memory/constitution.md` to the implementer role. The
  plan must route the constitution edit to the orchestrator or the operator, with the operator's chosen wording
  copied verbatim, or the implement step fails scope-check.
- *Test-first.* The class requires TDD. Prose has no behaviour that can be tested, so expect a `tdd-exempt.md` (kind
  `docs-only` or `no-behaviour`) with a reason, unless fork 6 (b) or (c) adds something testable.
- *Scope confusion with tooling.* Principle II binds the product hosts. Studio's own flow tooling reads this
  repository's `.specify/` (for example `squad/scripts/evidence.mjs`). The wording should not let anyone read the
  allowance as covering that tooling, or as forbidding it.
- *Leaking into Spec Kitty.* "Spec Kit" and "Spec Kitty" differ by two letters. The squad's correctness and fresh
  lenses should check that no option lets the Spec Kit allowance be read as covering `.kittify/` or `kitty-specs/`.
- *Ordering.* Missions 019 (#34) and 020 (#35) wait for this to land on main. 018 (#33) can go ahead.
