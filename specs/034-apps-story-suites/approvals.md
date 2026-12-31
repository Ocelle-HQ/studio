# Operator decisions

Recorded by tooling/speckit/bin/record-gate.sh; one row per gate answer.

| At | Gate | Choice | Operator | HEAD | Note |
|---|---|---|---|---|---|
| 2026-12-31T16:25:33Z | spec-2-01 | option-b | human:MOES-Media | fc80c23cd8f849ac40fefaccde19689cbabb8afd | Cargo suite default scope = every workspace member except opt-in-only legs (studio-desktop); default-members governs plain cargo test only; relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck |
| 2026-12-31T16:30:55Z | spec-2-01b | option-c | human:MOES-Media | 2992aa59bbe34028feae1022ac7056a1e659b8ed | studio-desktop stays in the default cargo scope until it depends on tauri or the apps/desktop manifest exists, then moves to the opt-in leg; relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck |
