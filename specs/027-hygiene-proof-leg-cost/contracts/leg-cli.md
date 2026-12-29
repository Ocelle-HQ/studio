# Contract: `gate-proof.mjs leg`

```text
node scripts/gate-proof.mjs leg --gate <id> [--jobs N] [--deadline-ms M] [--out <dir>]
```

`--jobs` > 1 and `--deadline-ms` are accepted only for a gate with the stage-traced runner (hygiene, plan D3).

## Log lines (stdout, one per run, printed when the run ends)

```text
gate-proof: <gate> run clean worker <w> start <startMs> ms exit <n> <ms> ms stage <k|->
gate-proof: <gate> run plant <id> '<expectFailPattern>' worker <w> start <startMs> ms exit <n> <ms> ms stage <k|prepare|-> (<stage head>)
```

- `stage` is `-` when `refusingStage` is `null`: the clean run exiting 0, and every run of a gate without the
  stage-traced runner. The `(<stage head>)` part is then omitted. For a failed `prepare` it is `prepare`, and the
  stage head is `(prepare)`.
- `<stage head>` is up to the first three words of the refusing stage's text in `ciCommand`, sanitised. For the
  hygiene stages:
  - 0: `node tooling/speckit/bin/sync-check.mjs`
  - 1: `node scripts/check-hygiene.mjs`
  - 2: `pnpm test:scripts`
  - 3: `pnpm test:terminology`
- With `--jobs` > 1, `<ms>` is contended wall time; `start` and `worker` show which runs overlapped.

Before the final line, one summary line:

```text
gate-proof: <gate> runs <count>, sum <sum of run ms> ms, jobs <N>, leg <durationMs> ms
```

The final line is unchanged: `gate-proof: <gate> proven (clean 0, planted <n>, <ms> ms)`. Lines are sanitised like
every other harness output. On a failing leg, the lines of the runs that completed are printed before the problems.

## Exit status

- 0: every invariant holds (FR-002 to FR-004, FR-013).
- 1: any problem. Problems go to stderr as today, plus:
  - `deadline reached; unfinished: <id> '<expectFailPattern>', ...` (an unfinished clean run is named `clean`)
  - `checkout not clean; commit first (--jobs > 1 runs plants in worktrees of HEAD)`
  - `worktree not clean after restoring plant <id>`
  - run checks (data-model.md Proof fragment validation), in `runLeg` and, prefixed with `<gate>: `, in `assemble`:
    - `expected exactly one clean run, got <n>`
    - `run missing for plant <id> '<expectFailPattern>'`
    - `run duplicated for plant <id> '<expectFailPattern>'`
    - `unknown run <id>` (an id that is neither `clean` nor a plant index)
    - `run <id> expectFailPattern '<got>' differs from plant '<expected>'`
    - `planted run <id> '<expectFailPattern>' exited 0`
    - `planted run <id> '<expectFailPattern>' not matched`
  - `no refusing stage in the trace of plant <id>`
  - `clean run trace shows <k> of <n> stages`
  - `--jobs > 1 and --deadline-ms need the stage-traced runner; gate <gate> has none`
  - `stage tracing needs bash 4.1 or later at /bin/bash (found <X.Y>)`, or `(found none)` when `/bin/bash` is missing
    or reports no version: a traced gate only, from the probe made once before the pool starts any run
    (reviews/phase-2/round-2.md OP-01, OP-02)
  - `--jobs must be an integer from 1 to 32, got <value>`
  - `--deadline-ms must be an integer greater than 0, got <value>`

## CI

`ci.yml` `proof-leg` step:
`node scripts/gate-proof.mjs leg --gate ${{ matrix.gate }} --jobs ${{ matrix.jobs }}`, plus
`--deadline-ms ${{ matrix.deadline_ms }}` only when `deadline_ms` is not empty, then `--out proof-output/fragments`.
Each `include` entry sets `jobs` (hygiene 4, every other gate 1) and `deadline_ms` (hygiene `480000`, at most its
`timeout` × 60 000 minus 120 000; every other gate `''`), as the two lines after `install`. Hygiene's 4 is replaced
here if the phase 2 pool-mix measurement fixes another N (tasks.md T013).
