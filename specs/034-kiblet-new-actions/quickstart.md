# Quickstart: checking the addition

Prerequisite: `pnpm install --frozen-lockfile --ignore-scripts`.

1. **Guard**: `node --test tooling/speckit/test/constitution-ii.test.mjs` passes at the final commit. At the red commit it
   fails on G8, G13 and G14 only.
2. **Record**: `git diff <mission base> -- specs/029-constitution-kiblet-boundary/spec.md` only adds lines, and they equal
   the two edits in `spec.md`.
3. **Actions and hosts**: for each of the 14 cells, find the sentences that decide (SC-001).
4. **Examples**: for each of the 22 rows of the table "Examples", the answer follows from the constitution and the record (SC-002).
5. **Guidance**: read the three lenses beside the record. Each has what MR-004 lists for it, and nothing disagrees.
6. **Nothing else**: `git diff --stat <mission base>` lists no file under `crates/`, `apps/`, `packages/`, `contracts/` or
   `docs/`, and not the constitution.
7. **Gates**: `pnpm test:scripts` and `npm run hygiene` pass. A check that did not run is reported as not run.
