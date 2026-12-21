# Quickstart: validate the operator-id exception

Prerequisite: `pnpm install --frozen-lockfile`.

1. Unit tests: `pnpm test:scripts` (or `node --test scripts/hygiene scripts/gate-proof`). Expected: all pass,
   including `scripts/hygiene/operator-id.test.mjs`, the edited `--list-allowed` and plant-descriptor tests in
   `scripts/hygiene/hygiene.test.mjs`, and the new plant-directory restore test in
   `scripts/gate-proof/gate-proof.test.mjs`.
2. Gate on the branch: `pnpm hygiene`. Expected: `hygiene: 0 finding(s)`, although this branch's own triage record
   and `approvals.md` carry the bare id in their operator fields.
3. Listing: `node scripts/check-hygiene.mjs --list-allowed`. Expected: two lines, the vendored README entry and a
   `private-repo-ref` line naming the four record-path patterns (the fourth `docs/governance/…-approvals.md`), its
   scope and reason; the id does not appear.
4. Gate proof: `node scripts/gate-proof.mjs local --only hygiene`. Expected: every hygiene plant fails the gate with
   its pattern, including `[private-repo-ref] plant-hygiene-operator-id.txt`,
   `[private-repo-ref] ops/999-plant-hygiene/approvals.md` and
   `[private-repo-ref] ops/999-plant-hygiene/contracts/x.md`.
5. Leg in the working checkout: `node scripts/gate-proof.mjs leg --gate hygiene`. Expected: `gate-proof: hygiene
   proven`; afterwards `ops/999-plant-hygiene/` does not exist and `git status --porcelain` prints nothing (the
   fragment goes to the ignored `proof-output/`).
6. PR description (D6, SC-004): write the PR body to a file outside the repository's record paths (for example
   `body=$(mktemp)`), then `node scripts/check-hygiene.mjs --record "$body"`. Expected: `hygiene: 0 finding(s)`;
   `--record` never applies the exception, so any occurrence of the id in the body is a finding.
7. Literal check (SC-004): a case-insensitive search of `git diff main...HEAD` for the id finds it only in files under
   the allowed record paths.
8. Rule table (D5, PLAN-FRESH-2-003): render `docs/hygiene.md` with the markdown-it the repository installs (a
   dependency of `packages/mission-ui`, so run the render from that package directory) and check that the `private-repo-ref` row
   of the rule table has exactly three cells and that its Notes cell ends with the allow-list policy link. Expected:
   three cells; no rule-table cell holds a raw `|`.
