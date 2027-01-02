# Operator decisions

Recorded by tooling/speckit/bin/record-gate.sh; one row per gate answer.

| At | Gate | Choice | Operator | HEAD | Note |
|---|---|---|---|---|---|
| 2026-12-30T19:17:12Z | spec | approve | human:MOES-Media | 7e5b3fd6fe01c05da5db9addb10eb23fe7ffa8a4 | Spec approved after check 2 (clean); Q-S1/S2/S3 = a encoded; relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck |
| 2026-12-30T20:36:03Z | plan | approve | human:MOES-Media | 836970fe9fbc982bdbbb28de1a7f0c7cb22a1380 | Plan approved after squad r1 (verify 3 clean); O-2 = #203 before phase 1 confirmed; relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck |
| 2026-12-30T23:45:21Z | tasks | approve | human:MOES-Media | d777c086c87882ff018d968199b049d2d7efddd3 | Tasks approved; analysis decisions incl C1 Storybook exception until #17 visual harness pins the preview; gaps #201 #202; relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck |
| 2027-01-02T13:08:34Z | font-hooks | option-a | human:MOES-Media | a778f32cc4b8ed45ae4da20f420636c65387e729 | B1: G1 red rewrites the 6 beforeAll font hooks to wait for Ocelle faces; in mapping rewrite table; relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck |
| 2027-01-02T13:08:34Z | browser-flag | option-a | human:MOES-Media | 328a5aae6490d1a6771ee28fca0b00ef489ef607 | B2: revert T008, BROWSER_SELECTS_SOURCE stays false in 031; flip moves to a follow-up governance op that decouples 032 tests; relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck |
