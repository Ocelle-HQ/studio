# Muster in Studio

[Studio epic #103](https://github.com/Ocelle-HQ/studio/issues/103) · [Interactive prototype](Ocelle-Studio-Muster.html) · [14-page PDF](Ocelle-Studio-Muster.pdf)

Download the HTML and open it locally in a modern browser. It contains the fonts, components, icons, example data and notices. No install or server is needed. The PDF has one bookmark per screen. Use the individual PNGs for reviews and issue references.

## Review route

Start in Reports → Behavior → Cases, then switch to Provenance and Report JSON. Open Findings and follow a warning to its source. In Cassettes, jump to exchange 9 of weather-routing to see a response without a tool call. In Compare, inspect the two opposing changes behind a net change of zero. Reset the demo to return to the initial selection.

| Screen | Review |
| --- | --- |
| [MUS-01 · Reports](MUS-01.png) | Filter by outcome and inspect recorded counts per layer. |
| [MUS-02 · Case evidence](MUS-02.png) | Open Behavior and expand the case, trials and evidence. |
| [MUS-03 · Provenance](MUS-03.png) | Inspect the binding and recorded input artifacts. |
| [MUS-04 · Findings](MUS-04.png) | Filter to warnings and trace a finding to its source. |
| [MUS-05 · Conflict resolution](MUS-05.png) | Read the precedence decision and the two competing rules. |
| [MUS-06 · Waivers](MUS-06.png) | Inspect the illustrative suppression and its original outcome. |
| [MUS-07 · Cassette · tool request](MUS-07.png) | Step through weather-routing and inspect a saved tool call. |
| [MUS-08 · Cassette · plain chat](MUS-08.png) | Read a chat response in the dark theme. |
| [MUS-09 · Skill comparison](MUS-09.png) | Expand the selection counts behind the unchanged 3/6 total. |
| [MUS-10 · Open report](MUS-10.png) | Preview behave.json without changing the project. |
| [MUS-11 · Suite index](MUS-11.png) | Inspect the case references in _suite-index.json. |
| [MUS-12 · Open cassette](MUS-12.png) | Inspect a single cassette and its recorded request and response. |
| [MUS-13 · Unsupported file](MUS-13.png) | Dismiss a rejected file and keep the previous view. |
| [MUS-14 · Report JSON](MUS-14.png) | Inspect the report document as inert text. |

## Evidence and limits

The sample corpus comes from [Ocelle-HQ/muster at 415bda95](https://github.com/Ocelle-HQ/muster/tree/415bda95326c2b28038624748e58f9b8dd848246). Recheck these development formats against the supported release before implementation.

- [Report fixtures](https://github.com/Ocelle-HQ/muster/tree/415bda95326c2b28038624748e58f9b8dd848246/fixtures/report) cover twelve layers. A thirteenth example adds an illustrative waiver to a Tools report. Do not treat demo counts, names or suppressions as real project results.
- [Cassette fixtures](https://github.com/Ocelle-HQ/muster/tree/415bda95326c2b28038624748e58f9b8dd848246/fixtures/cassettes) include scripted weather, forecast and memory examples. Playback moves through saved exchanges on a simulated clock. No models or tools run. A recorded request alone does not establish that a tool executed.
- [Saved skill snapshots](https://github.com/Ocelle-HQ/muster/tree/415bda95326c2b28038624748e58f9b8dd848246/examples/skills-diff) compare the same frozen questions. Both runs scored 3/6. The per-question changes describe these observations only.
- For Open JSON, try [behave.json](https://github.com/Ocelle-HQ/muster/tree/415bda95326c2b28038624748e58f9b8dd848246/fixtures/report/behave.json), [the skills index or a case file](https://github.com/Ocelle-HQ/muster/tree/415bda95326c2b28038624748e58f9b8dd848246/fixtures/cassettes/skills/recording), then an unrelated JSON object. Use synthetic data. The prototype checks selected shapes up to 5 MiB. Production validation belongs in the trusted host and core.

## Implementation boundaries

Reuse the Studio frame, Ocelle elements and tokens. The HTML is a design reference with a local picker, timers and bundled examples. Keep it outside the app bundle. Follow the [constitution](../../../.specify/memory/constitution.md) and [development workflow](../../development-workflow.md). Use property-driven screens, typed intents and a host-owned source of evidence. Show absent or inaccessible data explicitly. Respect the user's project and disclosure choices. Never infer a new verdict, execute a recording or write into a project.

See the epic for the component prerequisites and issue order. Its linked work covers reusable distribution and measurement bars, indexed navigation and icon coverage. Keep the report semantics, comparison and playback behavior in Studio.
