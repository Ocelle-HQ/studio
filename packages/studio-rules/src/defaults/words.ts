// The interface sentences of the Rules screens (plan D13). This is the one place for them.

/** While the rules are read for the first time. */
export const READING_RULES = 'The rules are being read';

/** The sign-in to Kiblet has ended. */
export const SIGN_IN_ENDED = 'Your sign-in to Kiblet has ended';

/** The tab "Approved" without a rule. */
export const NO_APPROVED_RULES = 'No approved rules yet';

/** The day of a time that is on the host's current day. */
export const TODAY = 'Today';

/** The names of hidden characters, by code point. */
export const HIDDEN_CHARACTER_NAMES: ReadonlyMap<number, string> = new Map([
  [0x0d, 'carriage return'],
  [0xa0, 'no-break space'],
  [0xad, 'soft hyphen'],
  [0x1680, 'ogham space mark'],
  [0x2000, 'en quad'],
  [0x2001, 'em quad'],
  [0x2002, 'en space'],
  [0x2003, 'em space'],
  [0x2004, 'three-per-em space'],
  [0x2005, 'four-per-em space'],
  [0x2006, 'six-per-em space'],
  [0x2007, 'figure space'],
  [0x2008, 'punctuation space'],
  [0x2009, 'thin space'],
  [0x200a, 'hair space'],
  [0x200b, 'zero-width space'],
  [0x200c, 'zero-width non-joiner'],
  [0x200d, 'zero-width joiner'],
  [0x200e, 'left-to-right mark'],
  [0x200f, 'right-to-left mark'],
  [0x2028, 'line separator'],
  [0x2029, 'paragraph separator'],
  [0x202a, 'left-to-right embedding'],
  [0x202b, 'right-to-left embedding'],
  [0x202c, 'pop directional formatting'],
  [0x202d, 'left-to-right override'],
  [0x202e, 'right-to-left override'],
  [0x202f, 'narrow no-break space'],
  [0x205f, 'medium mathematical space'],
  [0x2060, 'word joiner'],
  [0x2066, 'left-to-right isolate'],
  [0x2067, 'right-to-left isolate'],
  [0x2068, 'first strong isolate'],
  [0x2069, 'pop directional isolate'],
  [0x2800, 'blank braille sign'],
  [0x3000, 'ideographic space'],
  [0xfeff, 'zero-width no-break space'],
]);

/** The name of a hidden character that has none of its own. */
export const characterByNumber = (codePoint: number): string => `character U+${codePoint.toString(16).toUpperCase().padStart(4, '0')}`;

/** The mark after a row of spaces. */
export const spacesMark = (count: number): string => (count === 1 ? '1 space' : `${count} spaces`);

/** The mark after a tab or a row of tabs. */
export const tabsMark = (count: number): string => (count === 1 ? 'tab' : `${count} tabs`);

// ---- the page ----

export const PAGE_TITLE = 'Rules';
export const PAGE_DESCRIPTION = 'What your agents have to follow. Nothing counts until you approve it.';
export const TABS_LABEL = 'Rules';
export const TAB_WAITING = 'Waiting for you';
export const TAB_APPROVED = 'Approved';
export const TAB_QUESTIONS = 'Questions';

export const NOTHING_WAITS = 'Nothing waits for you';
export const NOTHING_WAITS_MORE = 'When an agent proposes a rule, it shows up here. Until then your agents follow the rules you approved.';
export const SEE_APPROVED = 'See approved rules';
export const NO_APPROVED_RULES_MORE = 'Rules you approve show up here.';

// ---- states of the whole screen, and of one list ----

export const NO_ANSWER = 'Studio cannot reach your Kiblet';
export const NO_ANSWER_FROM = 'No answer from';
export const NO_ANSWER_MORE = 'Your rules are safe, but you cannot see or approve them until it runs again.';
export const TRY_AGAIN = 'Try again';
export const CHECK_ADDRESS = 'Check the address';
export const COULD_NOT_READ = 'The rules could not be read';
export const COULD_NOT_READ_MORE = 'Your rules are safe, but you cannot see or approve them now.';
export const SIGN_IN_MORE = 'Sign in again to see your rules and to answer them.';
export const SIGN_IN_AGAIN = 'Sign in again';
export const OUT_OF_DATE = 'These rules may be out of date';
export const OUT_OF_DATE_MORE = 'Reading them again did not work.';
export const LIST_UNREAD = 'This list could not be read';

// ---- a tile ----

export const ALL_PROJECTS = 'All projects';
export const HIGH_PRIORITY = 'High priority';
export const TAG_NEW = 'New';
export const TAG_CHANGE = 'Changes a rule';
export const TAG_PUBLIC = 'Public project';
export const TAG_CHECK = 'Check the text';
export const SHORTENED = 'Shortened. Open it to read everything.';

// ---- the modal of a waiting rule ----

export const CLOSE = 'Close';
export const TITLE_NEW = 'New rule';
export const TITLE_CHANGE = 'Change to a rule';
export const TITLE_WAITING = 'Rule that waits for you';
export const PROPOSED_BY = 'Proposed by';
export const A_PERSON = 'a person';

export const THE_RULE = 'The rule, word for word';
export const NOW_HEADING = 'Now';
export const AFTER_HEADING = 'After your yes';
export const WHY = 'Why';
export const COUNTS_FOR = 'Counts for';
export const PRIORITY = 'Priority';
export const KINDS = 'Kind of work';
export const FILES = 'Files';
export const PROPOSED = 'Proposed';
export const COMES_FROM = 'Comes from';
export const LINKS = 'Links';
export const NO_LINKS = 'No links';
export const PRIVATE_PROJECT = 'a private project';
export const PUBLIC_PROJECT = 'a public project';
export const ALSO_PUBLIC = 'public ones too';
export const PRIORITY_HIGH = 'High (P0), given first';
export const PRIORITY_NORMAL = 'Normal (P2)';
export const EVERY_KIND = 'Every kind';
export const EVERYWHERE = 'Everywhere';
export const NO_SOURCE = 'Not given';
export const THE_PART = 'the part';
export const DIFFERENCES = 'What else changes';

export const HIDDEN_HEADING = 'This rule has a character you cannot see';
export const HIDDEN_MARKED = 'A mark shows where. Some languages need such characters, but they can also hide something.';
export const HIDDEN_UNMARKED = 'Kiblet found one, but Studio could not mark the place.';
export const LOOK_AT = 'Look at:';

export const GOES_AGAINST = 'Goes against another rule';
export const BOTH_COUNT = 'That rule stays when you say yes, so both would count.';
export const NOT_COUNTING = 'That rule does not count now.';
export const ENDS_HEADING = 'Your yes ends these rules';
export const WAITS_THERE = 'This version waits there. It goes away too:';
export const REPLACES_PART = 'Replaces a part of another rule';
export const REPLACED_PART = 'The part:';
export const OTHER_STAYS = 'That rule stays.';
export const NO_TEXT = 'Studio cannot show this rule.';

export const PUBLIC_STATEMENT = 'The project is public, so everyone can read the rule there.';
export const PUBLIC_STATEMENT_MORE = 'These projects are public, so everyone can read the rule there.';
export const THESE_GET = 'These projects get this:';
export const THESE_WOULD_GET = 'These would get this if they became public:';
export const LATER_ONES_GET = 'Public projects you make later get this:';
export const THERE = 'There it says something else:';
export const SOURCE_LEFT_OUT = 'Where it comes from is left out.';
export const LINKS_LEFT_OUT = 'These links are left out:';
export const CAN_APPEAR = 'It can appear there later without another yes.';
export const PUBLIC_LATER = 'Public projects do not get this rule with your yes. Studio asks you about them next.';
export const PUBLIC_LATER_ONE = 'The project is public. Studio asks you about it next. Until then no project gets the rule.';
export const LOSES_HEADING = 'Public projects lose a rule with your yes';
export const LOSES = 'Public projects get this rule now:';
export const NEW_ONE_LATER = 'They get the new one only after a separate yes.';

export const APPROVE = 'Approve';
export const REJECT = 'Reject';
export const BACK = 'Back';
export const REJECT_QUESTION = 'Reject this rule?';
export const REJECT_MORE = 'Agents do not get it. You cannot take a rejection back, but you can always write the rule yourself later.';

// ---- what the modal says about its state ----

export const ON_ITS_WAY = 'Your answer is on its way';
export const NOTHING_STORED = 'Your answer was not stored.';
export const SIGN_IN_FIRST = 'Sign in again before you answer.';
export const NO_ANSWER_MODAL = 'You can read this rule, but you cannot answer it until Kiblet runs again.';
export const NO_LONGER_WAITS = 'This rule no longer waits for you';
export const DETAILS_READING = 'The rest is being read';
export const DETAILS_UNREAD = 'The details could not be read';
export const READ_AGAIN = 'Read it again';
export const IT_CHANGED = 'This rule changed while it was open';
export const IT_CHANGED_MORE = 'This is the new state. Read it before you answer.';
export const CHANGE_NOT_SHOWN = 'The change is in details that are not shown here.';
export const IS_PUBLIC_NOW = 'is public now.';
export const IS_PRIVATE_NOW = 'is private now.';
export const IS_NOT_KNOWN_NOW = 'is not in the list of projects any more.';
export const GO_ON = 'Go on with the new state';
export const STATE_NOT_KNOWN = 'Studio does not know the state of this rule, so you cannot answer it here:';
export const TEXT_MISSING = 'Studio cannot show a rule that your yes touches, so you cannot approve this one';
export const PREVIEW_READING = 'What the public project gets is being read';
export const PREVIEW_UNREAD = 'What the public project gets could not be read, so you cannot approve this rule yet';
export const RESULT_NOT_SHOWN = 'Your answer did not come through as expected. You cannot answer this rule here now';

// ---- the short message ----

export const APPROVED_MESSAGE = 'Approved. Your agents get it from now on.';
export const APPROVED_NOT_PUBLIC = 'Approved. Public projects do not get it yet.';
export const REJECTED_MESSAGE = 'Rejected.';
export const CLOSE_MESSAGE = 'Close this message';

/** The fields of a rule in the warning about hidden characters; another name that Kiblet gives is shown as it is. */
/** The name of the field with the text of the rule, as Kiblet gives it. */
export const TEXT_FIELD = 'text';
export const FIELD_NAMES: ReadonlyMap<string, string> = new Map([
  ['text', 'the rule'],
  ['reason', 'why'],
  ['source', 'where it comes from'],
  ['paths', 'the files'],
  ['kinds', 'the kind of work'],
  ['links', 'a link'],
  ['project', 'the project'],
  ['proposedBy', 'who proposed it'],
  ['priority', 'the priority'],
  ['state', 'its state'],
]);
