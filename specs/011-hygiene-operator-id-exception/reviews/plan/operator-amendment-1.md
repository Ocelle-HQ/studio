# Operator scope amendment 1: governance approvals files

"The id" is the string `PRIVATE_OWNER` in `scripts/hygiene/rules.mjs` matches; it is not spelled out here.

**Source**: given by the operator, relayed by the orchestrator on 2026-12-21, after squad round 1 closed with 0
unresolved findings. This is a scope amendment, not the fix of a squad finding.

**Amendment**: the bare id is also allowed in `docs/governance/*-approvals.md`, the gate-row files of mission #52's
scorecard (first one: `docs/governance/scorecard-approvals.md`). Markdown only, exactly this one glob (one path
segment under `docs/governance/`, name ending in `-approvals.md`, lower-case `.md`); the same fail-closed bare-match
rule (allowed-neighbours list, `://` token rule) and the same repository-scan-only restriction (no `--record`, no
`--scan-dir`, no built output). `docs/governance/` does not exist on `main` yet. No other relaxation.

**Why**: the scorecard's gate rows record operator gate answers with the operator's id in the Operator cell, as the
flow's `approvals.md` does (constitution VIII); without the amendment those files would fail the hygiene gate.

## What changed

| File | Change |
|------|--------|
| spec.md | Input and Background state the amendment and its source. FR-002 gains the fourth pattern `^docs/governance/[a-z0-9][a-z0-9-]*-approvals\.md$`; FR-003 keeps every other `docs/governance/` file a finding; FR-010 names all four patterns. US1 sc. 5 (allowed: `docs/governance/scorecard-approvals.md`, Operator cell `human:<id>`, bare id in Note). US2 sc. 5 adds the governance path under `--record`; new US2 sc. 6 lists the negatives (`scorecard.md`, `x-approvals.json`, `sub/x-approvals.md`, `Scorecard-approvals.md`, `-approvals.md`, `scorecard-approvals.MD`, `docs/Governance/…`, `scorecard-approvals.md.bak`). New US3 sc. 5: a reference form in a governance approvals row stays a finding. Key Entities and Assumptions updated. |
| plan.md | Input, Summary (four patterns), Performance, Constitution Check (VII, Governance, re-check). D1: fourth pattern in the one `RULE_EXCEPTIONS` entry. D2: `isOperatorRecord` covers it. D3: T-ALLOW, T-PATH, T-MODE (unit and end to end), T-REF, T-LIST (four patterns) and the edited `--list-allowed` test name the governance cases. D5: rule table, allow-list policy and redaction row. D6: PR text names the fourth pattern and the amendment. |
| research.md | New R5 (decision, rationale, alternatives, state); Secrets renumbered R6. |
| data-model.md | `filePatterns` is RegExp[4]; reason names both record kinds; line-outcome table and allowed/not-allowed examples. |
| quickstart.md | Step 3 expects four record-path patterns. |

## Interpretation recorded

The glob is read closed, as the operator's negative examples imply (`Scorecard-approvals.md`, `-approvals.md`): the
stem uses the existing record-name alphabet `[a-z0-9-]`, is non-empty and does not start with `-`. This is narrower
than a plain shell glob `*-approvals.md` (which would also admit upper case, spaces, dots and an empty stem). If the
operator wants the wider glob, the fourth pattern of FR-002, D1, D6 and data-model.md changes accordingly.

Gate proof plants are unchanged (three plants, FR-009); the governance cases are covered by unit tests only.
