# Quickstart: validating the principle II amendment

Prerequisites: dependencies installed (`pnpm install --frozen-lockfile`).

1. **Guard**: `node --test tooling/speckit/test/constitution-ii.test.mjs` passes at the final commit; at the mission
   base it fails on an assertion (the red evidence `tdd-check.sh 1` records).
2. **Verbatim text**: `grep -cF` of the D8 sentence and of the D7 scoping sentence, as recorded in `spec.md`, each
   finds exactly one line in `.specify/memory/constitution.md`.
3. **Nothing else changed**: `git diff <mission base> -- .specify/memory/constitution.md` shows only principle II,
   the "What this replaces" parenthesis and the Last Amended date.
4. **Citations**: the User Story 4 search (`spec.md`) at the final commit, outside history, finds no text that
   disagrees with the amendment.
5. **Edge cases**: for each row of the spec's Edge Cases table, the answer from the amended constitution (or, for the
   marker check, the decision record) matches the expected answer (SC-001); the phase review records this.
6. **Gates**: `npm run hygiene` and `pnpm test:scripts` pass; `node tooling/speckit/bin/sync-check.mjs` reports in
   sync.
