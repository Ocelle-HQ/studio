# Contract: `gate-proof.mjs leg`

```text
node scripts/gate-proof.mjs leg --gate <id> [--jobs N] [--deadline-ms M] [--out <dir>]
```

## Log lines (stdout, one per run, printed when the run ends)

```text
gate-proof: <gate> run clean exit <n> <ms> ms stage <k|->
gate-proof: <gate> run plant <id> '<expectFailPattern>' exit <n> <ms> ms stage <k> (<stage head>)
```

`<stage head>` is the first three words of the refusing stage, for example `node scripts/check-hygiene.mjs`. The
final line is unchanged: `gate-proof: <gate> proven (clean 0, planted <n>, <ms> ms)`. Lines are sanitised like
every other harness output.

## Exit status

- 0: every invariant holds (FR-002 to FR-004, FR-013).
- 1: any problem. Problems go to stderr as today, plus:
  - `deadline reached; unfinished: ...`
  - `checkout not clean; commit first (--jobs > 1 runs plants in worktrees of HEAD)`
  - `worktree not clean after restoring plant <id>`
  - `run missing/duplicated/unknown for plant <id>`

## CI

`ci.yml` `proof-leg` step:
`node scripts/gate-proof.mjs leg --gate ${{ matrix.gate }} --jobs ${{ matrix.jobs }} --out proof-output/fragments`.
Each `include` entry sets `jobs`: hygiene 4, every other gate 1.
