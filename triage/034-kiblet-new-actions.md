---
triage: 034
issues: [213]
decision: mission
class: governance-security
areas: [security, rust-host, docs-hygiene]
target: "kiblet-new-actions"
in_scope: [213]
out_of_scope: [187, 189, 190, 191, 210, 211, 212, 214, 107, 61]
semver: none
spec_prompt: "Add to the binding decision record specs/029-constitution-kiblet-boundary/spec.md which new Kiblet actions the desktop app may use, exactly as the operator allowed them in the table of #213: for each action the act of the person, what the screen shows before, and the refusal for the dashboard; say that the one item is one entry on the screen, that private text stays out of logs, diagnostic events and files, and which risk is accepted; keep the answers of #188, leave principle II alone unless its words do not fit, and bring the guard test and the derived guidance in step; no product code (#213; triage 034)"
status: approved
decided_by: "human:MOES-Media"
decided_at: 2026-12-31T01:28:23Z
---
# Triage 034: Decide which new Kiblet actions the desktop app may use

## Issues read

- **#213** (open; `hosts`, `governance-security`; no comments): extends the closed list of allowed Kiblet actions.
- **#188** (closed): made that list. **#187** (open epic): the parent.
- **#211**, **#212** (open): the screens for corrections and for the map, with example data. They do not wait for this.
- **#214** (open, on hold): the consumer. It wants a test that no action outside the list exists in the adapter.
- **#210** (open): what agents get. **#107** (open): may amend principle II for Muster.
- **#61** (open): record numbers collide between branches. 034 was assigned; the highest number on this branch is 030.

Settled by the operator on 31 December 2026, and not reopened here: every row of the table in #213 is allowed as
proposed. One press answers one entry on the screen, and the person may leave corrections out of it before.

Also read: the constitution (1.2.0); `specs/029-constitution-kiblet-boundary/spec.md` and `triage/029`;
`tooling/speckit/test/constitution-ii.test.mjs`; `classes.json`; `rust-randy.md`; `architecture-review.md`;
Kiblet's public `openapi/owner.yaml` at `5c1dee48`.

**Not read:** Kiblet issues 28, 30, 31 and 32. They were not reachable from here. Specify checks their text. Nothing
below says what they contain beyond what the Studio issues say about them.

## Related work found

| Ref | Kind | Relation | Reason |
|---|---|---|---|
| `specs/029-…/spec.md` | landed record | to extend | Its table "Actions and hosts" is the closed list (D17). FR-023 lets it change only in a governance-security pull request with the operator's approval. |
| `constitution.md` II | constitution | probably unchanged | See "Form" below. |
| `constitution-ii.test.mjs` | guard test | to change | G13 pins the digest of the record; G8 pins the lens texts; G10 pins principle II. |
| `classes.json` | derived guidance | to bring in step | The `lit` and `svelte` lenses name the confirmation only for "reject, stop and leave out", and only changes of "a rule or a question". |
| `rust-randy.md`, `architecture-review.md` | derived guidance | to check | They point to the record, so they may need no change. |
| #214, #189, #191 | open issues | out of scope | They implement what is allowed. |
| #107 | open issue | same guard file | Whichever lands second updates the guard. |

Mission 029 has landed, so this is not a fold: it needs its own gates and reviews.

## Decision and class

**mission, class `governance-security`.** The work changes a binding record under the constitution, its guard and review
guidance. That class has only the mission route. It is not `decision-needed`, because the operator decided the content.
It is not `architectural`: no responsibility moves between screen, shell, host and core.

Areas as in 029: `security` (write access and private text), `rust-host` (the list binds the adapter), `docs-hygiene`.
One phase is enough. Semver `none`: no package, contract or product surface changes.

## Scope

In scope, as one pull request:

1. An addition to the 029 record: for each action of #213 and each host, the answer, the act, what the screen shows
   before, and the sentence that decides. The dashboard is refused everything.
2. What the one item is: one entry on the screen, with exactly the corrections still in it. The refusals, with an
   example each: several entries with one press, joining by Studio itself, a yes for a rule as part of joining, and an
   action that is not in the list.
3. The rule for private text of several projects, and the new accepted risk.
4. The guard test first (red), then the record and the derived guidance.

Out of scope: product code, Rust, screens, types and fixtures; changes to Kiblet; the rules for other tools; managing
keys; setting aside all reports of one key, which stays refused; every answer of #188.

## Risks and open questions

For the spec. Recommendations are marked and are not decisions.

1. **Form.** *Recommended:* no change of the constitution. Principle II limits changes of "a rule or a question" and
   leaves the list of actions to the record. A joined entry is neither, so the record can define it as an item of its
   own. If the spec check finds that the words do not fit, the reason goes to the operator with the smallest wording.
2. **Place.** *Recommended:* one dated section at the end of the 029 record, and a short pointer to it where the old
   text calls its list closed and where it defines "Item" and "Write". The present rows and decisions stay as they are.
   A separate file does not work alone: principle II names the 029 file.
3. **After the press.** #213 does not say what happens after a lost answer or when the entry has changed.
   *Recommended:* as D5 and FR-006, which fits #211 and #214: nothing is repeated or sent for a new state by itself.
4. **Undoing.** Whether a joined or separated entry can be changed back is not known here. Specify checks it, because
   joining takes one press without a confirmation. If it cannot be undone, the accepted risk says so.

Risks:

- *The accepted risk must be exact.* Harmful code in the webview cannot approve through the new actions. D4 still
  names the 10 minutes in which it could approve. Joining can also help a group reach the number at which a rule is
  proposed; that rule still needs its own yes.
- *Reading grows.* The page then holds private text of several projects. FR-008 covers only the password and the
  sign-in secret, so the rule for this text is new.
- *Other actions look close but are not in #213.* "Try now" for a charter (#210), and the requests for an exception
  that Kiblet's owner interface has at `5c1dee48`, stay refused until the operator decides about them. Whether its drift
  reports are the "scan findings" of #213 is checked in specify.
- *Kiblet's new actions have no address yet.* The owner interface at `5c1dee48` has none for corrections. The record names
  actions, and #214 rechecks them.
