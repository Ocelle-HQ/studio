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
| [RUL-13 · What agents get](RUL-13.png) | The rules an agent of one project gets, with their reasons. Its charter is up to date. |
| [RUL-14 · What agents get: one kind of work](RUL-14.png) | Only the rules for that work, and how many are for other work. |
| [RUL-15 · What agents get: charter behind](RUL-15.png) | The charter service does not answer. What agents get meanwhile. |
| [RUL-16 · Corrections that came back](RUL-16.png) | Two new tiles: a rule after the third time, and corrections of different projects. |
| [RUL-17 · A rule after the third time](RUL-17.png) | The three moments beside the rule, and a third answer. |
| [RUL-18 · These don't belong together](RUL-18.png) | What that answer does, before it is sent. |
| [RUL-19 · Corrections from different projects](RUL-19.png) | Join them, keep them apart, or leave one out first. |
| [RUL-20 · Write the rule yourself](RUL-20.png) | After joining makes three. The corrections stay above the form. |

RUL-13 to RUL-15 were approved on 31 December 2026. They need new parts of Kiblet
([issue 24](https://github.com/Ocelle-HQ/kiblet/issues/24)). A charter is only a copy of the approved rules, so no
screen changes one.

RUL-16 to RUL-20 were approved on 31 December 2026. They need
[Kiblet issue 30](https://github.com/Ocelle-HQ/kiblet/issues/30) and
[issue 31](https://github.com/Ocelle-HQ/kiblet/issues/31). Only these five screens have the two new tiles.

## The map, for later

[Interactive prototype of the map](Ocelle-Studio-Rules-Map.html)

A fourth tab, "Map", shows all rules and what they were made from. "Kibbles" are everything fed into Kiblet: decision
records, corrections, scan findings, notes and rules. The bubble design was chosen on 30 December 2026. It needs
the links Kiblet will keep in a later step, so it is not part of the first version.

| Screen | What to review |
| --- | --- |
| [MAP-01 · Everything](MAP-01.png) | One bubble per project, with its number of rules. Bigger means more kibbles. |
| [MAP-02 · One project](MAP-02.png) | Opened: one bubble per kind of work, and kibbles without a rule in a dashed one. |
| [MAP-03 · Rules up close](MAP-03.png) | Few enough to read: cards with the text of each rule. |
| [MAP-04 · One rule](MAP-04.png) | A rule with what it was made from and the rule it clashes with. |
| [MAP-05 · Find something](MAP-05.png) | Search makes the other bubbles paler and moves nothing. |
| [MAP-06 · A lot of data](MAP-06.png) | 894 rules and 51,467 kibbles. The smallest projects share one bubble. |
| [MAP-07 · Not linked to a rule](MAP-07.png) | The kibbles behind the dashed bubble. |

What the map must keep, also with real data:

- At most twelve things at once. Everything else is one level deeper.
- No text is cut, overlaps other text or breaks inside a word.
- Lines are always visible, not only under the pointer. No line runs over a name or over another bubble. Grey means
  made from the same kibbles, thicker means more. Red and dashed means a clash.
- A grey line without a free path is left out. Pointing at a bubble, or moving to it with the keyboard, names what it
  shares, so nothing is known from a line alone. A clash is always drawn.
- The soft colours only tell bubbles apart. Gold and red mean waiting and clash, and the words say it too.
- Below 720 pixels the bubbles stand in a grid without lines.

## Where the prototype is not the design

- **The password field.** RUL-01 and RUL-05 draw it inside the page. Principle II of the
  [constitution](../../../.specify/memory/constitution.md) says credentials never reach a webview. The operator decided
  on 30 December 2026 that the password is typed in a small separate window of the desktop app, outside the webview.
  The screens show the moment and the words.
- **Tabs, facts, tiles and modal frame** are drawn by hand here. In Studio use `ocelle-tabs`, `ocelle-facts`,
  `ocelle-action-row` with `layout="card"` and `ocelle-dialog`. The larger gold tile may be a gap in the library.
- **Not drawn:** earlier versions of a rule, reports about changed decision records, managing projects and keys,
  search and filters, loading states and most errors.

## Boundaries

Names, rules, dates and projects are made up. The texts of rules and records come from agents and files, so show
them literally and never render them as HTML or Markdown. Implement data-in, intent-out screens. Do not copy the
prototype's script or CSS, and do not treat these images as visual regression baselines.

## Source and redistribution

Both prototypes embed Studio's [vendored Ocelle build](../../../vendor/ocelle/VENDOR.json), including Schibsted
Grotesk, Lit and Ocelle elements, plus Lucide icons. The licences and notices are in their `licences` template. The
PNGs show the screens at 1360 × 1020.
