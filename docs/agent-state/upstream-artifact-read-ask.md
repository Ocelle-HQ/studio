# Upstream ask for open-kitty/spec-kitty-events (for the operator to post)

**Title:** Mission Status read service: an artifact read (list and content) in the Events 13 line

---

Hello, and thank you for the work on the Mission Status service.

**Use case.** We build a desktop app and a loopback dashboard that start the read service for one project and show its Missions, as the "Who runs it" section of `docs/guides/running-the-service.md` describes for external UIs. Besides status, our users open a Mission's planning documents (spec, plan, tasks, reviews) in a read-only viewer.

Up to `service-v0.1.0-rc.5` (`c4ae9879fb032518153be8c32b33fa591d7a1772`), the service served this through `listArtifacts` and `getArtifactContent`, with careful rules:
- a deny-by-default name allowlist;
- no dot segments;
- credential names excluded;
- size caps;
- 415 for non-text;
- link-safe reads.

**What changed.** The Events 13 cut removed both artifact routes, along with `/project`, `/drift` and `/ops` (`8e3000d93ebd4cc7cc30480c1a5d9e78f3938b83` and `cc4ec683ec628987ebf01ff962a8dfe68e3ad3d6`, #380, 2026-12-25). We understand the reasoning recorded in `contracts/mission-status/CHANGELOG.md`: none of them serves a record of the status log, and the service now reads only the ledgers in its storage directory. As far as we can see, there is no successor read for a Mission's documents. So a UI that may only read through published contracts has no way to show them.

**The ask.** Would you consider an artifact read again in the v13 line? Or could you tell us where it should live instead: a separate route group, a sibling service, or a documented `--json` CLI verb? A minimal shape that would cover us:

- `GET .../missions/{missionId}/artifacts`: a flat, capped list of eligible files (path, kind, size, modified time, readable), as before.
- `GET .../missions/{missionId}/artifacts/content?path=...`: the decoded text of one file, with the same refusals (not found, not text, too large, refused path, secret name).

It would carry the same guarantees as the rest of the service:
- read-only;
- loopback only, behind the Host and Origin guard and the bearer token;
- capped reads;
- no writes, no locks, nothing executed.

We only read; we never need a write path.

If an artifact read conflicts with the "records and factual views" scope, a pointer to the intended home is just as helpful. Until then, our viewer shows a clear "not served by this service" state.

Thank you for considering it.
