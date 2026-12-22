---
name: speckit-story-implement
description: Implement the open tasks of one tasks.md phase test-first and commit them
compatibility: Requires spec-kit project structure with .specify/ directory
metadata:
  author: Ocelle-HQ
  source: story:commands/speckit.story.implement.md
  version: 2.2.0
user-invocable: true
disable-model-invocation: false
---

# Implement One Phase, Test-First

Implement the open tasks of **one** phase of the current feature's `tasks.md`, red first. A phase is one
`## Phase N: ...` section and the unit of review. Do not touch tasks of any other phase. The constitution's
Test-First principle is non-negotiable here.

## User Input

```text
$ARGUMENTS
```

The input names the phase: `phase=<N>` or a bare number. If it names none, stop with an error: this command
never picks a phase itself.

It may also name the routed profile: `profile=<p>` (the `studio-story` workflow passes the `profile` of its `route`
step). When it does, read `FEATURE_DIR/reviews/phase-<N>/route.json` first: if that file is missing or its `profile`
is not `<p>`, stop with an error and change nothing (refuse the run; never re-route or pick a profile yourself).
Otherwise read `.claude/agents/<p>.md` and follow its stack section (`implementer-ivan`: its general notes section,
when it has one) together with its shared contract, which states the same test-first rules as the steps below.

## Steps

1. Run `.specify/scripts/bash/check-prerequisites.sh --json --require-tasks --include-tasks` from the repository
   root and read `FEATURE_DIR`. Read `tasks.md`, `plan.md`, `spec.md`, `.specify/memory/constitution.md` and, if
   present, `data-model.md`, `contracts/`, `research.md` and `quickstart.md`.
2. Run `.specify/extensions/story/scripts/base.sh <N>` once, before any change. It records the commit this phase
   starts from, and it refuses to start while the previous phase is incomplete: if it fails, stop and report it.
3. Find the `## Phase <N>:` section. Its open tasks (`- [ ] T...`) are the work. If it has none, report that and
   stop without a commit. For a user-story phase, read that story in `spec.md` (acceptance scenarios,
   independent test): the phase is done when those scenarios pass, not merely when its tasks are ticked.
4. **Scaffold (only if the tests need modules that do not exist yet).** Commit the new modules with their exported
   signatures and no behaviour (functions throw `not implemented` or return a neutral value; nothing is wired into
   existing code), and no test file: `chore(<feature>): phase <N> scaffold`, signed off. Run
   `.specify/extensions/story/scripts/scaffold.sh <N>`; it must report `"recorded": true`.
5. **Red.** Write the tests for the whole phase first: one or more tests per acceptance scenario and per behaviour
   the tasks name (rendered DOM and accessibility tree, events and payloads, keyboard paths, host responses, Rust
   return values and errors). Each test asserts something that is false today. No assertion-free tests, no
   assertions in conditionals, no `skip`/`only`/`#[ignore]`, no snapshot as the only assertion, no assertion on a
   mock instead of the unit. Change only test files (the `test_pathspec` of
   `.specify/extensions/story/story-config.yml`). **Rust:** a red test goes in the crate's `tests/` directory; an
   inline `#[cfg(test)]` module is source, so a red commit cannot contain it. If a behaviour can only be tested
   inline, write `FEATURE_DIR/reviews/phase-<N>/tdd-exempt.md` (frontmatter `kind: rust-inline` and `reason:`) and
   say why; the reviewer judges it.
   - Commit them alone: `test(<feature>): phase <N> red — <phase title>`, signed off (`git commit -s`).
   - Run `.specify/extensions/story/scripts/red.sh <N> phase`. It must report `"tests_only": true` and
     `"red": true`. Read `red-phase.log`: every new test must fail **because the behaviour is missing**, not
     because of a syntax, import or setup error. If any test passes or fails for the wrong reason, fix the
     tests, amend the red commit, and run `red.sh` again.
   - If the phase has no behaviour a test could observe (documentation, runner setup), write `tdd-exempt.md` with
     `kind` (`docs-only`, `runner-setup` or `no-behaviour`) and `reason` instead, and skip the red step. The change
     class limits the kinds; `tdd-check.sh` rejects a kind the class does not allow.
6. **Green.** Implement the tasks in order, respecting `[P]` markers and file dependencies, keeping to the
   constitution. Compare what you build against the approved spec, plan and contracts; never silently relax a rule.
   Do not weaken, skip, delete or loosen any test written in the red step. If a red test is wrong, replace it with
   a stricter one and record the reason in the commit body. Escalate a real design conflict instead of resolving
   it yourself.
7. Tick each finished task as `- [X]` in `tasks.md`. Leave a task open if it is not finished, and say why.
8. Commit the implementation and the ticked tasks: `feat(<feature>): phase <N> — <phase title>` (or `fix(...)` for a
   bug fix) with the task ids in the body, signed off. Then run the project's fast checks that exist on that exact
   commit and record its SHA as the tested candidate in your report. All tests must pass. A check you could not run
   (a missing tool) is reported as not run, never as passed. Do not push.

## Report

The red commit and what failed in it (or the exemption and its kind), tasks done, tasks left open (with reasons),
the tested candidate SHA, checks run and their result, and the commit ids.