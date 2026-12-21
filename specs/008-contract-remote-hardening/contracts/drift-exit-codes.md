# Contract: drift exit codes and the workflow mapping

| Exit | `contract-drift.yml` | Run |
|---|---|---|
| 0 | `exit 0` | green |
| 1 | drift message | red |
| 2 | unreachable message | red |
| 3 | generic "check itself failed" message | red |
| 4 | removed or relocated message | red |
| 5 | **new**: a stable release is newer than the rc pin, the contract bytes are unchanged, the run stays red until re-pinned with `pnpm contract:update` | red until re-pinned |

Exits 1 to 4 take precedence over 5. On every exit after the release tags were listed (1 to 5), the summary carries
the stable-release line when a stable release newer than the rc pin exists.

Every non-zero exit is annotated `::error title=Contract drift (exit N)::<message>` and appended to the step summary;
3 gets the generic message of the `*)` arm.

The codes 0–5 are stated in four places, each in its own form:

| Source | Anchor | Form |
|---|---|---|
| `scripts/contract/drift.mjs` | leading comment block | prose: "Exit 0 in sync, 1 drift, …, 5 …" |
| `docs/ci.md` | heading `## Contract drift` | Markdown table `\| Exit \| Meaning \|`, rows 0 to 5 |
| `README.md` | heading `### Upstream drift alert` | prose "Exit codes: 0 …, 5 …", then "Exit 1 to 5 turn the run red" |
| `.github/workflows/contract-drift.yml` | the step's `case`, and the header comment | arms 1, 2, 4, 5 (3 falls to `*)`, which exits with the code, so 3 is red); the header names every red exit, 1 to 5, with 3 as "the check itself failed" |

`contract-drift-workflow.test.mjs` parses each source in its form (anchored on these headings and blocks, never on
line numbers) and asserts that drift.mjs, docs/ci.md and the README each list exactly 0–5, that the step's own arms
are 1, 2, 4 and 5, that the header's red exits are 1, 2, 3, 4 and 5 (the header names what the step does, including
the `*)` arm's 3), and that the README's red range reads 1 to 5. It also runs the step with a stub `node` for each exit
0 to 5.
