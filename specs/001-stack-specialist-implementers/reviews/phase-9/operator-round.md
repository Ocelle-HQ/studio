# Phase 9: operator round (principle VI wording)

Recorded by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck on 2026-12-27, under fork decisions F-1 and A1, option (a).

The orchestrator drafted two candidate wordings that meet FR-031 and showed them to the operator in the orchestrator
session. The operator chose "Draft wording (Recommended)". The approved text is appended to principle VI, after
"New code uses the new names; existing names change in the rename PR, not piecemeal.":

> During the Ocelle migration (#9 to #14), the custom elements and events that issue #6 (ADR-0089) renames may
> instead be renamed screen by screen, each with the screen being migrated; every other rename still happens in the
> rename PR.

The version line changes to 1.1.0, and Last Amended becomes the date of the constitution commit. Nothing else in the
constitution changes.

The alternative the operator did not choose was: "Exception: during #9 to #14, the #6 (ADR-0089) element and event
renames happen screen by screen with each migrated screen."
