# Quickstart: checking the Kiblet rule of principle II

Prerequisite: `pnpm install --frozen-lockfile --ignore-scripts`.

1. **Guard**: `node --test tooling/speckit/test/constitution-ii.test.mjs` passes at the final commit. At the red commit
   it fails on G6, G7, G8, G10 and G12 only.
2. **Settled text**: `git diff <mission base> -- .specify/memory/constitution.md` shows only the settled text in
   principle II, the parenthesis in "What this replaces" and the version line. The text equals the spec's "Settled text"
   apart from line breaks (SC-003, SC-004).
3. **Actions and hosts**: for each of the 20 cells of the spec's table, find the sentences named in the last column.
   They allow or refuse the action as the cell says (SC-001).
4. **Edge cases**: for each row of the spec's table, the answer follows from the constitution and the decision record
   (SC-002). The phase review records this.
5. **Derived guidance**: read the three lenses (`rust-host`, `lit`, `svelte`), the profile bullet and the two
   architecture rows (`crates/` and the hosts) beside the constitution. Nothing disagrees and nothing
   claims more than the Studio app (SC-005, FR-022).
6. **No product code**: `git diff --stat <mission base>` lists no file under `crates/`, `apps/`, `packages/` or
   `contracts/` (FR-020).
7. **Gates**: `pnpm test:scripts` and `npm run hygiene` pass. A check that did not run is reported as not run.
