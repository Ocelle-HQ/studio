# Quickstart: validating the principle II amendment

Prerequisites: dependencies installed (`pnpm install --frozen-lockfile`).

1. **Guard**: `node --test tooling/speckit/test/constitution-ii.test.mjs` passes at the final commit; at the mission
   base it fails on an assertion (the red evidence `tdd-check.sh 1` records).
2. **Verbatim text**: the guard's G2 and G3 are this check. By hand, with whitespace collapsed as the guard does
   (the file is hard-wrapped), paste the sentence on one line into a quoted here-document, so its backticks and
   apostrophes stay literal:

   ```sh
   tr -s '[:space:]' ' ' < .specify/memory/constitution.md | grep -oF -f <(cat <<'EOF'
   <sentence>
   EOF
   ) | wc -l
   ```

   It prints `1` for the D8 sentence and for the D7 scoping sentence, each as recorded in `spec.md`.
3. **Nothing else changed**: `git diff <mission base> -- .specify/memory/constitution.md` shows only principle II,
   the "What this replaces" parenthesis and the Last Amended date, and the version line still reads
   `**Version**: 1.0.0` (D5; checked here and in the phase review, not by the guard).
4. **Citations**: the exact User Story 4 search command (`spec.md`) at the final commit finds no text that disagrees
   with the amendment; `README.md:258` is judged against the D7 scoping sentence.
5. **Edge cases**: for each row of the spec's Edge Cases table, the answer from the amended constitution (or, for the
   marker check, the decision record) matches the expected answer (SC-001); the phase review records this.
6. **Gates**: `npm run hygiene` and `pnpm test:scripts` pass; `node tooling/speckit/bin/sync-check.mjs` reports in
   sync.
