# Quickstart: validate the operator-id exception

Prerequisite: `pnpm install --frozen-lockfile`.

1. Unit tests: `pnpm test:scripts` (or `node --test scripts/hygiene`). Expected: all pass, including
   `scripts/hygiene/operator-id.test.mjs` and the edited `--list-allowed` and plant-descriptor tests in
   `scripts/hygiene/hygiene.test.mjs`.
2. Gate on the branch: `pnpm hygiene`. Expected: `hygiene: 0 finding(s)`, although this branch's own triage record
   and `approvals.md` carry the bare id in their operator fields.
3. Listing: `node scripts/check-hygiene.mjs --list-allowed`. Expected: two lines, the vendored README entry and a
   `private-repo-ref` line naming the three record-path patterns, its scope and reason; the id does not appear.
4. Gate proof: `node scripts/gate-proof.mjs local --only hygiene`. Expected: every hygiene plant fails the gate with
   its pattern, including `[private-repo-ref] plant-hygiene-operator-id.txt`,
   `[private-repo-ref] ops/999-plant-hygiene/approvals.md` and
   `[private-repo-ref] ops/999-plant-hygiene/contracts/x.md`; the worktree is clean afterwards. An empty
   `ops/999-plant-hygiene/` directory may remain locally; git ignores it, and it can be removed by hand.
5. Literal check (SC-004): a case-insensitive search of `git diff main...HEAD` for the id finds it only in files under
   the allowed record paths.
