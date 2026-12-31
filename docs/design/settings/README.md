# Studio settings and first launch

[Implementation tracker](https://github.com/Ocelle-HQ/studio/issues/70) · [Ten-page PDF](Ocelle-Studio-Settings.pdf) · [Offline prototype](Ocelle-Studio-Settings.html)

Open a PNG below for one screen. For the interactive version, open the HTML file from a local checkout in a browser. All assets are embedded. The bottom review bar switches scenes and host mode. It is not part of Studio. Reload to reset the demo.

| Screen | What to review |
| --- | --- |
| [SET-01 · General](SET-01.png) | Startup, recent projects, default view and local preferences. |
| [SET-02 · Appearance](SET-02.png) | Light, dark and system theme, density and reduced motion. |
| [SET-03 · External tools · available](SET-03.png) | Discovery source, detected version, path override and connection test. |
| [SET-04 · External tools · needs attention](SET-04.png) | Different responses to missing, incompatible and optional tools. |
| [SET-05 · Project settings](SET-05.png) | Application defaults versus local per-checkout overrides. |
| [SET-06 · Dashboard layout](SET-06.png) | Widget visibility, ordering and preview, view and refresh options. |
| [SET-07 · Diagnostics](SET-07.png) | Service health, schema compatibility, reader state and safe report export. |
| [SET-08 · First launch](SET-08.png) | Initial checks and a useful path forward when an optional tool is missing. |
| [SET-09 · Choose a provider](SET-09.png) | A checkout containing both project markers. Choose once or remember locally. |
| [SET-10 · Dashboard · interrupted](SET-10.png) | An interrupted live stream with last-known data, diagnostics and recovery. |

## Walkthroughs

1. In SET-04, choose **Browse**, select a sample Mission Status executable, test the connection and apply it. Return to Missions. Compare with **Dashboard** mode where binary configuration belongs to the host.
2. Start at SET-08 and open the sample project. In SET-09 choose Spec Kit and check the active provider in SET-05.
3. In SET-06 move a widget, hide it, check the preview and restore defaults. In SET-02 switch themes and narrow the window to inspect the sidebar and drawer.

## Implementation boundary

The prototype uses synthetic state. Paths, timings, versions, compatibility and scan results are illustrative. No binary runs and no setting is persisted. An image describes a state, not permission to add a capability. In particular, never accept an executable from a checkout or browser client. Dashboard retry can reconnect an existing read stream, never start a process. Display stale content only if the host actually holds a previous successful result.

Use the [constitution](../../../.specify/memory/constitution.md), [workflow](../../development-workflow.md) and current host contracts. Implement real screens as data-in, intent-out elements. Reuse Ocelle primitives and tokens. Do not copy the prototype controller, sample checks or CSS into production, import this directory at runtime, or treat these design images as approved regression baselines.

## Source and redistribution

The prototype embeds Studio's [vendored Ocelle build](../../../vendor/ocelle/VENDOR.json) from [ocelle-components at ca11119](https://github.com/Ocelle-HQ/ocelle-components/commit/ca11119496b44d252a480d4ce4416746692b18ce), including Schibsted Grotesk, Lit and Ocelle elements, plus Lucide icons. The HTML includes the licences and notices in its `licences` template. The repo copy uses generic workspace paths. The PNGs and PDF show the same ten scenarios at 1360 × 1020 with the review controls replaced by a screen identifier. SET-02 demonstrates dark mode.
