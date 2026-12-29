# Legacy issue references in the mission records

The mission records in `kitty-specs/` and `.kittify/` were written in a private repository, against that repository's
issue tracker. That tracker is not public, and its numbers point at unrelated issues here. When the code base was
imported ([studio#2](https://github.com/Ocelle-HQ/studio/issues/2)), every bare issue reference in the records was
rewritten to a namespaced form, so a reader can tell which tracker a number belongs to:

| Form | Meaning |
|---|---|
| `legacy#N` | issue or pull request N of the former private tracker; explained in the table below |
| `spec-kitty#N` | issue or pull request N of the upstream `open-kitty/spec-kitty` repository (formerly `spec-kitty/spec-kitty`; issue numbers carried over) |
| `spec-kitty-design#N` | issue N of the upstream `spec-kitty/spec-kitty-design` repository |
| `studio#N` | issue N of this repository |

The rewrite is mechanical and repeatable: `node scripts/hygiene/legacy-refs.mjs` (check) and
`node scripts/hygiene/legacy-refs.mjs --write` (apply). Its tables are the source of this document; a number in no table
is an error, never a guess. Two records named the former tracker by prefix (`Mission-ui#N`, `ui#N`); the tool rewrites
those two prefixes to `legacy` and reports any other prefix (`PR#N`) instead of guessing. The hygiene gate (`node scripts/check-hygiene.mjs`, rule `legacy-issue-ref`) rejects any new
bare `#N` in these directories. See [docs/hygiene.md](../docs/hygiene.md).

Outside the records (code comments, tests, lint configs, READMEs), a legacy number was replaced by a description of the
mission it named, or by the current Studio issue. studio#20, studio#21 and studio#22 carry the same titles as the
legacy issues with those numbers, so in code those references were kept as they are.

## Legacy numbers

"Mission record" is the directory that holds the mission's spec, plan and decisions. "Current issue" is the Studio issue
that carries the same work now, verified by title on 2026-12-20; "none" means the work is done or has no open
successor.

| Legacy | Meaning | Mission record | Current issue |
|---|---|---|---|
| legacy#2 | App shell mission | `kitty-specs/app-shell-01M3V82X` | none |
| legacy#4 | Missions and Pipeline screens mission | `kitty-specs/missions-and-pipeline-screens-01M40SKZ` | none |
| legacy#5 | Work Package screen mission | `kitty-specs/work-package-screen-01M44DSJ` | none |
| legacy#7 | Artifact Viewer screen mission | `kitty-specs/artifact-viewer-screen-01M47VP5` | none |
| legacy#9 | Projects screen mission | `kitty-specs/projects-screen-01M4C939` | none |
| legacy#10 | Drift screen mission | `kitty-specs/drift-screen-01M4C93T` | none |
| legacy#11 | Ops screen mission | `kitty-specs/ops-screen-01M4C92P` | none |
| legacy#16 | Phase 0 epic: desktop and dashboard hosts over the Mission Status service | — | [studio#18](https://github.com/Ocelle-HQ/studio/issues/18) |
| legacy#17 | M1 Phase 0 bootstrap: Svelte–Lit binding check, workspace and CI, port and stub | `kitty-specs/phase0-bootstrap-01M4V5KK` | none |
| legacy#18 | M2 mission-shell: shared Svelte 5 shell over the `MissionStatusClient` port | `kitty-specs/mission-shell-01M50D2J` | none |
| legacy#19 | M3 kitty-core: shared Rust core (contract client, SSE, supervision) | `kitty-specs/kitty-core-01M50D10` | none |
| legacy#20 | Desktop host: Tauri 2 app over kitty-core | — | [studio#20](https://github.com/Ocelle-HQ/studio/issues/20) |
| legacy#21 | Dashboard host: loopback axum proxy and same-origin bundle | — | [studio#21](https://github.com/Ocelle-HQ/studio/issues/21) |
| legacy#22 | Real-service integration: wire the hosts to mission-status-api | — | [studio#22](https://github.com/Ocelle-HQ/studio/issues/22) |
| legacy#27 | docs(charter): admit the host applications | — | none (done in `.kittify/charter/charter.md`) |
| legacy#28 | Supply chain: age-gate transitive npm dependencies with pnpm `minimumReleaseAge` | — | [studio#4](https://github.com/Ocelle-HQ/studio/issues/4) |
| legacy#29 | contract: `remote.mjs` `fetchRef` leaks its temp directory when git fetch fails | — | [studio#26](https://github.com/Ocelle-HQ/studio/issues/26) |
| legacy#30 | workspace: move workspace-wide checks out of kitty-core, Cargo `default-members` | — | [studio#27](https://github.com/Ocelle-HQ/studio/issues/27) |
| legacy#31 | mission-shell tests: self-checking control, intent samples, stylelint plant token | — | [studio#28](https://github.com/Ocelle-HQ/studio/issues/28) |
| legacy#32 | Pull request of the M1 Phase 0 bootstrap | `kitty-specs/phase0-bootstrap-01M4V5KK` | none |
| legacy#36 | mission-ui follow-ups from the mission shell | — | [studio#29](https://github.com/Ocelle-HQ/studio/issues/29) |
| legacy#37 | mission-shell follow-ups after legacy#18 | — | [studio#30](https://github.com/Ocelle-HQ/studio/issues/30) |
| legacy#38 | kitty-core follow-ups after legacy#19 | — | [studio#31](https://github.com/Ocelle-HQ/studio/issues/31) |

Sources: the `issue-matrix.json` of each mission and the mission branch names, cross-checked against the titles of the
current Studio issues.

## Upstream references

These are public and stay as they are, with their namespace:

- `spec-kitty`: spec-kitty#957, spec-kitty#5528, spec-kitty#5529, spec-kitty#5531, spec-kitty#5533, spec-kitty#5558, spec-kitty#5625, spec-kitty#5776, spec-kitty#5881.
- `spec-kitty-design`: spec-kitty-design#450 and spec-kitty-design#492 to spec-kitty-design#529.

Note (2026-12-27): the upstream Spec Kitty repository moved from `spec-kitty/spec-kitty` to `open-kitty/spec-kitty` on
2026-12-15, and its issue and pull request numbers carried over. A reference to `spec-kitty/spec-kitty` in a record
written before the move, including its `spec-kitty#N` form, now lives at `open-kitty/spec-kitty` under the same
number; the records keep the old name as written. `spec-kitty/spec-kitty-design` has not moved: `spec-kitty-design#N`
still names an issue of `spec-kitty/spec-kitty-design`. Source for the move and its date:
[docs/research/025-phase-4-upstream-status.md](../docs/research/025-phase-4-upstream-status.md).

## Other imported-record notes

- CI run ids of the former private repository were removed: in the records each is replaced by a placeholder
  (`<private run A>` to `<private run D>`, one letter per run), in the README by a description. The measurements they
  supported are kept as they were recorded.
- Constraints that required a private repository (Ops screen C-014, Storybook scaffold C-004) are kept as history and
  marked superseded: the repository is public now.
