# T003: merge of main before Phase 1

- Merge commit (`BASE`): eb8abcca, `git merge --signoff origin/main` at 58a9e14 (mission 014, #150), never a rebase.
- Plan precondition 2 check: `git log --oneline 753b212..origin/main -- crates/kitty-core crates/kitty-stub` lists
  a5d234a8 (op 004, #65) and also 82b1ba9d ("fix(deps): hold block-buffer at 0.12.2 for sha2 0.11.3; add a SHA-256
  known-answer test", via #142/#143), which adds a test to `crates/kitty-core/src/contract.rs` and pins
  `block-buffer` at 0.12.2 in `Cargo.lock` (the root `Cargo.toml` change is only the date comment on the `sha2` line).
- Operator decision on T003 (2026-12-28, relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck): (a) accept.
  82b1ba9d counts as compatible. Phase 1 carries the SHA-256 known-answer test along with `contract.rs` and keeps the
  `block-buffer` pin. The Phase 1 review checks that the test still runs and passes at its new path.
