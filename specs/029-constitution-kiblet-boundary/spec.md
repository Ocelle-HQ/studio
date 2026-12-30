# Feature Specification: How Studio may write to Kiblet and where the password is typed

**Feature Branch**: `claude/kiblet-rules-boundary`

**Created**: 2026-12-30

**Status**: Draft

**Input**: User description: "Settle in governance text (a narrow amendment of constitution principle II or a recorded
reading, chosen by the operator) which component may talk to Kiblet, that it writes only through Kiblet's published
owner interface and only after an explicit act of the person for one item, how the password and the sign-in secret are
handled, and which addresses are allowed, keeping the operator's two decisions (password in a small desktop-host window
outside the webview; no Rules section in the loopback dashboard in the first version) and the rules for Spec Kitty,
Spec Kit and Muster unchanged, with the wording chosen by the operator from options and the guard test and derived
guidance in step; no product code (#188; triage 029)"

## Background

Studio only reads from other tools so far. [Kiblet](https://github.com/Ocelle-HQ/kiblet) is a separate open-source
server that keeps rules for coding agents, and a rule counts only after a person approves it. Studio becomes the place
for that yes (#187). It is the first time that Studio changes something in another product, so the constitution has to
say what is allowed before code exists.

Principle II of `.specify/memory/constitution.md` (1.1.0) says that I/O lives only in adapters, which state of Spec
Kitty and Spec Kit a host may read, that host servers bind `127.0.0.1`, that the desktop webview makes no network
requests, and that credentials never reach a webview. It says nothing about writing to another product, about
connections that the Rust side opens to a server, or about a password.

**Already decided by the operator** (in #188, 2026-12-30), not reopened here:

- **O1**: the password is typed in a small window of the desktop host, outside the webview. Principle II needs no
  exception for credentials.
- **O2**: the loopback dashboard has no Rules section in the first version. Approving is possible only in the desktop
  app.

**The wording is the operator's.** This spec sets what every wording must meet. Agents offer drafts as options, never as
a decision (FR-017).

Terms:

- **Kiblet**: the server, reached at one address that the person enters.
- **Owner interface**: what Kiblet publishes in `openapi/owner.yaml` for apps of its owner. Not its database, its files,
  its commands, or the interface for agents.
- **Kiblet adapter**: the code that sends requests to the owner interface.
- **Item**: one version of one rule, or one question.
- **Yes**: an approval, a written version that is approved in the same step, an approval for public projects, or a
  question answered with "treat as accepted".
- **Write**: every request that changes something about an item: a yes, a rejection, a stop (Kiblet: withdrawal), or a
  question answered with "leave out".
- **Sign-in secret**: the value that Kiblet returns for a sign-in. It works for 12 hours.
- **Fresh proof**: the password sent again. It lasts 10 minutes and belongs to one sign-in.
- **Password window**: the window of O1.

### Facts about Kiblet that the decisions rest on

Read on 2026-12-30 from the public repository: the
[owner interface](https://github.com/Ocelle-HQ/kiblet/blob/e4949f5d9fc6153c9847801448657c1e60c3171f/openapi/owner.yaml)
at `e4949f5d`, and
[who may use Kiblet](https://github.com/Ocelle-HQ/kiblet/blob/102fb373df338be72ec15b7bfe72134e94fcb968/docs/access.md)
at `102fb373` (branch `feat/kiblet-approval`, not merged then).

| # | Fact | Source |
|---|---|---|
| K1 | Each yes needs a sign-in and a fresh proof. A rejection, a stop and "leave out" need only a sign-in. | owner interface, `x-fresh-proof` |
| K2 | No address approves several versions. `POST /owner/rejections` rejects many. | owner interface |
| K3 | Sending the same request again is safe: if it is already stored, the answer is the success. After a 503 a change may be stored, and Kiblet says to look before sending again. | owner interface, "Sent again", "Answers that are not a success" |
| K4 | Kiblet asks an app to keep its last sign-in after its end and to send it as `earlier` at the next sign-in, so that a program that guesses passwords cannot keep the app out. Until its end it is a working secret. | owner interface, "Keep the last sign-in" |
| K5 | While Kiblet is stopped, another program on the computer can take its port and receive the password. Kiblet's docs advise a certificate that the app checks, also on `127.0.0.1`. | access docs, "Your own computer, with agents on it" |
| K6 | Kiblet listens on `127.0.0.1` only and speaks plain HTTP unless it is given a certificate. `localhost` can also mean `::1`, where another program can listen. | access docs, "Sign in", "Reach Kiblet from another computer" |
| K7 | A web proxy that is set on the computer can receive the password. | access docs, "Sign in" |
| K8 | The certificate in Kiblet's instructions is self-signed, and the person is told to make the app trust that file. The instructions were tried on Linux only. | access docs |
| K9 | An agent under the same computer account as Kiblet can become the owner. An agent under the person's account can change the programs that the person starts. No app can prevent either. | access docs, "Which case is yours?" |
| K10 | 18 operations are marked `x-planned: true`, among them every operation on rules and questions. | owner interface |

## Decision points (operator round)

The operator chooses one option per point, or gives another answer. Recommendations are not decisions. A point without a
recorded answer reads **pending**. Answers are recorded with their date; the operator's id is in `approvals.md`, written
at the gate that accepts them.

| # | Decision point | Options | Recommendation | Decision | Date |
|---|---|---|---|---|---|
| D1 | Form | (a) Amend principle II. (b) Record a reading and leave the text alone. | (a): the text is silent on writing to another product, so a reading would have to invent the rule. | **pending** | |
| D2 | Who talks to Kiblet | (a) One Kiblet adapter in `studio-core`. (b) Any adapter under `crates/*` or `apps/*`. | (a): one place to review, and the password window makes no request itself. | **pending** | |
| D3 | What "one item" covers | (a) Every write is for one item, so Studio never sends one request for many rejections (K2). (b) Only a yes is for one item. | (a): one simple rule, and a rejection cannot be undone. | **pending** | |
| D4 | What counts as the act of the person for a yes | (a) The press of the action in Studio's screen, for the item that is open. The password window appears only when Kiblet asks for a fresh proof. (b) As (a), and each yes is also confirmed in a window of the desktop host, even when no password is needed. | (a): it is the approved flow of RUL-05. Its cost: during the 10 minutes of a fresh proof, code that got into the webview could send a yes. | **pending** | |
| D5 | Repeating a write after a lost answer | (a) Never by itself: Studio reads the item first and the person decides. (b) Studio may send the identical request again. | (a): #190 and #191 describe it so, and Kiblet asks for it after a 503 (K3). | **pending** | |
| D6 | No secure storage on the computer | (a) Keep the sign-in secret in memory only, and ask again after a restart. (b) Do not connect. | (a): safe, and Studio stays usable. A file in readable form is refused either way. | **pending** | |
| D7 | What disconnecting removes | (a) The sign-in is ended at Kiblet, and every stored sign-in secret is removed here, also the ended one (K4). If Kiblet does not answer, the secret is removed here all the same, and Studio says that the sign-in can work until its end. (b) As (a), but the ended secret is kept for the next sign-in. | (a): "disconnect" then leaves nothing behind. Its cost: a program that guesses passwords can delay the next connection. | **pending** | |
| D8 | Connection to a Kiblet on this computer | (a) HTTPS with a checked certificate, as for every other address. (b) Also plain HTTP, only to the literal address `127.0.0.1`, after a warning in the password window. (c) Plain HTTP to any loopback name without a warning. | (a). Triage 029 recommended (c); K5 and K6 speak against it: people who use Studio run agents on this computer, and an agent that gets the password can approve its own rules. Its cost: a certificate has to be made before the first connection, also to try Kiblet. | **pending** | |
| D9 | Which certificates are accepted | (a) Those that the operating system trusts, and one certificate that the person chose as a file for this Kiblet. Never "trust it anyway" for a certificate that the server just showed. (b) Only those that the operating system trusts. | (a): K8 needs it. A question at the first connection would let a program that took the port be trusted. | **pending** | |
| D10 | Web proxy set on the computer | (a) Never used for Kiblet. (b) Not for this computer; for another server only as a tunnel through which the certificate of Kiblet is still checked. | (a): simplest and closes K7. Its cost: a server that is reachable only through a web proxy cannot be used. | **pending** | |
| D11 | How much goes into the constitution | (a) The boundary: who, through what, on whose act, no secret in a webview. Storage, repeats, certificates, the proxy and O2 stay in this decision record, which #189 and #191 must follow. (b) Everything. | (a): as in 021, and O2 is limited to the first version. | **pending** | |
| D12 | Principles IV and V for the password window | (a) A recorded reading: principle V is about web UI, so it does not reach a window that has no webview; principle IV applies in full. (b) An exception to principle V with a sunset. | (a): the window can never use Ocelle elements, so a sunset would be empty. | **pending** | |
| D13 | Constitution version, if the text changes | (a) `1.2.0`. (b) Keep `1.1.0`. | (a): a new rule is added. | **pending** | |
| D14 | #130 (pin the full text of principle II) | (a) Land it first, on its own. (b) Take it into this mission. (c) Leave it for later. | (b): this mission rewrites that guard anyway, and the new rule is then protected from the start. Triage 029 recommended (a), which makes this work wait for another mission. | **pending** | |
| D15 | Wording of the constitution text, with the surrounding edits | Two or three drafts in a further round after D1 to D14, or the operator's own text. | None. | **pending** | |

## User Scenarios & Testing *(mandatory)*

### User Story 1 - A reviewer can tell what Studio may do with Kiblet (Priority: P1)

A reviewer of #189 or #191 takes any action of Studio with Kiblet and finds the sentence that allows or refuses it, for
the desktop app and for the dashboard.

**Why this priority**: no code for Kiblet may be written before this is settled.

**Independent Test**: go through the table "Actions and hosts" with only the constitution and this spec's decision
record. Each cell has an answer and names its sentence.

**Acceptance Scenarios**:

1. **Given** the settled text, **When** a reviewer looks up any action of the table for the desktop app, **Then** the
   text allows it with its conditions.
2. **Given** the settled text, **When** a reviewer looks up any action of the table for the dashboard, **Then** the text
   refuses it in the first version (O2).
3. **Given** the settled text, **When** a change reads Kiblet's database or files, or uses its commands or its interface
   for agents, **Then** the text refuses it.

---

### User Story 2 - Only the person can say yes (Priority: P1)

A person who works with coding agents relies on it that nothing counts unless they answered, one item at a time.

**Why this priority**: an approval by an agent or by accident defeats the purpose of Kiblet.

**Independent Test**: apply the text to the refused examples of the Edge Cases table.

**Acceptance Scenarios**:

1. **Given** the settled text, **When** code sends a yes on a timer, at start-up, by a default or because an agent
   asked, **Then** the text refuses it.
2. **Given** the settled text, **When** one press answers several rules, **Then** the text refuses it.
3. **Given** the settled text, **When** the item changed after it was shown, **Then** no yes is sent for it.

---

### User Story 3 - The password and the sign-in secret stay out of reach (Priority: P1)

The person types the password in a window that no web content can read, and it goes only to their own Kiblet.

**Why this priority**: whoever has the password can approve as the person.

**Independent Test**: for each place in FR-008 and each kind of address in FR-012 to FR-014, the text gives an answer.

**Acceptance Scenarios**:

1. **Given** the settled text, **When** a design puts a password field in the main webview or in a second webview,
   **Then** the text refuses it.
2. **Given** the settled text, **When** an event payload, a log line, a fixture or a diagnostic report holds the
   password or the sign-in secret, **Then** the text refuses it.
3. **Given** the settled text, **When** the address answers with a redirect or with a certificate that fails the check,
   **Then** neither the password nor the sign-in secret is sent there.

---

### User Story 4 - The rules for the other tools stay as they are (Priority: P2)

A reviewer of a change to the Spec Kitty or Spec Kit adapters, or of #107 for Muster, finds the same rules as before.

**Why this priority**: a governance change must not loosen a neighbouring rule by accident.

**Independent Test**: compare principles I to X before and after. Only the operator's new text in principle II differs.

**Acceptance Scenarios**:

1. **Given** the settled text, **When** the constitution is compared with the mission base, **Then** every existing
   sentence of principle II and every other principle is unchanged.
2. **Given** the settled text, **When** a reviewer asks whether it lets Studio write to Spec Kitty, Spec Kit or Muster,
   **Then** the answer is no.
3. **Given** the final commit, **When** a contributor reads the derived guidance of FR-016, **Then** nothing in it
   disagrees with the constitution.

### Actions and hosts

"Allowed" always means: by the Kiblet adapter, through the owner interface, to an address of FR-012. The last column
names the requirement now, and the sentence of the settled text once D15 is recorded.

| Action | Desktop app | Loopback dashboard, first version | Rests on |
|---|---|---|---|
| Sign in | allowed; password in the password window | refused | FR-002, FR-007, FR-015 |
| Give a fresh proof | allowed; password in the password window | refused | FR-002, FR-007, FR-015 |
| Read rules, questions and previews | allowed; needs no act for each item | refused | FR-002, FR-003, FR-015 |
| Approve a version | allowed; act of the person for this version | refused | FR-004, FR-005, FR-015 |
| Write a version and approve it | allowed; act of the person for this version | refused | FR-004, FR-005, FR-015 |
| Give a rule to public projects | allowed; act of the person for this version, after the preview was shown | refused | FR-004, FR-005, FR-015 |
| Reject a version | allowed; act of the person for this version | refused | FR-004, FR-005, FR-015 |
| Stop a rule | allowed; act of the person for this version | refused | FR-004, FR-005, FR-015 |
| Answer a question (accept, leave out) | allowed; act of the person for this question | refused | FR-004, FR-005, FR-015 |
| Disconnect | allowed; act of the person | refused | FR-002, FR-011, FR-015 |

### Edge Cases

| Case | Expected answer |
|---|---|
| **A yes without an act**: Studio approves waiting rules of high priority when it starts | refused (FR-004) |
| **A yes for several rules**: a button "approve all" sends one approval for each of five waiting rules | refused (FR-005) |
| **A request from the webview**: the page fetches the list of rules from Kiblet's address | refused (principle II today; FR-002) |
| **A secret in an event**: the event "connected" carries the sign-in secret to the shell | refused (FR-008) |
| An agent or a command line asks Studio to approve a version | refused (FR-004) |
| One approval ends another version that it replaces, and the screen showed that | allowed: one act for one item (FR-005) |
| The fresh proof is still valid and the person presses approve on a second rule | allowed as a new act for a new item; how it is confirmed is D4 |
| The person closes the password window | no write is sent, and nothing is remembered to be sent later (FR-006) |
| The answer to an approval is lost | D5; Studio never reports a yes that Kiblet did not confirm |
| The computer has no secure storage | D6; never a file in readable form (FR-010) |
| Kiblet does not answer while the person disconnects | D7 |
| Another program answers on Kiblet's port on this computer | D8; with (a), the certificate check fails and nothing secret is sent |
| The address is `localhost` and resolves to `::1` | D8; with (a), the certificate check decides, whatever the name means |
| The address is `http://` to another computer | refused (FR-013) |
| The address contains a user name, a password or a secret | refused (FR-013) |
| Kiblet's address answers with a redirect | not followed (FR-014) |
| A web proxy is set on the computer | D10 |
| The password window is a second Tauri window that shows a web page | refused: it holds a webview (FR-007) |
| An agent under the person's account replaces the Studio program or changes its settings | not prevented by any rule here (K9); the text claims no protection against it |

## Requirements *(mandatory)*

### Functional Requirements

Every requirement is about the governance text: "the text" is the constitution as amended or read (D1) together with
this spec's decision record.

**Who and through what**

- **FR-001**: The text MUST state the form chosen in D1. If the constitution changes, the change MUST be narrow: it adds
  what Kiblet needs and changes no existing sentence of principle II.
- **FR-002**: The text MUST name the component that may talk to Kiblet (D2) and refuse every other: webview, screens,
  shell and password window make no request to Kiblet.
- **FR-003**: The text MUST limit that component to Kiblet's published owner interface, and refuse its database, files,
  commands and interface for agents. It MUST name the interface, not single addresses, because most are still planned
  (K10).

**Writing**

- **FR-004**: The text MUST allow a write only after an explicit act of the person for that item, as defined by D4. A
  timer, a start-up, a default, a stored answer, an agent, a command line or the content of a rule is never such an act.
- **FR-005**: The text MUST limit one act to one item (D3). If a write also ends other versions, it counts as one act
  only if the person was shown that before.
- **FR-006**: The text MUST say that a cancelled or changed item leads to no write: closing the screen or the password
  window sends nothing, and an item that is not the version shown is not approved. A repeat after a lost answer follows
  D5.

**Password and sign-in secret**

- **FR-007**: The text MUST say that the password is typed only in the password window (O1), and that a window with a
  webview does not count. The field is drawn by the operating system or a native toolkit. The window hands the password
  to the Kiblet adapter inside the same process, and neither keeps it after the request that needs it.
- **FR-008**: The text MUST refuse the password and the sign-in secret in a webview, an event or command payload, a log,
  a fixture, a diagnostic report, an address, a process argument or an environment variable.
- **FR-009**: The text MUST say what the password window shows: the address of the Kiblet, and for a fresh proof the
  action and the item, as the Kiblet adapter read them from Kiblet and not as the webview sent them.
- **FR-010**: The text MUST say that the sign-in secret is kept in the secure storage of the operating system, bound to
  the Kiblet that gave it and sent to no other, what happens without such storage (D6), and that the password is never
  stored.
- **FR-011**: The text MUST say how the sign-in secret is removed (D7).

**Addresses**

- **FR-012**: The text MUST name the allowed addresses: a Kiblet on this computer (D8), and a server of the person's own
  at an address that the person entered. No address comes from a rule, a project or a default service.
- **FR-013**: The text MUST require HTTPS with a checked certificate for every connection that leaves this computer
  (certificates: D9; web proxy: D10), and refuse an address that contains a secret.
- **FR-014**: The text MUST say that no redirect is followed with the password or the sign-in secret, and that a failed
  certificate check ends the connection without a way to continue.

**Hosts, neighbours and process**

- **FR-015**: The text MUST record O2: the dashboard has no Rules section in the first version and uses no action of the
  table. A later change of O2 needs its own governance decision.
- **FR-016**: The rules for Spec Kitty, Spec Kit and Muster and principles I and III to X MUST be unchanged. The version
  line (D13), "What this replaces", the guard test `tooling/speckit/test/constitution-ii.test.mjs` (with D14), the
  `rust-host` lens in `tooling/speckit/governance/classes.json`, `.claude/agents/rust-randy.md` and
  `tooling/speckit/architecture-review.md` MUST agree with the text at the final commit.
- **FR-017**: The wording MUST be the operator's, recorded verbatim here (D15) before it is committed. The orchestrator,
  not an implementer, commits the edit to the constitution.
- **FR-018**: The text MUST record how principles IV and V read for the password window (D12). Keyboard use, a visible
  focus and an accessible name are required in every case.
- **FR-019**: The text MUST name what it does not protect against (K9), so that no screen or document promises more.
- **FR-020**: The change MUST NOT contain product code, dependencies, types, fixtures or mockups. `npm run hygiene` MUST
  pass on every commit.

### Key Entities

- **Kiblet rule of principle II**: the new or read text about Kiblet.
- **Decision record**: the table "Decision points" with O1 and O2. #189 and #191 must follow it.
- **Guard test**: the test that pins principle II and the derived lens text.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: For all 10 actions and both hosts (20 cells), a reviewer points to the one sentence that allows or refuses
  the action.
- **SC-002**: The text answers all 19 edge cases, among them the four refusals of #188, without a guess.
- **SC-003**: All 15 decision points carry the operator's answer with its date, and the committed text matches D15
  character for character.
- **SC-004**: The comparison with the mission base shows no changed sentence of principle II and no change in another
  principle.
- **SC-005**: The derived guidance of FR-016 has no statement that disagrees with the text; the guard test, the sync
  check and the hygiene gate pass at the final commit.

## Assumptions

- One Studio is connected to at most one Kiblet at a time.
- Managing projects and keys, marking reports as dealt with, and rejecting many versions are not used by the first
  version (#187, "Later"; K2). The text does not need to allow them by name.
- Whether each platform can draw the password window natively, and with which dependency, is proved in #191 on Linux,
  macOS and Windows. If one cannot, that comes back to the operator; it does not weaken FR-007.
- RUL-01 shows `http://localhost:8181` as an example. If D8 (a) is chosen, #190 and #191 use another example.
- #107 may amend principle II too. Whichever lands second updates its text, version and guard.
- Kiblet's interface can still change (K10). #189 rechecks K1 to K10 at its start.

## Out of scope

Product code; #189, #190 and #191; changes to Kiblet; the rules for Spec Kitty, Spec Kit and Muster; GitHub issue text.
