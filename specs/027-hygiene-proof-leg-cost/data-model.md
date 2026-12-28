# Data model: hygiene proof leg cost (mission 027)

## Run record (new, one per run of a leg)

| Field | Type | Rule |
|---|---|---|
| `id` | `"clean"` or integer ≥ 0 | `"clean"` for the clean run; otherwise the plant's 0-based index in `plant.json`. |
| `expectFailPattern` | string | Present on planted runs; equals `plant.json[id].expectFailPattern`. |
| `exit` | integer | The run's exit status (128 for a signal, as today). |
| `ms` | integer ≥ 0 | Wall time of the run, including `prepare`. |
| `refusingStage` | integer ≥ 0 or `null` | Index into `ciCommand.split(' && ')` of the last stage started (R4); `null` on the clean run when it exits 0. |
| `matched` | boolean | Planted runs: `expectFailPattern` is in the run's stdout and stderr. |

## Proof fragment (extended)

The existing fields keep their meaning (`gate`, `cleanExit`, `plantedExit` as the minimum planted exit,
`patternMatched`, `tokenAbsentFromCleanOutput`, `durationMs` as the leg's wall time, `excerpt`, and
`localWorktreeCleanAfterRestore` when local). Additions:

- `runs`: an array of run records. It holds exactly one `"clean"` entry, then exactly one entry per plant, ordered
  by `id`.
- `jobs`: integer ≥ 1, the pool size the leg ran with.

Validation in `runLeg` (FR-004). The leg fails, naming the id or pattern, when:

- a plant index has no run;
- an index has more than one run;
- a run's id is not a plant index;
- a run's `expectFailPattern` differs from its plant's.

The record schema accepts `runs` and `jobs` as optional properties of a gate entry. A record without them stays
valid.

## Leg options (new)

| Option | Default | Rule |
|---|---|---|
| `--jobs N` | 1 | Integer from 1 to 32. With 1, plants run in place in the checkout, one after another (today's path). With N > 1, the worktree pool of N is used (D1), and the checkout must be clean (D2). |
| `--deadline-ms M` | 480000 | Integer > 0. When it is reached, every live run's process group is killed and the leg fails, naming the unfinished plants. |

## Pool worktree (transient)

`proof-output/worktrees/gp-pool-<pid>/w<k>`. It is created by `git worktree add --detach <path> HEAD` and registered
for `cleanupWorktrees`. It must be clean (`git status --porcelain` empty) before each plant and after each restore.
It is removed with `git worktree remove --force` and `git worktree prune` when the leg ends, on success, failure or
a signal.
