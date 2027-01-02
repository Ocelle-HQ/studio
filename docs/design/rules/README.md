# Rules in Studio

[Interactive prototype](Ocelle-Studio-Rules.html)

Kiblet is a separate open-source server that keeps the rules coding agents follow. Agents propose rules; nothing
counts until a person approves it. These screens are where that person does so. The mosaic with one modal per rule
was approved as the design direction on 30 December 2026. That approval covers the layout and the wording, not the
technical design.

Download the HTML and open it in a browser. It needs no server and sends nothing. The bar at the bottom switches
screens and is not part of Studio. Use the restart button to reset the example data.

| Screen | What to review |
| --- | --- |
| [RUL-01 · Connect a Kiblet](RUL-01.png) | Address and sign-in, in Settings. No hosted account. |
| [RUL-02 · The mosaic](RUL-02.png) | Rules that wait, as tiles. High priority is larger and comes first. |
| [RUL-03 · A new rule](RUL-03.png) | Exact text, reason, reach and origin, with approve, change and reject. |
| [RUL-04 · A change to a rule](RUL-04.png) | Text now and after a yes, invisible characters, a clash and a public project. |
| [RUL-05 · Your password](RUL-05.png) | Fresh proof before a yes. Not asked again for 10 minutes. |
| [RUL-06 · Public projects](RUL-06.png) | A separate yes, with exactly what public projects would get. |
| [RUL-07 · Approved rules](RUL-07.png) | Rules in force, and which of them public projects do not get. |
| [RUL-08 · An approved rule](RUL-08.png) | Change it, give it to public projects or stop it. |
| [RUL-09 · Add a rule](RUL-09.png) | A rule the person writes. Saving it approves it. |
| [RUL-10 · A question](RUL-10.png) | A decision record whose status is unclear. A yes does not make a rule. |
| [RUL-11 · Nothing waits](RUL-11.png) | The empty state. |
| [RUL-12 · Kiblet offline](RUL-12.png) | The server does not answer. |

## Where the prototype is not the design

- **The password field.** RUL-01 and RUL-05 draw it inside the page. Principle II of the
  [constitution](../../../.specify/memory/constitution.md) says credentials never reach a webview. The screens show
  the moment and the words, not where the field lives. The password is typed in a window of the desktop host (#188),
  never in a screen: the built screens have no field for it and only say that Studio asks for it.
- **Tabs, facts, tiles and modal frame** are drawn by hand here. In Studio use `ocelle-tabs`, `ocelle-facts`,
  `ocelle-action-row` with `layout="card"` and `ocelle-dialog`. What the library cannot draw, such as the larger gold
  tile, is in [component-gaps.md](component-gaps.md), with what the built screens take instead.
- **Not drawn:** earlier versions of a rule, reports about changed decision records, managing projects and keys,
  search and filters, loading states and most errors.

## Boundaries

Names, rules, dates and projects are made up. The texts of rules and records come from agents and files, so show
them literally and never render them as HTML or Markdown. Implement data-in, intent-out screens. Do not copy the
prototype's script or CSS, and do not treat these images as visual regression baselines.

## Source and redistribution

The prototype embeds Studio's [vendored Ocelle build](../../../vendor/ocelle/VENDOR.json), including Schibsted
Grotesk, Lit and Ocelle elements, plus Lucide icons. The licences and notices are in its `licences` template. The
PNGs show the twelve screens at 1360 × 1020.
