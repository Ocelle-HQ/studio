# Operator decisions

Recorded by tooling/speckit/bin/record-gate.sh; one row per gate answer.

| At | Gate | Choice | Operator | HEAD | Note |
|---|---|---|---|---|---|
| 2026-12-31T16:25:33Z | spec-2-01 | option-b | human:MOES-Media | fc80c23cd8f849ac40fefaccde19689cbabb8afd | Cargo suite default scope = every workspace member except opt-in-only legs (studio-desktop); default-members governs plain cargo test only; relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck |
| 2026-12-31T16:30:55Z | spec-2-01b | option-c | human:MOES-Media | 2992aa59bbe34028feae1022ac7056a1e659b8ed | studio-desktop stays in the default cargo scope until it depends on tauri or the apps/desktop manifest exists, then moves to the opt-in leg; relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck |
| 2026-12-31T16:34:18Z | spec-2-01c | option-b | human:MOES-Media | e0a1023dfe7fea8daaded4df4646202f12fe57f9 | Phase HEAD tree decides leg-only for all runs; base compile errors via 014 FR-016 (plan verifies tauri case); relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck |
| 2026-12-31T16:44:50Z | spec-2-01d | option-a | human:MOES-Media | 278adb91d2e54f087827d0ac00d30db0f8d4d167 | Reverse case fails closed (exit 2), documented; such a phase gets its own decision or tdd-exempt; relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck |
| 2026-12-31T16:44:50Z | spec-2-01e | option-a | human:MOES-Media | cb043d8070a160415e5798e365d97ab548818835 | e2e-faults leg mirrors the studio-desktop leg in non-leg-only worktrees; xvfb-run still required; relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck |
| 2026-12-31T16:49:13Z | spec-2-01f | option-a | human:MOES-Media | 245697935c11fb86f27876343efa236f94296d90 | An integration test file that collects zero tests is exit 2 (no tests ran); no file at all is allowed; relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck |
| 2026-12-31T17:39:51Z | spec | approve | human:MOES-Media | a06257b7ee4f907454d5336970bdbda9111333aa | Check 3 clean; notes SPEC-3-01..03 carried to plan; relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck |
| 2026-12-31T20:58:12Z | spec | approve | human:MOES-Media | 496f2d15e99ab54e8d77dd0b2c63c59e97e4f3fc | Re-approved as amended by squad r1 fixes 18828d8f: FR-002 suppression, FR-009 stub+xvfb, FR-020 item-level, 2 sentences; relayed by orch session_01PdRUzLLMTUsYhrGHpfXHck |
| 2026-12-31T20:58:12Z | plan | approve | human:MOES-Media | 8114a0b1af67bfe75d04ba06e261efc63e7badd8 | C1 confirmed (.github/workflows only); C2 confirmed (Cargo.toml, build.rs as e2e-faults inputs); relayed by orch session_01PdRUzLLMTUsYhrGHpfXHck |
| 2026-12-31T21:28:50Z | plan | approve | human:MOES-Media | 088f398abf1910973649d9ff8fa068f3388ad7fe | Re-approved as amended by 088f398a (I1: suite-level problems, D3 sentences); relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck |
| 2026-12-31T21:35:29Z | plan | approve | human:MOES-Media | b936d230146ba7ff5f3eab11b8b4dc8e45e9ec34 | Re-approved as amended by 192c3248+1b092d7f (pre-check order, integration build failure rule); relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck |
| 2026-12-31T22:06:08Z | tasks | approve | human:MOES-Media | cb4a0b24df4a3c8734567fa24f38110bf1198744 | G1 a stricter frontendDist clear approved; G2 a document in T046; G3 main-merge row at T001; G4 a; relayed by orch session_01PdRUzLLMTUsYhrGHpfXHck |
| 2027-01-02T12:41:07Z | main-merge | accept | human:MOES-Media | 5d16b0cea845ef9cc7286aac2538731414407e9d | G3 (tasks gate cb4a0b24): main 191b6a26 incl 032 748b21d3 merged as 5d16b0ce at T001, no conflicts; relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck |
| 2027-01-02T12:56:17Z | tasks | approve | human:MOES-Media | 3f0faf4f2f2ea71451cc2250c4c2dad92c4d6085 | Re-approved after T001 fold 2fde0689 and 7ac7fdd4: (1) STORY_TEST_SHARED_ONLY stays separate from 032's variable; (2) further main merges need own row; relayed by orch session_01PdRUzLLMTUsYhrGHpfXHck |
