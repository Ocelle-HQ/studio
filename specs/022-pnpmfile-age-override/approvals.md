# Operator decisions

Recorded by tooling/speckit/bin/record-gate.sh; one row per gate answer.

| At | Gate | Choice | Operator | HEAD | Note |
|---|---|---|---|---|---|
| 2026-12-27T20:25:00Z | spec | approve | human:MOES-Media | f071ea7e63c90dd7e9f8f838ef49fac9732d0b44 | D1 never allow and D2 decided by the operator; relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck |
| 2026-12-27T21:01:02Z | spec | approve | human:MOES-Media | acf6c89876a57cad7924e943040d1f768211cf2c | re-approval after check 3; covers forks 1a-5a and SPEC-2-02 (a); relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck |
| 2026-12-27T21:01:02Z | plan | approve | human:MOES-Media | ebf57da9d2d9ea72be34947601b30c7aa01c78f4 | R-06 residual (pnpm install in other jobs) goes to a follow-up issue; relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck |
| 2026-12-27T21:19:55Z | tasks | approve | human:MOES-Media | 20c332102a6d894a7281221e50c0dff994febcfa | fold ARCH-001, ARCH-002 and U2 into T008, T012 and T014 docs and task text; relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck |
| 2026-12-27T21:53:42Z | tdd-gap-phases-1-4 | accept | human:MOES-Media | 5e4a2c0a80b11ebd3ea29f3e94cf35cfaa8a2b43 | yaml-dependent hygiene tests fail in the tdd-check worktree (#63); pre-approved for all lanes; R1-03 widen matcher; relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck |
| 2026-12-28T00:38:59Z | spec | approve | human:MOES-Media | 2fc4186634b5a53d5beabce4f4481e675dd99a1a | re-approve at 2fc4186 (C3, C4/C5 b, C6/C7 a); Q1 a yml/yaml only; Q2 a residual, follow-up #153; relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck |
| 2026-12-28T01:09:07Z | spec | approve | human:MOES-Media | 6822eb0195c20f11ae61f5d55b8133898aa47068 | at 6822eb0: Q3 a, U1 a residual #153, lows folded, workflowFindings change to review; relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck |
| 2026-12-28T02:45:14Z | tasks | approve | human:MOES-Media | 7843cf52cd9dbab73c6faec3b9d49030c4116f4f | ARCH-009 a docs in T014; T016-T019 per C3-C7, Q1-Q3; ARCH-010 settled by receipt 3; relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck |
| 2026-12-28T04:06:54Z | feature | approve | human:MOES-Media | a706943a50fc696f3e523ad03f368a26fcdecffc | orchestrator merges when CI and Sonar green (operator grant); no fold or log trim; relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck |
