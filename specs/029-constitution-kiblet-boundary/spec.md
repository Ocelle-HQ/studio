# Feature Specification: How Studio may write to Kiblet and where the password is typed

**Feature Branch**: `claude/kiblet-rules-boundary`

**Created**: 2026-12-30

**Status**: Approved (2026-12-30, `approvals.md`)

**Extended**: 2026-12-31, by "Addition 1" at the end. It belongs to this record and adds terms, actions and limits.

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

**Changed by the operator** (2026-12-30, scope amendment in `approvals.md`): #130, the guard that pins the full text
of principle II, joins this mission. Triage 029 lists it as out of scope and stays as it was decided.

**The wording is the operator's.** It is recorded under "Settled text". This spec is the decision record that the
settled text names, and it is binding for #189 and #191.

**Different from #188**: #188 proposed the secure storage of the operating system for the sign-in secret. The operator
decided for memory only (D6). #191 still names secure storage and MUST follow this record instead.

Terms:

- **Studio app**: the desktop app, the dashboard and their shared core. Not the tools and agents used to build Studio.
- **Kiblet**: the server, reached at one address that the person enters.
- **Owner interface**: what Kiblet publishes in `openapi/owner.yaml` for apps of its owner. Not its database, its files,
  its commands, or the interface for agents.
- **Kiblet adapter**: the one part of `studio-core` that sends requests to the owner interface.
- **Item**: one version of one rule, or one question.
- **Yes**: an approval, a written version that is approved in the same step, an approval for public projects, or a
  question answered with "treat as accepted".
- **Write**: every request that changes something about an item: a yes, a rejection, a stop (Kiblet: withdrawal), or a
  question answered with "leave out".
- **Sign-in secret**: the value that Kiblet returns for a sign-in. It works for up to 12 hours.
- **Ended sign-in**: a sign-in secret after its end. Kiblet accepts it only as `earlier` at the next sign-in (K4).
- **Fresh proof**: the password sent again. It lasts 10 minutes and belongs to one sign-in.
- **Password window**: the window of O1.
- **Certificate rule**: what decides if the certificate of a Kiblet is accepted: the certificate that the person chose
  as a file for it, or, without a file, what the operating system trusts (D9).
- **Checked certificate**: at every connection the server proves that it holds a certificate which the certificate rule
  accepts. The certificate is in its validity period, and it is made for exactly the name or number in the entered
  address. If one of these is missing, the check fails. This holds with and without a chosen file. A wildcard
  name, such as `*.example.com`, never counts as the entered name. So a certificate that has only a wildcard name for
  the address is refused, and one that also names the address exactly passes this point (D25).
- **Web proxy**: a proxy that is set on the person's computer for outgoing traffic. A proxy that the owner of a server
  puts in front of Kiblet is something else: it is part of that server.
- **RUL-01 and RUL-05**: screens of the [design for
  Rules](https://github.com/Ocelle-HQ/studio/blob/8cd4a6dc41a1cb7b64888a87f4cff8538e2e5ab1/docs/design/rules/README.md).
  They show the moment and the words. They draw the password field inside the page; O1 and T3 replace that.

### Facts about Kiblet that the decisions rest on

Read on 2026-12-30 from the public repository: the
[owner interface](https://github.com/Ocelle-HQ/kiblet/blob/e4949f5d9fc6153c9847801448657c1e60c3171f/openapi/owner.yaml)
at `e4949f5d`, and
[who may use Kiblet](https://github.com/Ocelle-HQ/kiblet/blob/102fb373df338be72ec15b7bfe72134e94fcb968/docs/access.md)
at `102fb373` (branch `feat/kiblet-approval`, not merged then).

| # | Fact | Source |
|---|---|---|
| K1 | Each yes needs a sign-in and a fresh proof. A rejection, a stop and "leave out" need only a sign-in. A rejection cannot be undone. | owner interface, `x-fresh-proof`, `rejectVersion` |
| K2 | No address approves several versions. `POST /owner/rejections` rejects up to 100. | owner interface |
| K3 | After a lost reply Kiblet says: send the same request again; if it is already stored, the answer is the success. After a 503 a change may be stored: for a version or a report Kiblet says to look first, for a question to send the same answer again. An answered question cannot be read any more (404 `unknown-question`). | owner interface, "Sent again", "Answers that are not a success" |
| K4 | Kiblet asks an app to keep its last sign-in after its end and to send it as `earlier` at the next sign-in, so that a program that guesses passwords cannot keep the app out. Without it, such a program can keep the app out for as long as it guesses. Until its end the sign-in is a working secret. Kiblet knows it for 90 days from its begin. | owner interface, "Keep the last sign-in"; access docs, "Sign in once with each app" |
| K5 | While Kiblet is stopped, another program on the computer can take its port and receive the password. Kiblet's docs advise a certificate that the app checks, also on `127.0.0.1`. | access docs, "Your own computer, with agents on it" |
| K6 | Kiblet listens on `127.0.0.1` only and speaks plain HTTP unless it is given a certificate. `localhost` can also mean `::1`, where another program can listen. | access docs, "Sign in", "Reach Kiblet from another computer" |
| K7 | A web proxy can receive the password when the connection is plain HTTP. With HTTPS and a checked certificate a normal web proxy cannot read it. One that reads the traffic with an authority that this computer trusts still can, unless only a chosen certificate counts. | first sentence: access docs, "Sign in"; the rest: how HTTPS works |
| K8 | The certificate in Kiblet's instructions is self-signed and valid for 365 days, and the person is told to make the app trust that file. The instructions were tried on Linux only, not on macOS and Windows. The certificate is marked as a certificate authority (`CA:TRUE`). | access docs, "Your own computer, with agents on it"; the mark: own probe with the command given there (OpenSSL 3.0.13) |
| K9 | An agent under the same computer account as Kiblet can become the owner. An agent under the person's account can change the programs that the person starts. No app can prevent either. | access docs, "Which case is yours?" |
| K10 | 18 operations are marked `x-planned: true`, among them every operation on rules and questions. | owner interface |
| K11 | A yes ends the version of the same rule in force and those that the version replaces. It also makes waiting versions outdated, also one that an agent proposed while the owner wrote, so nobody can have been shown all of them. | owner interface, `lookAtVersion`, `writeAndApproveVersion` |
| K12 | A yes names one version, and a version never changes. An answer to a question names the state that was shown (`seen`). Kiblet refuses it when the record has changed since. | owner interface, "Rules and versions", `treatRecordAsAccepted` |
| K13 | With `shownPublic: true` one request approves a version and also approves it for public projects. That works only if every version of the rule is for one project and this project is public. The app says with it that the owner was shown this; Kiblet cannot check it. | owner interface, "shownPublic" |
| K14 | A sign-in can do more than Studio needs: make, change and open up projects and withdraw keys; with a fresh proof also make keys. | owner interface; access docs, "A sign-in" |
| K15 | If agents run on the computer of a proxy in front of Kiblet, a program there can take Kiblet's port while Kiblet is stopped. The proxy then sends it the password, also with HTTPS. | access docs, "When agents run on the computer of the proxy" |
| K16 | After several wrong passwords Kiblet asks for a wait of at most 15 minutes. When the password changes, every sign-in ends. | owner interface, "Waiting", "When the password changes" |
| K17 | Kiblet asks an app to show before a yes which fields have characters that a screen normally does not show. A question can have an `earlierText`: after a yes agents get it and not `text`, so it must be on the screen before the yes. If a question lists decisions, the yes is about those only. | owner interface, `hiddenCharacters`, `treatRecordAsAccepted`, `earlierText` |

## Decision points (operator round)

The operator answered every point on 2026-12-30. The operator's id is in `approvals.md`, written at the gate that
accepts the answers. D16 to D20 came from spec check 1, D21 to D23 from its fixes. D24 to D26 came from round 1 of the
plan review; the answers are in `reviews/plan/round-1/refute.md`, "Operator fork decisions". "Accepted cost" is a cost
that the operator was told and accepted.

| # | Decision point | Options | Recommendation | Decision | Date |
|---|---|---|---|---|---|
| D1 | Form | (a) Amend principle II. (b) Leave the text alone and record a reading in this decision record. | (a): the text is silent on writing to another product, so a reading would have to invent the rule. | (a) amend principle II | 2026-12-30 |
| D2 | Who talks to Kiblet | (a) One Kiblet adapter in `studio-core`. (b) Any adapter under `crates/*` or `apps/*`. (c) One Kiblet adapter in the desktop host only. | (a): one place to review, and the password window makes no request itself. Its cost: the dashboard uses `studio-core` too, so a written rule must keep it from using the adapter. With (c) the dashboard does not contain the code, but the adapter moves if O2 changes. | (a) one Kiblet adapter in `studio-core`; a written rule keeps the dashboard from using it (FR-015) | 2026-12-30 |
| D3 | What "one item" covers | (a) Every write is for one item, so Studio never sends one request for many rejections (K2). (b) Only a yes is for one item. | (a): one simple rule, and a rejection cannot be undone. | (a) every write is for one item | 2026-12-30 |
| D4 | What counts as the act of the person for a yes | (a) The press on Approve on the open rule. If Kiblet needs the password, the password window opens, and the last press is in that window (RUL-05). (b) Each yes is confirmed in a window of the desktop host, also when no password is needed; when the password window opens, it is that window. (c) The password for each yes. | (a): it is the approved flow of RUL-05. | (a). Accepted cost: harmful code in the webview could send an approval during the 10 minutes of a fresh proof. | 2026-12-30 |
| D5 | Repeating a write after a lost answer | (a) Never by itself: Studio looks first and the person decides. (b) Studio may send the identical request again. | (a): #190 and #191 describe it so. It is stricter than Kiblet, which allows the repeat (K3). | (a) no automatic repeat. Studio reads the rule again, shows its state, and the person decides. An answered question cannot be read again (K3), so Studio says that the result is unknown, and the person may press the same answer again. | 2026-12-30 |
| D6 | Where the sign-in secret is kept | (a) In the secure storage of the operating system; without one, in memory only. (b) As (a), but without secure storage Studio does not connect. (c) Only in memory, on every computer. | (c): nothing is left on the computer after Studio ends. | (c) only in memory, on every computer. Never in the secure storage of the system and never in a file. The person signs in again after each start of Studio. Accepted cost: after a restart the ended sign-in is gone too, so a program that keeps guessing passwords could block the sign-in (K4). | 2026-12-30 |
| D7 | What disconnecting removes | (a) The sign-in is ended at Kiblet, and Studio forgets every sign-in, also the ended one (K4). If Kiblet does not answer, Studio forgets it anyway and says that it may work at Kiblet until its end. (b) As (a), but the ended sign-in is kept for the next connection; one whose end Kiblet did not confirm is forgotten. | (a): "disconnect" then leaves nothing behind. | (a). Accepted cost: a program that keeps guessing passwords could block the next sign-in (K4). | 2026-12-30 |
| D8 | Connection to a Kiblet on this computer | (a) Only HTTPS with a checked certificate, as for every other address. (b) Also plain HTTP, only to the literal address `127.0.0.1`, after a warning each time the password window opens. (c) Also plain HTTP to a loopback address, as triage 029 recommended. | (a): K5 and K6 speak against (b) and (c). People who use Studio run agents on this computer, and an agent that gets the password can approve its own rules. | (a) only HTTPS with a checked certificate, also on this computer. Accepted cost: the certificate comes first, also to try Kiblet; it is renewed after 365 days with Kiblet's steps; those steps were tried only on Linux (K8). | 2026-12-30 |
| D9 | Which certificates are accepted | (a) Those that the operating system trusts, and one certificate that the person chose as a file for this Kiblet. (b) Only those that the operating system trusts. (c) If the person chose a certificate file for this Kiblet, only that certificate; without a file, what the operating system trusts. Never "trust it anyway" in any option. | (c): K8 needs a file. With (a), a certificate from any authority that this computer trusts would still pass. | (c), read as D23 says. After a renewal the person chooses the new file. Never "trust it anyway". | 2026-12-30 |
| D10 | Web proxy set on the computer | (a) Never used for Kiblet. (b) Not for this computer; for another server only as a tunnel through which the certificate of Kiblet is still checked. This does not help against a web proxy that reads the traffic with an authority that this computer trusts, unless a certificate file is chosen. | (a): simplest. With D8 (a) it adds little protection (K7). Its cost: a server that is reachable only through a web proxy cannot be used. | (a) never through a web proxy; Studio always connects directly | 2026-12-30 |
| D11 | How much goes into the constitution | (a) The main limits only, with a pointer to this decision record: who, through what, over which kind of connection, on whose act, where the password is typed. The rest stays here: the closed list, the allowed addresses, certificates, redirects, what the password window shows, memory, disconnecting, repeats, the web proxy and O2. (b) Everything. | (a): as in 021, and O2 is limited to the first version. | (a) the main limits only, with a pointer to this decision record, which is binding | 2026-12-30 |
| D12 | Principles IV and V for the password window | (a) Principle V is about web screens and does not reach a window without a webview. Of principle IV, keyboard use, visible focus and accessible names apply; stories and visual baselines need web content, so something else replaces them. (b) An exception to principle V with a sunset. | (a): the window can never use Ocelle elements, so a sunset would be empty. | (a). Keyboard use, visible focus and readable (accessible) names stay required. Pictures and a manual check on Linux, macOS and Windows replace the Storybook stories and the visual baselines. | 2026-12-30 |
| D13 | Constitution version | (a) `1.2.0`. (b) Keep `1.1.0`. | (a): a new rule is added. | (a) `1.2.0` | 2026-12-30 |
| D14 | #130 (pin the full text of principle II) | (a) Land it first, on its own; this work then waits for another mission. (b) Take it into this mission; triage 029 lists it as out of scope, so the scope change needs the operator's approval. (c) Leave it for later; an added sentence that weakens principle II would still pass the guard. | (b): this mission changes that guard anyway, and the new rule is then protected from the start. | (b) in this mission; the scope change is approved (`approvals.md`, gate `scope-amendment`) | 2026-12-30 |
| D15 | Wording of the constitution text, with the surrounding edits | Drafts offered by the orchestrator, or the operator's own text. | Draft A, the short one: it holds the main limits (D11). | draft A, verbatim under "Settled text", with the surrounding edits there | 2026-12-30 |
| D16 | What counts as the act for a rejection, a stop and "leave out" | (a) Press and confirm in Studio's screen. (b) Press, and confirm in a window of the desktop host. | (a): these writes make no rule count. | (a). Accepted cost: harmful code in the webview could do this while signed in (up to 12 hours), and a rejection cannot be undone. It cannot approve through these actions; D4 names the 10 minutes in which it could. | 2026-12-30 |
| D17 | Other operations of the owner interface (K14) | (a) Closed list: only the listed actions. (b) Everything, after an act of the person. | (a): Studio needs no more now. | (a) closed list: sign in, give the password again, read, approve, write and approve, release for public projects, reject, stop, answer a question, disconnect. Anything else needs a new decision of the operator. | 2026-12-30 |
| D18 | Approve and release for a public project in one press | (a) Allowed if the screen showed that the project is public. (b) Always a second yes. | (a): Kiblet has this case (K13). | (a) one press may do both, only for a rule of exactly one public project, and only if the screen said before the press that the project is public. All other rules need a separate yes for public projects. | 2026-12-30 |
| D19 | Plain HTTP to another computer in a private network | (a) Refused. (b) Allowed. | (a): the password would travel in readable form. | (a) refused in a private network too | 2026-12-30 |
| D20 | One typing for a new sign-in and the fresh proof | (a) Allowed if the password window shows what is approved. (b) The person types the password twice. | (a): the person acts once for one item. | (a) only if the password window shows the rule and the action. The password is used for both steps directly after each other and then forgotten. | 2026-12-30 |
| D21 | Reach of the Kiblet rule | (a) Only the Studio app. (b) Everything in this repository, also the tools and agents used to build Studio. | (a): the rule is about what the app does for the person. | (a) only the Studio app: the desktop app, the dashboard and their shared core. The tools and agents used to build Studio are not bound; a coding agent that builds Studio may get its rules from a Kiblet with its own agent key. The settled text stays verbatim; this is how it is read. | 2026-12-30 |
| D22 | Where the certificate file is chosen | (a) In the file window of the operating system, outside the page. (b) In the page. | (a): with (b), harmful code in the page could suggest a false address together with a false file. | (a). The password window then shows the address and which certificate rule is used: the chosen certificate, or what the computer trusts. | 2026-12-30 |
| D23 | File of the person's own certificate authority | (a) Not accepted: exactly the chosen certificate counts. (b) Accepted: certificates that a chosen authority issued count too. | (a): one certificate for one Kiblet. | (a) exactly the chosen certificate counts, not certificates issued by a chosen authority. Accepted cost: the person chooses the new file after each renewal. | 2026-12-30 |
| D24 | What is shown before every yes | (a) Before every yes, with or without the password window, Studio's screen shows the whole item: every field, literally, not shortened, hidden characters marked. The password window shows the same. (b) As (a), but only the text and where it applies in full; for the other fields it is enough to say that they hold hidden characters. (c) Only the password window has such a rule. | (a): Kiblet asks for it before every yes (K17), and for 10 minutes after a fresh proof the password window does not open. | (a) every field in full with hidden characters marked, before every yes, also during the 10 minutes. The password window shows the same. For a question the earlier text that agents would get is shown too. | 2026-12-30 |
| D25 | Wildcard certificate, such as one for `*.example.com` | (a) Refused, with and without a chosen file. (b) Accepted if it covers the entered name, as in the normal name check of HTTPS; another server that holds the same certificate then passes too. | (a): it is nearest to "made for exactly the entered address" and can be loosened later. | (a) refused. Accepted cost: a Kiblet that has only such a certificate cannot be used. | 2026-12-30 |
| D26 | Which parts of an address are refused | (a) A user name, a password, a query and a fragment. A path is allowed. (b) As (a), and a path too; a Kiblet under a path of a server then cannot be used. | (a): Studio cannot tell whether a part is a secret, and the path is part of the address (FR-010). | (a) a user name, a password, a query or a fragment is refused; a path is allowed. Accepted cost: someone could put a secret into a path. | 2026-12-30 |

### Settled text (D15)

Draft A, chosen by the operator, verbatim. It goes into principle II directly after the sentence that ends "and
credentials never reach a webview." and before "A change that moves a responsibility". The last sentence of principle II
("The read rules above ...", from mission 021) stays last. No existing sentence changes. The text binds only the Studio
app (D21).

> Only the Kiblet adapter in `studio-core` talks to Kiblet, only through Kiblet's published owner interface and only over HTTPS with a checked certificate. It changes a rule or a question there only after an explicit act of the person for exactly that one item, never by itself and never for an agent. The Kiblet password is typed only in a window of the desktop host that holds no webview. The decision record in `specs/029-constitution-kiblet-boundary/spec.md` lists the allowed actions and hosts and is binding.

Surrounding edits, approved by the operator:

- "What this replaces": "(II, VII; II now also allows the Spec Kit reader)" becomes "(II, VII; II now also allows the
  Spec Kit reader and sets the limits for Kiblet)".
- Version line: version 1.2.0; Last Amended is the date on which the edit of the constitution is committed.

The tables below name the four sentences like this:

| Name | Sentence of the settled text |
|---|---|
| T1 | "Only the Kiblet adapter in `studio-core` talks to Kiblet, only through Kiblet's published owner interface and only over HTTPS with a checked certificate." |
| T2 | "It changes a rule or a question there only after an explicit act of the person for exactly that one item, never by itself and never for an agent." |
| T3 | "The Kiblet password is typed only in a window of the desktop host that holds no webview." |
| T4 | "The decision record in `specs/029-constitution-kiblet-boundary/spec.md` lists the allowed actions and hosts and is binding." |

"Hosts" in T4 means the hosts of Studio: the desktop app and the dashboard. The servers that Studio may connect to are
called addresses here (FR-012).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - A reviewer can tell what Studio may do with Kiblet (Priority: P1)

A reviewer of #189 or #191 takes any action of Studio with Kiblet and finds the sentences that allow or refuse it, for
the desktop app and for the dashboard.

**Why this priority**: no code for Kiblet may be written before this is settled.

**Independent Test**: go through the table "Actions and hosts" with only the constitution and this decision record. Each
cell has an answer, and the last column names its sentence or sentences.

**Acceptance Scenarios**:

1. **Given** the settled text, **When** a reviewer looks up any action of the table for the desktop app, **Then** the
   text allows it with its conditions.
2. **Given** the settled text, **When** a reviewer looks up any action of the table for the dashboard, **Then** the text
   refuses it in the first version (O2).
3. **Given** the settled text, **When** a change reads Kiblet's database or files, or uses its commands or its interface
   for agents, **Then** the text refuses it (T1).
4. **Given** the settled text, **When** a change uses an operation of the owner interface that is not in the table,
   **Then** the text refuses it until the operator decides otherwise (D17).

---

### User Story 2 - Only the person can say yes (Priority: P1)

A person who works with coding agents relies on it that nothing counts unless they answered, one item at a time.

**Why this priority**: an approval by an agent or by accident defeats the purpose of Kiblet.

**Independent Test**: apply the text to the refused examples of the Edge Cases table.

**Acceptance Scenarios**:

1. **Given** the settled text, **When** code sends a yes on a timer, at start-up, by a default or because an agent
   asked, **Then** the text refuses it.
2. **Given** the settled text, **When** one press answers several rules, **Then** the text refuses it.
3. **Given** the settled text, **When** a yes is sent, **Then** it names exactly the version, or the state of the
   question, that was shown. If that has changed, Studio sends no yes for the new state by itself.
4. **Given** the settled text, **When** a rejection, a stop or "leave out" is sent without a press and a confirmation in
   Studio's screen, **Then** the text refuses it (D16).
5. **Given** the settled text, **When** a yes is possible while the screen shortens a field of the item or does not mark
   its hidden characters, also during the 10 minutes of a fresh proof, **Then** the text refuses it (D24).

---

### User Story 3 - The password and the sign-in secret stay out of reach (Priority: P1)

The person types the password in a window that no web content can read, and it goes only to their own Kiblet.

**Why this priority**: whoever has the password can approve as the person.

**Independent Test**: for each place in FR-008 and FR-010 and each kind of address in FR-012 to FR-014, the text gives
an answer.

**Acceptance Scenarios**:

1. **Given** the settled text, **When** a design puts a password field in the main webview or in a second webview,
   **Then** the text refuses it.
2. **Given** the settled text, **When** an event payload, a log line, a fixture or a diagnostic report holds the
   password or the sign-in secret, **Then** the text refuses it.
3. **Given** the settled text, **When** the address answers with a redirect or with a certificate that fails the check,
   or the stored choice of a certificate cannot be read, **Then** neither the password nor the sign-in secret is sent
   there.
4. **Given** the settled text, **When** a design keeps the sign-in secret in a file or in the secure storage of the
   operating system, **Then** the text refuses it (D6).
5. **Given** the settled text, **When** a password window cannot be used with the keyboard alone, or has no visible
   focus or no accessible names, **Then** the text refuses it (FR-018).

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

---

### User Story 5 - Nobody can change principle II unseen (Priority: P2)

A maintainer relies on it that any change of principle II makes the guard test fail (#130).

**Why this priority**: today an added sentence that weakens principle II passes the guard.

**Independent Test**: on a copy, add, remove and change one sentence of principle II. The guard fails each time.

**Acceptance Scenarios**:

1. **Given** the final commit, **When** a sentence is added to principle II, such as "Any adapter may also parse
   `kitty-specs/`.", **Then** the guard test fails.
2. **Given** the final commit, **When** any sentence of principle II is removed or changed, **Then** the guard test
   fails.
3. **Given** the final commit, **When** only the line breaks of principle II change, **Then** the guard test passes.

### Actions and hosts

This is the closed list of D17. "Allowed" always means: by the Kiblet adapter, through the owner interface, over HTTPS
with a checked certificate, to an address of FR-012 (T1). The last column names the sentences that decide: first for the
desktop app, then for the dashboard.

| Action | Desktop app | Loopback dashboard, first version | Decided by |
|---|---|---|---|
| Sign in | allowed; the person types the password in the password window | refused | desktop: T1, T3, T4 with D17; dashboard: T4 with O2 |
| Give the password again (fresh proof) | allowed, only when a yes needs it (FR-006); the person types the password in the password window | refused | desktop: T1, T3, T4 with D17 and D20; dashboard: T4 with O2 |
| Read rules, their versions, questions, previews and projects | allowed; needs no act for each item | refused | desktop: T1, T4 with D17; dashboard: T4 with O2 |
| Approve a version | allowed; press on Approve for this version, after the whole item was shown; may also release it for its one public project, if the screen said so before | refused | desktop: T1, T2, T4 with D4, D17, D18 and D24; dashboard: T4 with O2 |
| Write a version and approve it | allowed; the same press and the same conditions as for "Approve a version" | refused | desktop: T1, T2, T4 with D4, D17, D18 and D24; dashboard: T4 with O2 |
| Release a version for public projects | allowed; a yes of its own for this version, after the whole item and the preview were shown | refused | desktop: T1, T2, T4 with D4, D17, D18 and D24; dashboard: T4 with O2 |
| Reject a version | allowed; press and confirm in Studio's screen for this version | refused | desktop: T1, T2, T4 with D3, D16 and D17; dashboard: T4 with O2 |
| Stop a rule | allowed; press and confirm in Studio's screen for this version | refused | desktop: T1, T2, T4 with D3, D16 and D17; dashboard: T4 with O2 |
| Answer a question | allowed; "treat as accepted" as a yes (D4) after the whole item was shown, "leave out" with press and confirm (D16) | refused | desktop: T1, T2, T4 with D4, D16, D17 and D24; dashboard: T4 with O2 |
| Disconnect | allowed; act of the person | refused | desktop: T1, T4 with D7 and D17; dashboard: T4 with O2 |

### Edge Cases

| Case | Expected answer |
|---|---|
| **A yes without an act**: Studio approves waiting rules of high priority when it starts | refused (T2; FR-004) |
| **A yes for several rules**: a button "approve all" sends one approval for each of five waiting rules | refused (T2; FR-005) |
| **A request from the webview**: the page fetches the list of rules from Kiblet's address | refused (principle II today; T1; FR-002) |
| **A secret in an event**: the event "connected" carries the sign-in secret to the shell | refused (principle II today; FR-008) |
| An agent or a command line asks Studio to approve a version | refused (T2; FR-004) |
| One approval ends other versions in force, and the screen showed them | allowed: one act for one item (FR-005) |
| A waiting version becomes outdated by a yes, also one that an agent proposed while the person wrote | allowed; it does not have to be shown first (FR-005) |
| The person approves a rule of one project, and the screen said that this project is public | one press may approve and release it (D18) |
| The rule is for all projects, or the screen did not say that the project is public | the press only approves; the release needs a separate yes (D18) |
| The fresh proof is still valid and the person presses Approve on a second rule | allowed: a new act for a new item, without the password window (D4). The screen shows this rule in full too, with hidden characters marked (D24) |
| Kiblet asks for a fresh proof after the press on Approve | the password window opens for this item; the same act covers sending the yes after the password (FR-006) |
| The sign-in has ended and the person presses Approve | one typing serves for both steps, if the password window shows the item and the action (D20) |
| The person closes the password window | no write is sent, and nothing is remembered to be sent later (FR-006) |
| The version or the question changed after it was shown | the write names what was shown, and Studio sends none for the new state by itself (FR-006) |
| The answer to an approval is lost | Studio sends nothing again by itself, reads the rule and shows its state; the person decides (D5). Until the rule can be read, the result is unknown. Studio never reports a yes that Kiblet did not confirm |
| A server in front of Kiblet answers an approval with 502 or 504, or the answer is cut off | as a lost answer: the approval may be stored (FR-006) |
| The answer to a question is lost | the question may not be readable any more, so Studio says that the result is unknown; the person may press the same answer again (D5) |
| The password is wrong | no write is sent. Studio never sends the wrong password again by itself; the person types it again or cancels |
| Kiblet asks for a wait | Studio says how long; the act ends; nothing is sent by itself after the wait (FR-006) |
| The password was changed elsewhere, and all sign-ins ended | as every ended sign-in: no write is sent until the person has signed in again in the password window |
| Studio ends without a disconnect and is started again | Studio has forgotten the sign-in, and the person signs in again (D6). A chosen certificate still counts for its address (FR-013). The old sign-in may work at Kiblet until its end (FR-010) |
| The computer has no secure storage | no difference: Studio does not use it (D6) |
| Kiblet does not answer while the person disconnects, or a server error comes back | Studio forgets every sign-in anyway and says that it may work at Kiblet until its end (D7) |
| The person enters another address while connected | no secret goes to the new address; the old connection is disconnected (FR-010, D7) |
| Another program answers on Kiblet's port on this computer | the certificate check fails, and nothing secret is sent (D8) |
| The address is `localhost`, also when it resolves to `::1` | refused with a certificate that is made only for `127.0.0.1`, as in Kiblet's own steps; the person enters `127.0.0.1`. With a certificate made for `localhost`, only a server that holds it passes (D8; Terms) |
| The address is `http://`, to this computer or to another one, also in a private network | refused (D8, D19; FR-013) |
| The address contains a user name, a password, a query or a fragment | refused (D26; FR-013) |
| The address contains a path | allowed; the path is part of the address. Studio cannot tell whether it holds a secret (D26) |
| Kiblet's address answers with a redirect | not followed (FR-014) |
| The chosen certificate has ended | the check fails and nothing secret is sent; the person chooses the new file (D9). A file that was only replaced on disk does not count (FR-013) |
| The stored choice of a certificate cannot be read | the check fails and nothing secret is sent; Studio does not fall back to what the computer trusts (FR-013) |
| The server shows a certificate for `*.example.com`, and the address is `https://kiblet.example.com` | refused, with and without a chosen file. If the certificate also names `kiblet.example.com` exactly, that name counts and the wildcard name does not matter (D25) |
| A certificate file is chosen, and the server shows another certificate that the operating system trusts | refused: only the chosen certificate counts (D9) |
| The chosen file is that of a certificate authority, and the server shows a certificate which that authority issued | refused: exactly the chosen certificate counts (D23) |
| The chosen file is the certificate from Kiblet's own steps, which is marked as an authority, and the server shows exactly this certificate | allowed, if all points of "Checked certificate" hold (K8; FR-013) |
| The page names, suggests or removes a certificate file | refused: this happens only outside the page (D22; FR-013) |
| A web proxy is set on the computer | not used; Studio connects directly or not at all (D10) |
| The password window is a second Tauri window that shows a web page | refused: it holds a webview (T3; FR-007) |
| Studio makes a key for an agent, or makes a project public | refused: not in the closed list (D17) |
| A coding agent that builds Studio gets its rules from a Kiblet with its own agent key | not bound by the Kiblet rule: it is not the Studio app (D21) |
| Harmful code gets into the webview | not fully prevented: it could reject, stop and leave out while signed in, and approve during the 10 minutes of a fresh proof (D4, D16; FR-019). It could also draw an imitation of the password window: whoever types the password there loses it. Studio's page itself never asks for the password (O1) |
| Harmful code in the webview sets a false address, whose server has a certificate that the computer trusts | not fully prevented: the check passes. The password window shows the false address and the rule "what the computer trusts"; the person has to notice it and cancel (FR-009, FR-019) |
| An agent under the person's account reads the sign-in secret from Studio's memory | Studio stores nothing that it could read later (D6), but the text claims no protection of the memory, or of a file into which the operating system writes it (FR-019) |
| An agent under the person's account replaces the Studio program or changes its settings | not prevented by any rule here (K9); the text claims no protection against it |

## Requirements *(mandatory)*

### Functional Requirements

Every requirement is about the governance text: "the text" is the amended constitution together with this decision
record.

**Who and through what**

- **FR-001**: The constitution MUST be amended (D1). The change MUST be narrow: it adds the settled text to principle II
  and changes no existing sentence of principle II.
- **FR-002**: Only the Kiblet adapter in `studio-core` may talk to Kiblet (D2). The text MUST refuse every other:
  webview, screens, shell and password window make no request to Kiblet.
- **FR-003**: The text MUST limit the adapter to Kiblet's published owner interface, and refuse its database, files,
  commands and interface for agents. Of the owner interface only the actions of the table "Actions and hosts" are
  allowed; every other operation needs a new decision of the operator (D17). The text names actions and not single
  addresses, because most are still planned (K10).

**Writing**

- **FR-004**: The text MUST allow a write only after an explicit act of the person for that item. For a yes, the act is
  the press on the open item; if Kiblet needs the password, the last press is in the password window (D4). For a
  rejection, a stop and "leave out", it is a press and a confirmation in Studio's screen (D16). A timer, a start-up, a
  default, an answer remembered from another item or an earlier time, an agent, a command line or the content of a rule
  is never such an act.
- **FR-005**: The text MUST limit one act to one item, for every write (D3).
  - If a yes ends versions in force, of the same rule or of others, the person MUST have been shown them before. Waiting
    versions that become outdated do not have to be shown first (K11).
  - Before every yes, with or without the password window, Studio's screen MUST have shown the whole item as FR-009
    describes it (D24).
  - One press may approve and release for a public project only as D18 says. A separate yes for public projects comes
    only after the preview was shown.
- **FR-006**: The text MUST say how long an act lasts and what it covers.
  - A write names exactly the version, or the state of the question, that was shown (K12). A written version is new: it
    names the version in force that was shown, or says that there was none.
  - If Kiblet refuses the write only because a sign-in or a fresh proof is missing, nothing was stored. The same act
    then covers sending the same write after the password, while the password window for this item is open.
  - A fresh proof is asked for only when a yes needs it, so the password window then always shows the item.
  - The act ends when the person closes the screen or the password window, and when Kiblet asks for a wait. Nothing is
    sent later by itself.
  - After a lost answer Studio repeats nothing by itself (D5).
  - An answer to a write or a disconnect that is neither the success that the owner interface describes nor a refusal
    of Kiblet (a 4xx answer as `application/problem+json` with a `code`, also a code that Studio does not know) counts
    as a lost answer. That includes every server error (5xx), also one from a server in front of Kiblet, and an answer
    that is cut off or cannot be read.

**Password and sign-in secret**

- **FR-007**: The text MUST say that the password is typed only in the password window (O1), and that a window with a
  webview does not count. The field is drawn by the operating system or a native toolkit. The window hands the password
  to the Kiblet adapter inside the same process, and neither keeps it after the request that needs it. The one exception
  is D20: one typing serves for a new sign-in and the fresh proof directly after it, only if the password window shows
  the item and the action.
- **FR-008**: The text MUST refuse the password and the sign-in secret in a webview, an event or command payload, a
  log, a fixture, a diagnostic report, a file, an address, a process argument or an environment variable. This also
  holds for an ended sign-in. This is about the real values of a person. Tests of the adapter use made-up values that
  are visibly examples. The fixtures of the screens and the shell have no field for either secret.
- **FR-009**: The text MUST say what the password window shows. Nothing it shows is taken from the webview without the
  Kiblet adapter using exactly the same value.
  - Always: the address of the Kiblet, exactly as the adapter will use it, also when the person entered it in the page.
  - Always: which certificate rule is used, as the adapter will apply it: the chosen certificate, or what the computer
    trusts (D22).
  - When it opens for a write: also the action and the item. The action says so if the yes also releases for a public
    project (D18).
  - A stored version or a question is shown as the adapter read it from Kiblet. A version that the person wrote is not
    in Kiblet yet: it is shown as the exact content that the adapter will send.
  - The whole item is shown, for a stored item and for a written version. An identifier alone is not enough.
    - For a rule: every field, which means the text, the reason, the priority, the source, the links and where it
      applies.
    - For a question: the title, the text, the earlier text (`earlierText`) if there is one, and the decisions that the
      yes is about (K17).
    - Every field is shown literally. It may scroll, but it is never shortened. Characters that a screen normally does
      not show are marked.
  - Before every yes Studio's screen shows the same, also when the password window does not open (D24).
- **FR-010**: The text MUST say that the sign-in secret is kept only in memory, on every computer: never in the secure
  storage of the operating system and never in a file (D6). The password is never stored.
  - **Bound to its Kiblet**: the secret belongs to the exact address (scheme, host, port and path, if it has one) and
    to the certificate rule that was used at the sign-in (this chosen file, or what the operating system trusts). It
    is sent only when both are the same and the check of this connection succeeded. The same holds for the ended
    sign-in.
  - **Another address, another chosen file, or no file any more**: the person signs in again. The old connection ends as
    in FR-011: the secret goes only to the old address under the old certificate rule, to end the sign-in there.
  - **A replaced certificate**: with a chosen file the check fails until the person chooses the new file. Without a
    file, a new certificate that the operating system trusts passes, and the secret stays usable.
  - **The ended sign-in** is kept in memory only to send it as `earlier` (K4). It is forgotten at the next successful
    sign-in, on disconnect, when Studio ends, and at the latest 90 days after its begin.
  - **When Studio ends** without a disconnect, it forgets every sign-in and sends nothing. The sign-in may work at
    Kiblet until its end; only disconnecting ends it there.
- **FR-011**: The text MUST say that disconnecting ends the sign-in at Kiblet and makes Studio forget every sign-in,
  also the ended one. If Kiblet does not answer, or the certificate check fails, Studio forgets it anyway and says
  that it may work at Kiblet until its end (D7). A lost answer as FR-006 describes it, such as a server error, is the
  same as no answer.

**Addresses**

- **FR-012**: The text MUST name the allowed addresses: a Kiblet on this computer, and a server of the person's own,
  each at an address that the person entered. No address comes from a rule, a project or a default service.
- **FR-013**: The text MUST require HTTPS with a checked certificate for every connection, also on this computer (D8)
  and in a private network (D19).
  - An address with a user name, a password, a query or a fragment is refused. A path is allowed, although it could hold
    a secret: Studio cannot tell, and the path is part of the address (D26; FR-010).
  - The certificate must name exactly the entered address. A wildcard name never counts, with and without a chosen file.
    A certificate that names the address exactly is not refused because it also holds a wildcard name. The cost: a
    Kiblet that has only a wildcard certificate cannot be used (D25).
  - If the person chose a certificate file for this Kiblet, exactly that certificate counts, not one that a chosen
    authority issued (D23). Without a file, what the operating system trusts counts (D9).
  - The mark as an authority alone is no reason to refuse a chosen file: it counts when the server shows exactly this
    certificate and proves that it holds it, and all points of "Checked certificate" are still checked (K8).
  - A chosen certificate stays with its address, also after a disconnect, a change of address and a restart. A file that
    is replaced on disk does not count until the person chooses it again.
  - If the stored choice for an address cannot be read, the certificate check fails and nothing secret is sent. A read
    error never counts as "no file". The person chooses the file again or removes the choice, outside the page. A store
    that is gone without a trace looks like a new start; the password window then shows the rule "what the computer
    trusts" (FR-009).
  - The file is chosen only in the file window of the operating system, outside the page (D22). The page neither names
    nor suggests a file, and it cannot change or remove a chosen one: that too happens only outside the page. Then the
    person signs in again, and the password window shows the certificate rule that now counts.
  - Studio connects directly and never through a web proxy (D10).
- **FR-014**: The text MUST say that no redirect is followed with the password or the sign-in secret, and that a failed
  certificate check ends the connection without a way to continue ("trust it anyway").

**Hosts, neighbours and process**

- **FR-015**: The text MUST record O2: the dashboard has no Rules section in the first version and uses no action of
  the table. The dashboard contains `studio-core`, but it MUST NOT use the Kiblet adapter or offer a way to it. A
  later change of O2 needs its own governance decision.
- **FR-016**: The rules for Spec Kitty, Spec Kit and Muster and principles I and III to X MUST be unchanged. The version
  line (D13), "What this replaces" (D15), the guard test `tooling/speckit/test/constitution-ii.test.mjs`, the
  `rust-host`, `lit` and `svelte` lenses in `tooling/speckit/governance/classes.json`, `.claude/agents/rust-randy.md`
  and `tooling/speckit/architecture-review.md` MUST agree with the text at the final commit.
- **FR-017**: The wording is the operator's, recorded verbatim under "Settled text" (D15) before it is committed to the
  constitution. The orchestrator, not an implementer, commits the edit to the constitution.
- **FR-018**: The text MUST record how principles IV and V read for the password window (D12): principle V does not
  reach it. Keyboard use, a visible focus and an accessible name are required. Pictures and a manual check on Linux,
  macOS and Windows replace the Storybook stories and the visual baselines; #191 provides them. Principle V does not
  reach the file window of D22 either, because the operating system draws it.
- **FR-019**: The text MUST name what it does not protect against, so that no screen or document promises more:
  - an agent under the account of Kiblet, or one that changes the programs or settings of the person (K9);
  - a program that reads Studio's memory. Whether a program under the person's account can do that depends on the
    system; it was not tested here. With the sign-in secret it could do what a sign-in can do at Kiblet until its end
    (K14), also what Studio refuses, and approve during the 10 minutes after a fresh proof;
  - a file into which the operating system writes memory by itself: a crash dump, swap or hibernation. Studio itself
    writes neither secret into such a file or into a crash message (FR-008, FR-010);
  - a program that takes Kiblet's port behind a proxy in front of Kiblet: it gets the password, also with HTTPS (K15);
  - harmful code in the webview: rejections, stops and "leave out" while signed in (D16), and a yes during the 10
    minutes of a fresh proof (D4);
  - harmful code in the webview that draws an imitation of the password window: whoever types the password there loses
    it. Studio's page itself never asks for the password (O1);
  - harmful code in the webview that sets a false address. A chosen file counts only for its own Kiblet, so a new
    address starts without one. Then a server there with a certificate that the computer trusts passes the check. Only
    the address and the certificate rule in the password window warn the person, and whoever types the password there
    loses it;
  - without a chosen certificate file, an authority that somebody added to those that this computer trusts (D9);
  - a program that keeps guessing passwords: after a restart or a disconnect it can block the sign-in (D6, D7).
- **FR-020**: The change MUST NOT contain product code, dependencies, types, fixtures or mockups. `npm run hygiene` MUST
  pass on every commit.
- **FR-021**: The guard test MUST pin the full text of principle II, with line breaks and other runs of spaces counted
  as one space, so that every added, removed or changed sentence makes it fail (#130, D14). The pinned text changes
  only in a governance-security pull request with the operator's approval. The failing test comes before the edit of
  the constitution (principle VIII).
- **FR-022**: The text MUST say that the Kiblet rule binds only the Studio app, and not the tools and agents used to
  build Studio (D21). The derived guidance of FR-016 MUST NOT say more.
- **FR-023**: After this record has landed, the whole record, also Terms and the settled text, MUST change only in a
  governance-security pull request with the operator's approval, as the pinned text of FR-021.

### Key Entities

- **Kiblet rule of principle II**: the settled text, sentences T1 to T4.
- **Decision record**: this spec as a whole, above all Terms, O1 and O2, the table "Decision points", the settled text,
  the table "Actions and hosts" and the requirements. T4 makes it binding; #189 and #191 must follow it.
- **Guard test**: the test that pins principle II in full, the derived guidance and this record.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: For all 10 actions and both hosts (20 cells), a reviewer points to the sentence or sentences named in the
  last column of "Actions and hosts", and they allow or refuse the action as the cell says.
- **SC-002**: The text answers all 45 edge cases, among them the four refusals of #188, without a guess.
- **SC-003**: All 26 decision points carry the operator's answer with its date. The committed text matches the settled
  text character for character, except for line breaks.
- **SC-004**: The comparison with the mission base shows no changed sentence of principle II and no change in another
  principle.
- **SC-005**: The derived guidance of FR-016 has no statement that disagrees with the text; the guard test, the sync
  check and the hygiene gate pass at the final commit.
- **SC-006**: The guard test fails for each of three trial changes of principle II: a sentence added, a sentence
  removed, a sentence changed.

## Assumptions

- One Studio is connected to at most one Kiblet at a time.
- Managing projects and keys, marking reports as dealt with, ending other sign-ins, and rejecting many versions are not
  used by the first version (#187, "Later"; K2). D17 and D3 refuse them.
- Whether each platform can draw the password window natively, and with which dependency, is proved in #191 on Linux,
  macOS and Windows. If one cannot, that comes back to the operator; it does not weaken FR-007.
- RUL-01 shows `http://localhost:8181` as an example. D8 refuses plain HTTP, so #190 and #191 use another example.
- #191 was written before these answers. It follows this record where they differ, above all D6.
- #107 may amend principle II too. Whichever lands second updates its text, version and guard.
- Kiblet's interface can still change (K10). #189 rechecks K1 to K17 at its start.

## Out of scope

Product code; #189, #190 and #191; changes to Kiblet; the rules for Spec Kitty, Spec Kit and Muster; GitHub issue text.
In scope since the scope amendment: #130 (D14).

## Addition 1: corrections and the map (2026-12-31)

Decided by the operator on 2026-12-31, in [#213](https://github.com/Ocelle-HQ/studio/issues/213) and, for D29 and a part of
the accepted risk, when asked again. At the spec gate of mission 034 the operator also confirmed the readings 1 to 6 of
`specs/034-kiblet-new-actions/reviews/spec/check-1-fixes.md`, for points that #213 leaves open
(`specs/034-kiblet-new-actions/approvals.md`). Before the landing the operator also agreed to more exact words, to the
last limit of FR-027 and to the last parts of the accepted risk
(`specs/034-kiblet-new-actions/reviews/phase-1/round-2.md`).

Everything above stays as it was decided, and its limits hold here too: T1 to T4, D1 to D26 and FR-002 to FR-023. Where D17
and FR-003 speak of the closed list or of the table "Actions and hosts", the table of this addition counts too. The terms
below say what "item" and "write" also mean, and for which actions. The counts in the success criteria above are those of
2026-12-30.

| # | Decision | Date |
|---|---|---|
| D27 | The closed list of D17 grows by the actions of the table below, and by nothing else. | 2026-12-31 |
| D28 | For the two answers to an entry, the one item is this entry on the screen. One press answers one entry. The person may leave corrections out of it before the answer. | 2026-12-31 |
| D29 | Before the person answers that corrections do not belong together, the screen says exactly what is lasting. For a proposal: Kiblet does not put these corrections into one group again. For an entry: Kiblet does not show this pair again. This adds no press. | 2026-12-31 |

**Terms**

- **Correction**: here, each of the three kinds of report that agents send to Kiblet: a correction by a person, an
  approval that an agent had to ask for, and a scan finding that came back. Such an approval is not a yes for a rule.
  Each has two texts: what the person said, what the agent asked approval for or what the scan found, and the general
  sentence that the agent wrote. "All texts" means both.
- **Group**: corrections that already count together: agents confirmed them inside one project, or the owner joined them.
  Kiblet may also match equal scan findings by itself; that is still open there. If the owner joined them, it is a
  **joined group**.
- **Entry**: two or more parts that Kiblet shows to the owner together because they may look alike, from different
  projects. A **part** is a single correction or a whole group.
- **Item** also means, each only for its own action:
  - for "the corrections of a proposal don't belong together": this proposal with all corrections that it comes from,
    and all corrections that the owner joined to them;
  - for the two answers to an entry: this entry, without the parts that the person left out;
  - for "needs no rule": this joined group.
- For every yes the item stays what it was, one version or one question, also if the version comes from corrections.
  FR-005, FR-009 and D24 ask for no more than before.
- **Write** also means: separating the corrections of a proposal, joining or separating an entry, and saying that a
  joined group needs no rule. None of these is a yes: none makes a rule count.

**Actions and hosts**

"Allowed" has the meaning of the table "Actions and hosts" above. The dashboard is refused every action here (T4 with O2).

| Action | Desktop app | The screen shows before | Loopback dashboard | Decided by |
|---|---|---|---|---|
| Say that the corrections of a proposal don't belong together | allowed; press and confirm in Studio's screen for this proposal; only for a proposal that comes from corrections | all texts of all these corrections, also of those that the owner joined to them, each with its project; that they count alone again; that this proposal ends, and that the rule is not rejected and can come back; what is lasting (D29) | refused | T1, T2, T4 with D16, D27, D29 and FR-025 |
| Say that the corrections of an entry belong together | allowed; one press for this entry | all texts of the entry, each with its project | refused | T1, T2, T4 with D27, D28 and FR-025 |
| Say that the corrections of an entry do not belong together | allowed; one press for this entry | all texts of the entry, each with its project; what is lasting (D29) | refused | T1, T2, T4 with D27, D28, D29 and FR-025 |
| Write a rule from joined corrections and approve it | allowed; this is "Write a version and approve it" with all its conditions, and an act of its own | as there | refused | T1, T2, T4 with D4, D17, D18, D24, D27 and FR-026 |
| Say that a joined group needs no rule | allowed; press and confirm in Studio's screen for this group | all texts of the group, each with its project | refused | T1, T2, T4 with D16, D27 and FR-025 |
| Read corrections, approvals, scan findings and groups | allowed; needs no act for each item | – | refused | T1, T4 with D27 |
| Read the data of the map, and search rules by words | allowed; needs no act for each item | – | refused | T1, T4 with D27 |

The rows of the new writes name T2 because such a write can change a waiting version of a rule: separating the corrections
of a proposal ends that proposal in a state of its own, without rejecting the rule. T2 is met: the act is for this one item.

Reading corrections and groups includes the entries in which Kiblet shows them, and which corrections a proposal comes from.

**Limits**

- **FR-024**: Every other new operation of Kiblet stays refused until the operator decides about it (D17). That includes
  setting aside all reports of one key, managing keys, and asking an agent to write a rule. Drift reports, requests for an
  exception, and the list of reports that Kiblet's owner interface has at `5c1dee48` (`/owner/reports`) with its mark
  "dealt with" are not the reports meant here. They stay refused.
- **FR-025**: A write of this addition needs an explicit act of the person for exactly one item, as FR-004 to FR-006 say.
  The table names the act. Its row "Write a rule from joined corrections and approve it" is not meant here: that is a yes
  and needs the fresh proof.
  - Nobody else joins or separates: not Studio by itself, not a timer, a start-up, a default or an agent. Studio may say
    that corrections may look alike, and may show who confirmed a match. It never says by itself that they are the same.
  - The person leaves out whole parts of an entry, never one correction of a group. At least two parts stay. The parts
    that stay may be from the same project, if Kiblet offers it. Leaving one out sends nothing by itself.
  - The write names exactly what was shown and not left out. For an entry these are the parts that stayed, and all texts
    inside them were shown. A proposal (with the corrections that the owner joined to it) and a group are
    named with exactly the corrections that were shown in them, or with a state that Kiblet refuses when it has changed.
    An identifier alone is not enough.
  - Every text is shown literally and in full, with hidden characters marked, as FR-009 says for a rule. The
    person may have to scroll. A text in a closed section, or one that is not loaded yet, does not count as shown.
  - Kiblet does not say yet what "do not belong together" does with three or more parts, through a third correction, or to
    a group inside the entry. Until #214 has checked this, the answer is not connected for such an entry. The screen then
    says exactly what is lasting there.
  - If Studio knows before it sends that the proposal, the entry (also a part that was left out) or the group has changed
    since it was shown, it sends nothing, says so and shows the new state. A new answer is a new act.
  - If Studio does not know of the change, the write names only what was shown. If Kiblet refuses it, Studio says so and
    shows the new state.
  - After a lost answer nothing is repeated by itself. Studio reads again, and the person decides. If that does not show
    the result, for example because the entry is gone, Studio says that the result is unknown.
  - These writes need a sign-in and no fresh proof. If the sign-in has ended, the password window shows the action and the
    item, as FR-009 says.
  - If Kiblet's published operation cannot be held to exactly what was shown, the action is not connected, and it comes
    back to the operator.
- **FR-026**: A yes for a rule is never part of joining. After joining, writing and approving a rule is a new act.
- **FR-027**: The page may show private text of several projects at once. Studio keeps all of this only in memory: the text
  of corrections and groups, the text and reason of a proposal that comes from corrections, a rule that the person is
  writing from joined corrections until it is sent, the data of the map, and the words and results of a search. None of it
  goes into a log, an event for diagnostics, a diagnostic report, a crash message or a file. Fixtures hold made-up text only.
  Studio passes none of it to an agent, another program or another server. Only what an allowed action needs goes to the
  Kiblet that Studio is connected to.

**Examples**

| Case | Expected answer |
|---|---|
| One press "join all" answers three entries | refused (D28; FR-025) |
| Studio joins two corrections by itself because their texts are the same | refused (FR-025) |
| The person joins three corrections, and the same press approves a rule from them | refused (FR-026) |
| The person leaves one of three single corrections out and presses "They belong together" | allowed; the write names exactly the two that stayed (FR-025) |
| The person leaves one of two parts out | no answer can be sent: at least two parts stay (FR-025) |
| An entry has a group of three from project A and one correction from project B. The person leaves out B | no answer can be sent: the group is one part (FR-025) |
| An entry has a group of three from project A and one correction each from B and C. The person leaves out C and presses "They belong together" | allowed; the write names the group of A with its three shown corrections, and the correction of B (FR-025) |
| The same, but the group of A got a fourth correction, and Studio does not know it | the write covers only the shown corrections, or Kiblet refuses it. If Kiblet can do neither, the action is not connected (FR-025) |
| An entry has two single corrections from project A and one from project B. The person leaves out B and presses "They belong together" | allowed if Kiblet offers it: the parts that stay may be from the same project. If not, no answer can be sent (FR-025) |
| An entry has one correction each from A, B and C. The person leaves out C and presses "They do not belong together" | the write names A and B only, and says nothing about C. Not connected until #214 has checked what is lasting (FR-025) |
| A proposal that comes from a decision record gets the answer "These don't belong together" | refused: it does not come from corrections |
| The corrections of a proposal are separated on a screen that did not show a correction of another project that the owner had joined to them | refused (FR-025) |
| A group that agents confirmed inside one project gets the answer "needs no rule" | refused: it is not a joined group (D27) |
| "Needs no rule" is sent after one press, without a confirmation | refused (D16; FR-025) |
| "They do not belong together" is answered on a screen that did not say what is lasting | refused (D29) |
| Two corrections were shown, a third arrived, Studio knows it, and the person presses | nothing is sent; Studio says so and shows the new state (FR-025) |
| The same, but Studio does not know it yet | the write names only the two that were shown; if Kiblet refuses it, Studio shows the new state (FR-025) |
| The answer to "They belong together" is lost, and the entry is gone when Studio reads again | nothing is sent again; Studio says that the result is unknown (FR-025) |
| Studio sets aside all reports of one key | refused (FR-024) |
| A log line holds the text of a correction or the words of a search | refused (FR-027) |
| Studio gives the text of a correction to an agent, so that it writes the rule | refused (FR-024; FR-027) |
| The dashboard shows the map | refused (T4 with O2) |

**Accepted risk**

This adds to FR-019. While the person is signed in (up to 12 hours, as in D16), harmful code in the webview could:

- join corrections;
- separate corrections for good (D29), which also ends the waiting proposal that comes from them;
- say that a joined group needs no rule. Kiblet does not say yet whether that can be undone;
- read the texts of the person's projects that are on the page;
- make Studio fetch texts that the person has not opened: corrections, groups, map data and search results from all their
  projects in Kiblet. Reading needs no act for each item.

It cannot approve a rule with any of this. In the 10 minutes of D4 it could approve one, and then it could also put private
text of one project into a rule for other projects.

Also without harmful code:

- An entry's refused pair is not shown again.
- Joined corrections can be separated only through a proposal that comes from them. Kiblet makes one only when one project
  alone reaches three pieces of work, so perhaps never. A direct way would be a new action (FR-024).
- A joined group can reach the number at which a rule is due. That rule still needs its own yes.

The operator accepted all of this on 2026-12-31, in #213 and in the later answers named at the start of this addition.

**Facts about Kiblet**, read on 2026-12-31 from its public issues and compared with their words. The
issues can still change. No address exists yet. #214 checks these facts again.

| # | Fact | Source |
|---|---|---|
| K18 | Agents report corrections of three kinds, each with what was said or found and one general sentence, and confirm matches inside one project. Whether equal scan findings match without an agent is open. The owner can read reports and groups in parts. | [Kiblet issue 29](https://github.com/Ocelle-HQ/kiblet/issues/29) |
| K19 | "These don't belong together" exists only for a proposal that comes from reports. It needs a sign-in like a no. It undoes all matches of the group, also those that the owner joined, and those reports never come into one group again, also not through a third report. The waiting proposal gets a state of its own. The rule is not rejected and can be proposed again. | Kiblet issues [30](https://github.com/Ocelle-HQ/kiblet/issues/30) and [31](https://github.com/Ocelle-HQ/kiblet/issues/31) |
| K20 | The owner answers one entry: the reports belong together, or not. Both need a sign-in and no fresh proof. With three or more, the answer can name some of them, at least two. A refused pair is not shown again. The owner can also say for a joined group that no rule is needed. Still open in Kiblet: what "do not belong together" does with three or more parts, through another report, and to a group inside the entry; whether two parts of one project can be joined; whether "no rule is needed" can be undone or stops a later proposal; and a direct way to take a joined group apart. | Kiblet issue 31 |
| K21 | A rule from joined reports is written with the act of today: a fresh proof, and a separate yes for public projects. | Kiblet issue 31 |
| K22 | The owner reads what each rule was made from, level by level, and searches all rules by words. | Kiblet issues [32](https://github.com/Ocelle-HQ/kiblet/issues/32) and [28](https://github.com/Ocelle-HQ/kiblet/issues/28) |
