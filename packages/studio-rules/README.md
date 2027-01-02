# @ocelle/studio-rules

The Rules screens as one Lit element, `studio-rules-screen`, built on `@ocelle/elements`. The package is being built
(`specs/030-kiblet-rules-screens/`): a person can answer the rules that wait, read and stop approved rules, give them to
public projects, write or change a rule, and answer questions about decision records. The repository README applies; this
note covers the package itself.

- **Data in, intents out.** The host sets the properties `status` and `view` (types: `src/types.ts`) and listens to
  `studio-*` events. The element does no I/O and keeps nothing: no network, no storage.
- **One registration.** `src/index.ts` defines the element; no other module registers one.
- **Literal text.** Text from Kiblet is shown by `exactText()` (`exact-text.ts`) and nothing else. Hidden characters, long
  rows of spaces and tabs get a mark in words; copying gives the characters of the text, without the marks. Text for a
  place without elements, such as an accessible name, goes through `plainText()` (`src/logic/hidden.ts`). A character that
  is hidden is written as an escape in a source file.
  "Select all" while nothing in the screen has the focus is copied by the browser itself, and then with the marks: such a
  copy event does not reach the element.
- **One step function.** `step()` (`src/logic/session.ts`) takes the state, an event and the data, and gives the next
  state. `state.ts` has the types, `offers.ts` which answers a modal offers, `arrival.ts` and `results.ts` what new data
  does, `messages.ts` the messages above the tabs, `known.ts` what was read of each version, and `tocome.ts` what may still
  be promised. The imports go one way: `state.ts` imports none of the others, and `known.ts` does not know `tocome.ts`.
- **The form.** `form.ts` answers what a draft contains, what is wrong with it and what saving does; `formstep.ts` has the
  person's actions in the form, and `saves.ts` what the result of a save does. While a save is on its way or may have
  arrived, every way into the form opens that save, so there is never a second one beside it. A draft is dropped when the
  form closes, unless a save is out or lost or a message about it is still to be read.
  A form that was left for the kept draft of a new rule comes back (`comeBack`) when no modal is open, if no message
  opens it. Without that, what was written in it would be out of reach.
- **What a yes covers.** The session holds what was on the screen. A yes names exactly that, and none is offered after a
  difference until the person goes on with the new state. A press is judged by what was shown, not by newer data.
- **What may still be promised.** A sentence, a heading or a tag speaks of a yes, or of something that is still to come,
  only while that can come. `src/logic/tocome.ts` decides it for every modal, message and tile: `canCome()` whether an
  answer can still come, `saysYet()` whether the tile and the modals say who does not get an approved rule yet. After an
  answer they do not, until its result decides no longer. `noteKnown()` (`known.ts`) keeps in one place whether a waiting
  version can still be answered, whether an approved one still counts, and whether a yes for public projects can still
  come: what was read stays known, a new read without content or an old list takes nothing back. That a version needs no
  yes for public projects is never kept, because a project can become public: `hasPublicProject()` asks `view.projects`
  each time. A new sentence of this kind also goes into the list in `test/browser/to-come.test.mjs`; its test fails until
  it is there.
- **Messages say little.** What was stored is always true; what follows from it is not. `cutMessages()` marks a message as
  `isCut` as soon as anything else is known of its rule, and nothing takes the mark away. It then says only what happened.
  After the question about public projects the message about the approval is always cut.
- **Read again.** After "Read it again", and after "Give it to public projects" without a preview, the details or the
  preview count as being read until `view` has them with a greater `order`. An older `unread` does not end this; a read
  that was under way already ends under its own `order`. "Read it again" in a waiting rule asks for its preview too. A
  preview that `view` does not have any more is missing, which is not a failure.
- **What the host does.** All duties are in `specs/030-kiblet-rules-screens/contracts/intents.md`. Three are easy to miss.
  When an item is opened, supply its details as `reading` at once: an old `unread` is shown until then. When the public
  flag of a project changes, supply lists and details again: an approved rule shows what its details say. After every
  `stored`, read the list and the details again, and begin after the answer was stored: an older read does not count.
- **The number for other places.** `waitingCount()` gives the number of waiting items, or `null` while it is not known.
- **Words.** Every word on the screen that is not data is in `src/defaults/words.ts`.
- **Logic without a browser.** `src/logic/` uses only TypeScript that Node can strip, so its tests import it directly.
  Imports name the file with `.ts`.

## Commands

| Command | What it does |
|---|---|
| `pnpm --filter @ocelle/studio-rules gallery` | shows the stories in a browser, with a list of the events that the element sends |
| `pnpm --filter @ocelle/studio-rules check` | types, the logic tests and the browser tests |
| `pnpm --filter @ocelle/studio-rules manifest:generate` | writes `custom-elements.json` again; the root `pnpm manifest:generate` does it too |

The browser tests need a Chromium: Playwright's own, or the one that `STUDIO_CHROMIUM` names. Without a browser they
fail; they do not skip.

## Add a story

1. Add a named export to a `*.stories.ts` file: `args` for the element, and `steps` if something is pressed or filled in
   first. The export `ScreenReading` is the story `screen-reading`.
2. Take its data from `fixtures.ts`. All data is made up.
3. Add the row to the list in `test/browser/every-story.test.mjs`. The test compares the list and the gallery in both
   directions, and checks each story in light and dark, for its words, for accessibility and at 1280, 900 and 390 pixels.
