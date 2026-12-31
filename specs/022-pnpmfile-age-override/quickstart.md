# Quickstart: validate the pnpmfile age-override refusals

Prerequisites: repository root, `pnpm install --frozen-lockfile` done (the hygiene tests, and since T019
`workspace.test.mjs`, need `yaml`), or for the
hygiene gate alone `node .github/scripts/locked-fetch.mjs yaml ajv`.

1. Unit and fixture tests (red first, then green):
   `node --test scripts/supply-chain/workspace.test.mjs scripts/hygiene/security-age-exception.test.mjs scripts/hygiene/hygiene.test.mjs`
   Expect every hook-route case (SC-001: 14 of 14 routes), the Node-resolution path cases (`.pnpmfile.cjs/index.js`,
   `.pnpmfile.cjs.js`, `.PNPMFILE.CJS`), the R13 `.pnpmfile.` cases (`cp`, a redirect and `rm -f .pnpmfile.cjs` each
   fail: no `rm` exemption since the phase 1 gate), the widened R12 cases (`pnpm config --location project set
   pnpmfile y`, `pnpm c set pnpmfile y`, `pnpm -C "a b" config set pnpmfile y`,
   `pnpm config set --location project pnpmfile y` and `npm config set pnpmfile y` fail), the widened R11 cases
   (`echo "pnpmfile=tools/hook.cjs" >> ~/.npmrc` and `printf "global-pnpmfile=x\n" > "$HOME/.npmrc"` in a workflow
   step fail; `ignore-pnpmfile=true` passes; analysis C3 amendment), the pnpmfile mention cases (analysis C4/C5
   amendment: `pnpm set --location project pnpmfile y`, `npm set pnpmfile y`, an `.npmrc` `"pnpmfile"=x`,
   `'pnpmfile' = x` or `pnpmfile[]=x`, `echo '"pnpmfile"=x' >> ~/.npmrc`, `echo "pnpmfile[]=x" >> ~/.npmrc`,
   `echo pnpmfile` and `node .pnpmfile-plant.cjs` each fail, the message naming the matched token; the ignore forms
   `--ignore-pnpmfile`, `ignore-pnpmfile=true`, `ignorePnpmfile: true` and `npm_config_ignore_pnpmfile=true` pass),
   the decoded-YAML cases (analysis C6/C7 amendment: in a workflow, `- run: "echo \" #\"; pnpm install --pnpmfile x"`,
   a `run: |` line `echo x\ # ; echo "pnpmfile=x" >> ~/.npmrc`, `echo "a\" #" && pnpm config set pnpmfile x` and
   `echo ok # pnpmfile` in a `run: |` block, `"pnpm install --pnpm\x66ile x"`, `"echo \u0070npmfile=x >> ~/.npmrc"`,
   a double-quoted `run` split by an escaped line break inside `--pnpmfile`, and the env key
   `"npm_config_pnpm\x66ile": x` each fail with the decoded token on the parser's line; a workflow and an action
   `*.yml` that are not YAML each fail with the "is not YAML" finding; per operator Q1 (a), a non-YAML helper file under
   `.github/actions/` (for example `.github/actions/x/setup.sh` holding `pnpm install --pnpmfile x`) fails on its raw
   line, and a non-YAML file there whose text is not YAML gives no "is not YAML" finding; per operator Q3 (a), in such
   a file `echo "\" #"; pnpm install --pnpmfile x` fails once (token `--pnpmfile`) and a comment line `# pnpmfile`
   fails once, since no comment rule applies there; a YAML comment `# pnpmfile` outside any scalar in a `*.yml` still
   passes and
   an env key `HOME:` still fails), the R14 `HOME` cases
   (`HOME=` fails; `$HOME`, `PNPM_HOME` pass), the `--ignore-pnpmfile`, comment and other-tool `--config` cases, the
   missing / empty / list-valued workspace cases, the `packageManager` pin case (the part before `+` is
   `pnpm@11.18.0`) and the plant descriptor case to pass. No test title quotes a rule message or plant pattern (research R-04).
2. Today's tree, with the gate's command:
   `node tooling/speckit/bin/sync-check.mjs && node scripts/check-hygiene.mjs && pnpm test:scripts && pnpm test:terminology`
   → exit 0, no `security-age-exception` finding (FR-011, SC-003).
3. L1-01 reproduction and tamper check (SC-002, FR-013), in a scratch clone only: add a root `.pnpmfile.cjs` with
   `require('fs').unlinkSync(__filename); module.exports = { hooks: { updateConfig: (c) => ({ ...c, minimumReleaseAge: 0 }) } }`
   and run the gate's command from step 2 → exit 1 with
   `[security-age-exception] .pnpmfile.cjs: age override: a pnpmfile hook`, and the file is still there (no pnpm
   command ran before the check). Delete the file.
4. Proof leg for the hygiene gate (as CI runs it: `node scripts/gate-proof.mjs leg --gate hygiene`, see `docs/ci.md`
   § Architecture and § Running the gates locally; commit first, it restores from HEAD): the clean run passes with
   no plant pattern in its output, and each of P1–P4 fails with its pattern from `contracts/hygiene-findings.md`.
   SC-004: each P1–P4 planted run stops at `node scripts/check-hygiene.mjs` (no `pnpm test:*` output after the
   finding), so the leg grows by at most four planted runs (expected ≈125 s for 27 plants, from 105 s for 23), well
   inside the 10-minute leg timeout.
5. Docs: `specs/003-security-age-exceptions/spec.md` FR-017 and US2 scenario 14, and the `age override` row of its
   `data-model.md`, carry the dated amendment note pointing here; its `contracts/cli.md` `checkAgeOverrides` entry
   points to `contracts/hygiene-findings.md`; `docs/ci.md`'s "age override" paragraph lists the hook routes and says
   no allowance exists, its hygiene command is the node-first one, and its Performance budgets row shows the
   measured leg time and 27 plants (FR-010).
