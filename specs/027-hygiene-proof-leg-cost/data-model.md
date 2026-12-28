# Data model: hygiene proof leg cost (mission 027)

## Run record (new, one per run of a leg, every gate)

| Field | Type | Clean run | Planted run | Rule |
|---|---|---|---|---|
| `id` | `"clean"` or integer ≥ 0 | `"clean"` | required | Otherwise the plant's 0-based index in `plant.json`. |
| `expectFailPattern` | string | absent | required | Equals `plant.json[id].expectFailPattern`. |
| `exit` | integer | required | required | The run's exit status (128 for a signal, as today). For a failing `prepare`, its exit status. |
| `ms` | integer ≥ 0 | required | required | Wall time of the run, including `prepare`. With `jobs` > 1 it is contended wall time: it includes what ran beside it. Per-run cost comparisons use `--jobs 1` figures. |
| `startMs` | integer ≥ 0 | required | required | Start of the run, as an offset from the leg's start. |
| `worker` | integer ≥ 0 | required | required | The worker that ran it: 0 with `--jobs 1`; with `--jobs N` > 1, the pool slot, 0 for the clean run (D1). |
| `refusingStage` | integer ≥ 0, `"prepare"` or `null` | integer or `null` | required | See below. |
| `matched` | boolean | absent | required | `expectFailPattern` is in the run's stdout and stderr. |

Both shapes have `additionalProperties: false`, and every field listed for the shape is required.

`refusingStage`:

- Stage-traced gate (hygiene, plan D3): the index into `ciCommand.split(' && ')` of the highest stage k such that
  stages 0 to k appear, in that order, as marker lines of the fd 3 trace (research.md § R4). `"prepare"` when the
  planted run's `prepare` failed, so no stage ran. On the clean run, `null` when it exits 0, otherwise its failing
  stage.
- A planted run of a stage-traced gate whose trace shows no stage, and whose `prepare` did not fail, fails the leg,
  naming the plant. It is never recorded as `null`.
- A clean run of a stage-traced gate that exits 0 must show every stage in order, or the leg fails.
- Every other gate: always `null`.

## Proof fragment (extended)

The existing fields keep their meaning (`gate`, `cleanExit`, `plantedExit` as the minimum planted exit,
`patternMatched`, `tokenAbsentFromCleanOutput`, `durationMs` as the leg's wall time, `excerpt`, and
`localWorktreeCleanAfterRestore` when local). Additions, both required for every gate:

- `runs`: an array of run records. It holds exactly one `"clean"` entry, then exactly one entry per plant, ordered
  by `id`. The leg sorts `runs` into this order before it writes the fragment, since pooled runs finish out of order;
  the leg's tests assert the order (serial and pooled). The order is not one of the validation rules below.
- `jobs`: integer from 1 to 32, the number of concurrent command streams the leg ran with.

Validation in `runLeg` (FR-004), and again in `assemble` against `loadPlants` in the checkout (FR-009). In `local`
mode with `--ref`, the legs run in a worktree of the ref while `assemble` reads the checkout, so the ref must have the
same `plant.json` files as the checkout (coverage has the same coupling today; `docs/ci.md` says so). The leg or
`assemble` fails, with the problem texts of contracts/leg-cli.md "Exit status", when:

- `runs` or `jobs` is missing, or a run has a key its shape does not allow;
- there is not exactly one `"clean"` run, or the clean run's exit is not 0;
- a plant index has no run;
- an index has more than one run;
- a run's id is not a plant index;
- a planted run's `expectFailPattern` differs from its plant's;
- a planted run's `exit` is 0 or its `matched` is false;
- a planted run of a stage-traced gate has `refusingStage: null`.

No proof record or `PROOF.md` is committed, so no older record must stay valid.

## Leg options (new)

| Option | Default | Rule |
|---|---|---|
| `--jobs N` | 1 | Integer from 1 to 32. With 1, plants run in place in the checkout, one after another (today's path). With N > 1, the leg runs at most N commands at once, the clean run included: the worktree pool of N (D1), and the checkout must be clean (D2). N > 1 is refused for a gate without the stage-traced runner. |
| `--deadline-ms M` | none | Integer > 0. Without it the leg has no deadline. When given and reached, every live run's process group is killed and the leg fails, naming the unfinished runs (`clean` for the clean run, `<id> '<expectFailPattern>'` for a plant). Refused for a gate without the stage-traced runner. CI passes it for hygiene only (480000, plan D5); `local` mode never passes it. |

## Pool worktree (transient)

The base is made by `mkdtempSync(join(root, 'proof-output', 'worktrees', 'gp-pool-'))`, so no two legs share it,
and is registered for `cleanupWorktrees`. Each worker's worktree is `<base>/w<k>`, k from 0 to N-1, created once per
leg by `git worktree add --detach <path> HEAD`. It must be clean (`git status --porcelain` empty) before each plant
and after each restore. It is removed with `git worktree remove --force` and `git worktree prune`, and the base with
it, when the leg ends, on success, failure or a signal.

## Trace environment file (transient, stage-traced gates)

One file per leg, mode 0600, in a directory made by `mkdtempSync(join(tmpdir(), 'gp-trace-'))`. Its content is
fixed (research.md § R4). The run's `BASH_ENV` points at it, and any inherited `PS4`, `BASH_XTRACEFD` and `BASH_ENV`
are removed from the run's environment. It is removed when the leg ends, on success, failure or a signal.
