---
triage: 029
issues: [188]
decision: mission
class: governance-security
areas: [security, rust-host, docs-hygiene]
target: "constitution-kiblet-boundary"
in_scope: [188]
out_of_scope: [187, 189, 190, 191, 107, 130, 20, 21]
semver: none
spec_prompt: "Settle in governance text (a narrow amendment of constitution principle II or a recorded reading, chosen by the operator) which component may talk to Kiblet, that it writes only through Kiblet's published owner interface and only after an explicit act of the person for one item, how the password and the sign-in secret are handled, and which addresses are allowed, keeping the operator's two decisions (password in a small desktop-host window outside the webview; no Rules section in the loopback dashboard in the first version) and the rules for Spec Kitty, Spec Kit and Muster unchanged, with the wording chosen by the operator from options and the guard test and derived guidance in step; no product code (#188; triage 029)"
status: approved
decided_by: "human:MOES-Media"
decided_at: 2026-12-30T02:16:00Z
---
# Triage 029: Decide how Studio may write to Kiblet and where the password is typed

## Issues read

- **#188** (open; labels `hosts`, `governance-security`; no comments): asks for a narrow amendment or a recorded
  reading of the constitution before any code exists. It has to say which component talks to Kiblet, when it may
  write, where the password is typed, where the sign-in secret is kept, which addresses are allowed and whether the
  dashboard may approve. Governance text, derived guidance and the decision record only.
- **#187** (open epic): Kiblet is optional and the source of truth, one answer at a time, no hosted account, no
  approval by an agent. Rust code and the wiring in Tauri wait until the shells are ported.
- **#190** (open, runs now on its own branch): the screens with example data, their TypeScript types and fixtures.
  **#189** (open): the wire format, the Rust side and the parity check, after #188, #190 and the port of the shells.
  **#191** (open, on hold until that port): the desktop connection, the consumer of what is decided here.
- **#107** (open): the same kind of question for reading Muster files. **#130** (open): pin the full text of
  principle II in the guard test. **#61** (open): record numbers collide between branches; 029 was assigned.
- **#20**, **#21** (open): the desktop and the dashboard host.

Settled in #188 by the operator on 30 December 2026, and not reopened here:

1. The password field is a small window of the desktop host, outside the webview. Principle II needs no exception for
   credentials.
2. The loopback dashboard has no Rules section in the first version. Approving is possible only in the desktop app.

The wording of an amendment is not settled.

Also read: the constitution (1.1.0); `tooling/speckit/test/constitution-ii.test.mjs`; `classes.json`;
`tooling/speckit/architecture-review.md`; `.claude/agents/rust-randy.md`; the
[design index](https://github.com/Ocelle-HQ/studio/blob/8cd4a6dc41a1cb7b64888a87f4cff8538e2e5ab1/docs/design/rules/README.md),
RUL-01 and RUL-05 at `8cd4a6dc`; triage and spec 021; the design of mission 016 (#127); and Kiblet's
[owner interface](https://github.com/Ocelle-HQ/kiblet/blob/e4949f5d9fc6153c9847801448657c1e60c3171f/openapi/owner.yaml),
which #188 names at `e4949f5d`. It was read from a supplied copy that was not compared with that commit, so the spec
rechecks each fact below that comes from it.

## Related work found

| Ref | Kind | Relation | Reason |
|---|---|---|---|
| #187 | open epic | parent, out of scope | Its exit criteria (no secret in a webview, a log or a file outside secure storage) are requirements on the text. |
| #189, #191 | open issues | blocked by this, out of scope | They implement the boundary. #189 gets its own triage. |
| #190 | open issue | related, out of scope | Runs in parallel on its own branch: no I/O, no password field. The mockups land with it, and so does the index's open point about where the password field lives. |
| #107 | open issue | same principle, out of scope | May amend principle II too. Whichever lands second rebases its text, version and guard. |
| #130 | open issue | same guard file, out of scope | Best landed first (fork 9). |
| #20 / #127 | open issue, open design PR | context | Its design uses OS dialogs for About. It has no password window. |
| #21 / #128 | open issue, open design PR | context | The proxy forwards only the contract's `GET` paths, which fits decision 2. |
| #99, triage and spec 021 | landed mission | precedent | Same principle; the operator chose the wording from options, guard test first. |
| `constitution.md` II | constitution | likely to amend | Silent on writing to another product and on outgoing connections of the Rust side. |
| `constitution-ii.test.mjs` | guard test | to extend | G3 needs the D7 scoping sentence to stay last; G4 pins the webview and credentials sentence; G8 pins the `rust-host` lens. |
| `classes.json`, `rust-randy.md`, `architecture-review.md` | derived guidance | to bring in line | Each restates principle II. |

No spec, op or earlier triage covers Kiblet, so there is nothing to fold into.

## Decision and class

**mission, class `governance-security`.** The work changes the constitution or records a binding reading of it, and
sets a security boundary. That class routes to a mission. It is not `decision-needed`: the direction is settled and
the remaining choices are bounded, so they belong in the operator round at the spec gate.

It is not `architectural` in its own right. No existing responsibility moves: network access stays in an adapter
under `crates/*`, screens and the shell still do no I/O. #189 and #191 carry their own class.

Areas: `security` (required by the class; secrets and write access), `rust-host` (the text governs the core and the
desktop host, and the lens text may change), `docs-hygiene` (public prose).

`review-plan.mjs plan governance-security --areas security,rust-host,docs-hygiene`: at least 16 agent calls for one
phase. Squad round 1: correctness, security, fresh, rust-host, docs-hygiene, architecture. A landing review and an
architecture landing review are required.

Semver `none`: no package, contract or product surface changes. The constitution's own version is fork 8.

## Scope

In scope, as one pull request to main:

1. The amendment or the recorded reading, in the operator's wording, covering every deliverable of #188.
2. A table in the spec: each action (sign in, give a fresh proof, read, approve, write and approve, reject, stop, give
   to public projects, answer a question, disconnect) for the desktop app and the dashboard, with the sentence that
   allows or refuses it.
3. The four refusals of #188, with an example each: a yes without an act of the person, a yes for several rules at
   once, a request from the webview to Kiblet, a secret in an event payload.
4. If the text changes: the version line, "What this replaces" where it describes principle II, the guard test and
   the derived guidance listed above.

Out of scope: product code, dependencies, types, fixtures and mockups; #189, #190 and #191; changes to Kiblet; the rules for
Spec Kitty, Spec Kit and Muster; GitHub issue text.

## Risks and open questions

Forks for the operator round at the spec gate. Recommendations are marked and are not decisions. No wording is
drafted here.

1. **Form.** (a) *Recommended:* amend principle II; it is silent on writes to another product and on connections that
   leave this computer, and a reading would have to infer both. (b) Record a reading and leave the text alone.
2. **Who talks to Kiblet.** (a) *Recommended:* one named Kiblet adapter in `studio-core`, as #188 proposes. (b) Any
   adapter. The host's password window hands the password to the core and makes no request itself.
3. **What "one item" covers.** Kiblet has no address that approves several rules, but `POST /owner/rejections`
   rejects up to 100 versions. (a) *Recommended:* one item for every write, so Studio never uses that address.
   (b) Only for a yes. One approval can also end other rules that the version replaces: say that this is one act if
   the person was shown it.
4. **Repeats.** Kiblet accepts the same request again after a lost answer. Does the first act of the person cover an
   automatic repeat? (a) *Recommended:* no; read the state first and let the person decide, as #190 and #191 describe.
   (b) Yes, for the identical request.
5. **The sign-in secret.** Rejecting and stopping need a sign-in but no fresh proof, so a stolen secret can do both
   for up to 12 hours.
   - No secure storage: (a) *recommended:* keep it in memory only and ask again after a restart; (b) refuse to
     connect. A plain file is refused either way.
   - Kiblet asks apps to keep the last sign-in after its end and send it as `earlier`. #191 wants that, and also
     removal on disconnect. Say that disconnecting removes it, and what happens when Kiblet cannot be reached then.
6. **Addresses.** RUL-01 shows `http://localhost:8181`. (a) *Recommended:* plain HTTP only to a loopback address,
   HTTPS with a verified certificate for everything else, no redirect followed with a secret. (b) Also plain HTTP in a
   private network. Say whether a private certificate authority of the person is accepted.
7. **How much goes into the constitution.** (a) *Recommended:* the boundary only (who, what, on whose act, no secret
   in a webview); storage, addresses and repeats go into the decision record that #191 must follow. (b) Everything.
   The same choice applies to "no Rules section in the dashboard": it is limited to the first version, so permanent
   text would say more than was decided.
8. **Version.** (a) *Recommended:* 1.2.0 if the text changes. (b) Keep 1.1.0, as 021 kept its number while the
   ratification was pending. A recorded reading changes no version.
9. **#130.** (a) *Recommended:* land it first, so that this amendment meets a guard that pins the whole principle.
   (b) Take it into this mission. (c) Leave it for later; an added sentence that weakens the rule then passes.

Risks:

- *"Outside the webview" is easy to miss.* A second Tauri window normally holds a webview too. The decision needs a
  field drawn by the operating system or a native toolkit. No design covers this yet, and it may need a dependency for
  each platform. The spec should say what counts, and #191 should prove it on Linux, macOS and Windows.
- *Principles IV and V.* A native window cannot use Ocelle elements, and it still needs keyboard access and accessible
  names. The spec should record how principle V reads for it, or name the exception with a sunset.
- *What the person approves.* RUL-05 shows the rule's text above the password. If the page and the window disagree, the
  person proves presence for something else. Say what the window must show.
- *A webview can send an intent.* The core cannot tell a click from a script in the page. The spec should say what
  counts as an explicit act, above all during the 10 minutes in which Kiblet asks for no password.
- *Who commits the edit.* `scope-check.sh` denies the constitution to the implementer role; the orchestrator commits
  the operator's text verbatim, as in 021. The guard test is the red commit.
- *Kiblet can still change.* 18 operations in the copy that was read are marked `x-planned: true`, among them every
  approval. The text should name the published interface, not single addresses.
