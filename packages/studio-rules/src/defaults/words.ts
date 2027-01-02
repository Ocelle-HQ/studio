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
export const ADD_RULE = 'Add a rule';

export const NOTHING_WAITS = 'Nothing waits for you';
export const NOTHING_WAITS_MORE = 'When an agent proposes a rule, it shows up here. Until then your agents follow the rules you approved.';
export const SEE_APPROVED = 'See approved rules';
export const NO_APPROVED_RULES_MORE = 'Rules you approve show up here.';
export const NO_QUESTIONS = 'No questions';
export const NO_QUESTIONS_MORE = 'Kiblet asks here when it cannot tell if a decision record counts.';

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
export const TAG_NOT_ANSWERED = 'Not answered';
export const TAG_NOT_CLEAR = 'Not clear';
export const APPROVED_ON = 'Approved';
/** "Private projects only": a tag, and the button that leaves it so. */
export const ONLY_PRIVATE = 'Private projects only';
export const NO_PROJECT_YET_TAG = 'No project gets it yet';
export const SHORTENED = 'Shortened. Open it to read everything.';

// ---- the modal of a waiting rule ----

export const CLOSE = 'Close';
export const TITLE_NEW = 'New rule';
export const TITLE_CHANGE = 'Change to a rule';
export const TITLE_WAITING = 'Rule that waits for you';
/** The same when it does not wait any more, and nothing more is known of it. */
export const TITLE_RULE = 'Rule';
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
/** Before what is chosen in a field that can cut it off. */
export const CHOSEN = 'Chosen:';
export const PRIORITY_HIGH = 'High (P0), given first';
export const PRIORITY_NORMAL = 'Normal (P2)';
export const EVERY_KIND = 'Every kind';
export const EVERYWHERE = 'Everywhere';
export const NO_SOURCE = 'Not given';
export const THE_PART = 'the part';
export const DIFFERENCES = 'What else changes';

export const HIDDEN_HEADING = 'This rule has a character you cannot see';
export const HIDDEN_MARKED = 'A mark shows where. Some languages need such characters, but they can also hide something.';
export const HIDDEN_ELSEWHERE = 'It is in a part that is not shown here.';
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
export const ONLY_OWN_GETS = 'Only the project of this rule gets the new one with your yes. The others lose the old one.';
export const LOSES_HEADING = 'Public projects lose a rule with your yes';
export const LOSES = 'Public projects get this rule now:';
export const NEW_ONE_LATER = 'They get the new one only after a separate yes.';
export const NEW_ONE_LATER_ONE = 'Only the project of this rule gets the new one, after a separate yes.';
export const OTHERS_LOSE = 'The others lose the old one.';

export const APPROVE = 'Approve';
export const APPROVE_WITHOUT = 'Approve without the public project';
export const WRITE_NEW = 'Write it as a new rule';
export const CHANGE_TEXT = 'Change the text';
export const REJECT = 'Reject';
export const BACK = 'Back';
export const REJECT_QUESTION = 'Reject this rule?';
export const REJECT_MORE = 'Agents do not get it. You cannot take a rejection back, but you can always write the rule yourself later.';

// ---- the modal of an approved rule ----

export const TITLE_APPROVED = 'Approved rule';
export const CHANGE = 'Change';
export const TAG_APPROVED = 'Approved';
export const PUBLIC_PROJECTS = 'Public projects';
export const NO_PUBLIC = 'None';
export const PUBLIC_NOT_YET = 'Do not get it yet';
export const PUBLIC_TOO = 'Get it too, approved by';
export const ONE_PUBLIC_NOT_YET = 'The project is public, so it does not get this rule yet.';
export const VERSION = 'Version';
export const APPROVED_BY = 'Approved by';
export const REJECTED_BY = 'Rejected by';
export const NOT_KNOWN = 'Not known';
export const WAITS_AND_GOES = 'A newer version waits. It goes away too.';
export const WAITS_FOR_IT = 'A new version waits for you';
export const GIVE_TO_PUBLIC = 'Give it to public projects';
export const STOP = 'Stop this rule';
export const STOP_QUESTION = 'Stop this rule?';
export const STOP_MORE = 'No project gets it any more. If you want it back, write it again.';

// ---- the question about public projects ----

export const PUBLIC_QUESTION = 'Give this rule to public projects too?';
export const PUBLIC_QUESTION_ONE = 'Give this rule to the public project?';
export const YOU_APPROVED = 'You approved it.';
export const PRIVATE_HAVE_IT = 'Your private projects follow it already.';
export const NO_PROJECT_YET = 'No project gets the rule yet.';
export const NOT_NOW = 'Not now';
export const WHAT_PUBLIC_GETS = 'What public projects get';
export const NO_PUBLIC_NOW = 'No public project gets it now.';
export const ANYONE_CAN_READ = 'Anyone can read this text once an agent uses it in a public project. Check that it says nothing private.';
export const STAY_WITHOUT = 'If you do not give it to them, public projects stay without the rule they lost.';
export const STAY_WITHOUT_ONE = 'If you do not give it to the project, it stays without the rule. Your yes gives it only to this project: other public projects that lost a rule stay without it either way.';
export const STAY_WITHOUT_NOW = 'Public projects stay without the rule they lost.';
export const OTHERS_STAY_WITHOUT = 'Other public projects that lost a rule stay without it.';
export const RULE_FOR = 'Rule for';
export const RULE_FOR_ALL = 'Rule for all projects';
export const PUBLIC_HAVE_IT = 'Public projects get this rule already';
export const PUBLIC_HAVE_IT_SHORT = 'Public projects get it already.';
export const ONE_HAS_IT_SHORT = 'The public project gets it already.';
export const FOR_PUBLIC_BY = 'Approved for them by';
export const NOW_PRIVATE = 'The project is private';
export const NOW_PRIVATE_MORE = 'It gets this rule without a yes of its own.';
export const NOW_PRIVATE_SHORT = 'The project gets it already.';
export const NOBODY_NEEDS_IT = 'No public project needs this yes';
export const NOBODY_NEEDS_IT_SHORT = 'No public project needs a yes for it.';
export const PROJECT_NOT_KNOWN = 'Studio does not know this project any more';
export const PROJECT_NOT_KNOWN_MORE = 'So it cannot give it the rule.';

// ---- what the modal says about its state ----

export const ON_ITS_WAY = 'Your answer is on its way';
export const NOTHING_STORED = 'Your answer was not stored.';
export const NEWER_COUNTS = 'A newer version of this rule counts now';
export const NEWER_COUNTS_MORE = 'It is in the tab "Approved".';
export const VERSION_GONE = 'This version does not count any more';
export const CANNOT_TELL_STOP = 'Studio cannot tell if it was your answer that stopped it.';
export const CANNOT_TELL_ARRIVED = 'Studio cannot tell if your answer arrived.';
export const CANNOT_TELL = 'Studio cannot tell how it was answered.';
export const DETAILS_READING = 'The rest is being read';
export const DETAILS_UNREAD = 'The details could not be read';
export const READ_AGAIN = 'Read it again';
export const CHANGE_NOT_SHOWN = 'The change is in details that are not shown here.';
export const IS_PUBLIC_NOW = 'is public now.';
export const IS_PRIVATE_NOW = 'is private now.';
export const IS_NOT_KNOWN_NOW = 'is not in the list of projects any more.';
/** The same beside a change that is shown. */
export const MORE_NOT_SHOWN = 'Other details changed too. They are not shown here.';
export const GO_ON = 'Go on with the new state';

/** What is said in other words of a waiting rule, of an approved one, in the question about public projects, and of a question. */
export const OF_WAITING = {
  READING_AGAIN: 'The rule is being read again',
  IT_CHANGED: 'This rule has changed',
  SIGN_IN_FIRST: 'Sign in again before you answer.',
  NO_ANSWER_MODAL: 'You can read this rule, but you cannot answer it until Kiblet runs again.',
  GONE: 'This rule no longer waits for you',
  IT_CHANGED_MORE: 'This is the new state. Read it before you answer.',
  STATE_NOT_KNOWN: 'Studio does not know the state of this rule, so you cannot answer it here:',
  TEXT_MISSING: 'Studio cannot show a rule that your yes touches, so you cannot approve this one',
  PREVIEW_READING: 'What the public project gets is being read',
  PREVIEW_UNREAD: 'What the public project gets could not be read, so you cannot approve this rule yet',
  PREVIEW_UNREAD_ONLY: 'What the public project gets could not be read',
  PREVIEW_MISSING: 'What the public project gets is not here yet',
};
export const OF_APPROVED: typeof OF_WAITING = {
  ...OF_WAITING,
  SIGN_IN_FIRST: 'Sign in again before you change something.',
  NO_ANSWER_MODAL: 'You can read this rule, but you cannot change anything until Kiblet runs again.',
  GONE: 'This rule does not count any more',
  IT_CHANGED_MORE: 'This is the new state. Read it before you go on.',
  STATE_NOT_KNOWN: 'Studio does not know the state of this rule, so you cannot change anything here:',
  TEXT_MISSING: 'Studio cannot show the version that waits for you, so you cannot stop this rule now',
};
export const OF_PUBLIC: typeof OF_WAITING = {
  ...OF_APPROVED,
  PREVIEW_READING: 'What public projects get is being read',
  PREVIEW_UNREAD: 'What public projects get could not be read, so you cannot give it to them yet',
  PREVIEW_UNREAD_ONLY: 'What public projects get could not be read',
  PREVIEW_MISSING: 'What public projects get is not here yet',
};
export const OF_QUESTION: typeof OF_WAITING = {
  ...OF_WAITING,
  READING_AGAIN: 'The record is being read again',
  IT_CHANGED: 'This question has changed',
  NO_ANSWER_MODAL: 'You can read this question, but you cannot answer it until Kiblet runs again.',
  GONE: 'This question no longer waits for you',
};

// ---- how an answer went ----

export const PROOF = 'Studio asks for your password in its own window';
export const PROOF_MORE = 'Your answer waits until you are done there.';
export const NO_PROOF = 'Nothing was sent to your agents';
export const NO_PROOF_MORE = 'Your answer did not count.';
export const ANSWER_AGAIN = 'You can answer again.';
export const LOST = 'Studio does not know if your answer arrived';
export const LOST_MORE = 'Read the rule again to see if your answer counts.';
export const LOST_MORE_QUESTION = 'Read the question again to see if your answer counts.';
export const NOT_CHECKED = 'Checking it did not work.';
export const ALREADY_ANSWERED = 'This rule was already answered';
export const QUESTION_ANSWERED = 'This question was already answered';
export const YES_BY = 'Answered with yes by';
export const NO_BY = 'Answered with no by';
export const NEWER_VERSION = 'There is a newer version of this rule';
export const NEWER_VERSION_MORE = 'Your answer to the older one was not stored.';
export const RECORD_CHANGED = 'The decision record changed';
export const RECORD_CHANGED_MORE = 'Your answer was not stored.';
export const RULE_ENDED = 'This rule was stopped or replaced';
export const RULE_ENDED_MORE = 'Your answer was not stored. If you still want the rule, write it as a new one.';
export const REPLACED_ENDED = 'A rule that this one replaces does not count any more';
export const REPLACED_ENDED_MORE = 'So you cannot approve this one.';
export const REJECT_AND_WRITE = 'You can reject it and write it as a new rule.';
export const TOO_FEW_PLACES = 'This rule counts in fewer places than the rule it replaces';
export const TOO_FEW_PLACES_MORE = 'So you cannot approve it like this.';
export const CAN_REJECT = 'You can reject it.';
export const CAN_REJECT_OR_CHANGE = 'You can reject it, or change where it counts.';
export const NEEDS_OWN_YES = 'Public projects need a yes of their own for this rule';
export const CAN_APPROVE_WITHOUT = 'You can approve it without the public project. Studio asks you about public projects next.';
export const WAIT = 'Kiblet needs a short break';
export const TRY_AFTER = 'Try again in';
export const inSeconds = (count: number): string => (count === 1 ? '1 second' : `${count} seconds`);
export const inMinutes = (count: number): string => `${count} minutes`;
export const NOT_TAKEN = 'Kiblet did not take your answer';

// ---- the short message ----

/** When anything else is known of the rule: it says only what was stored. */
export const APPROVED_ONLY = 'Approved.';
export const APPROVED_FOR_PUBLIC = 'Approved for public projects.';
export const APPROVED_MESSAGE = 'Approved. Your agents get it from now on.';
export const NOT_PUBLIC_YET = 'Public projects do not get it yet. It can be given to them in the tab "Approved".';
export const NOT_YET_ONE = 'No project gets it yet, because the project is public. It can be given to it in the tab "Approved".';
export const APPROVED_NOT_PUBLIC = `Approved. ${NOT_PUBLIC_YET}`;
export const APPROVED_NOT_YET = `Approved. ${NOT_YET_ONE}`;
export const STOPPED_MESSAGE = 'Stopped. No project gets it any more.';
export const OPEN_RULE = 'Open this rule';
export const OPEN_QUESTION = 'Open this question';
export const ANSWERED_YES = 'Agents can now look this up as a decision.';
export const ANSWERED_NO = 'Left out. Agents do not see it as a decision.';
/** The answer was sent before this screen was there, so it is not known which one it was. */
export const ANSWER_STORED = 'Your answer was stored.';
export const REJECTED_MESSAGE = 'Rejected.';
export const CLOSE_MESSAGE = 'Close this message';

/** The name of the field with the text of the rule, as Kiblet gives it. */
export const TEXT_FIELD = 'text';
/** The fields of a rule in the warning about hidden characters; another name that Kiblet gives is shown as it is. */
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
  ['answer', 'who answered it'],
  ['publicApproval', 'who approved it for public projects'],
]);

// ---- a question about a decision record ----

export const QUESTION_TITLE = 'Is this decided?';
/** The same when it cannot be answered any more. */
export const QUESTION_TITLE_OVER = 'Question about a decision';
export const DECISION_RECORD = 'Decision record';
export const WHY_KIBLET_ASKS = 'Why Kiblet asks';
export const DOES_NOT_GUESS = 'These words leave it open if this is decided. Kiblet does not guess.';
export const DECISION = 'Decision';
export const RECORD_SAYS = 'The record says';
export const THE_RECORD = 'The record';
export const DECISIONS = 'Decisions in it';
export const REVISION = 'State of the file';
export const ASKS_SINCE = 'Asks since';
export const YES_MEANS = 'If you say yes, agents can look it up as a decision. It does not become a rule.';
export const ONLY_ONCE = 'You cannot change your answer here afterwards.';
export const EARLIER_TEXT = 'If you say yes, agents get this earlier text';
export const IS_DECIDED = 'Yes, it is decided';
export const LEAVE_OUT = 'No, leave it out';
export const RECORD_HIDDEN_HEADING = 'This record has a character you cannot see';
/** The fields of a question in the warning about hidden characters. */
export const QUESTION_FIELD_NAMES: ReadonlyMap<string, string> = new Map([
  ['title', 'the title'],
  ['text', 'the record'],
  ['earlierText', 'the earlier text'],
  ['reasons', 'why Kiblet asks'],
  ['file', 'the file'],
  ['revision', 'the state of the file'],
]);

// ---- the form ----

export const CHANGE_RULE = 'Change the rule';
export const COUNTS_AT_ONCE = 'You write it, so it counts as soon as you save it.';
export const PROPOSAL_GOES = 'Your version is saved and approved. The proposal goes away.';
export const CURRENT_COUNTS = 'The current version counts until you save this one.';
/** The first line wherever something else decides what comes next. */
export const STILL_HERE = 'What is in the form is still here.';
/** The screen was not there when it was saved. */
export const NOT_HERE = 'Studio does not have what you wrote.';
export const OPEN_AGAIN = 'To change the rule, close this and open the rule again.';

export const RULE_LABEL = 'The rule';
export const RULE_HELP = 'One thing an agent must do or must not do.';
export const WHY_HELP = 'Agents get this too.';
export const ONE_PROJECT = 'One project';
export const PROJECT = 'Project';
export const IS_PUBLIC = '(public)';
export const NOT_IN_LIST = '(not in the list any more)';
export const ONLY_FOR_SOME = 'Only for some work or files';
export const KINDS_LABEL = 'Kinds of work';
export const ONE_ON_EACH_LINE = 'One on each line.';
export const FILES_LABEL = 'Files or folders';
export const UNFIT_KINDS = 'This project does not have this kind of work:';
export const UNFIT_KINDS_MORE = 'Switch it off, or choose another project.';
export const HAS_RETURN = 'This text has a carriage return, an old sign for a new line. It goes away when you change the text.';

export const SAVE = 'Save and approve';
export const SAVE_ANYWAY = 'Save it anyway';
export const SAVE_WITHOUT = 'Save without the public project';
export const CHECK_SAVE = 'Check if it was saved';
export const CANCEL = 'Cancel';
export const LOOK_FIRST = 'Look at this before you save.';

export const SAVING_ENDS = 'Saving ends these rules';
export const BOTH_COUNT_SAVED = 'That rule stays when you save, so both would count.';
export const ASKED_AFTER_SAVING = 'Studio asks you about public projects after you save.';
export const LOSES_BY_SAVING = 'Public projects lose a rule by saving';
export const ONLY_OWN_GETS_SAVED = 'Only the project of this rule gets the new one when you save. The others lose the old one.';

export const SAVE_ON_ITS_WAY = 'Your rule is on its way';
export const SAVE_PROOF_MORE = 'Your rule waits until you are done there.';
export const NOT_SAVED = 'The rule was not saved.';
export const SAVE_AGAIN = 'You can save it again.';
export const SAVE_LOST = 'Studio does not know if the rule was saved';
export const SAVE_LOST_MORE = 'Check it before you go on.';
export const SAVE_CHECKING = 'Studio is checking if the rule was saved';
export const SAVE_NOT_TAKEN = 'Kiblet did not take the rule';
export const SEE_FIELDS = 'The form says what is wrong.';
export const CAN_WRITE_NEW = 'You can write it as a new rule.';
export const CHANGE_PLACES = 'Change where it counts, then save it again.';
export const CAN_SAVE_WITHOUT = 'You can save it without the public project. Studio asks you about public projects next.';
export const SIGN_IN_TO_SAVE = 'Sign in again before you save.';
export const NO_ANSWER_FORM = 'You cannot save until Kiblet runs again. What is in the form stays.';
export const NEW_STATE_FORM = 'This is the new state. Read it before you save.';
export const NONE_COUNTS = 'No version of this rule counts now.';
export const PROJECT_RENAMED = 'The project has another name now.';
export const KINDS_CHANGED = 'The kinds of work of the project have changed.';
export const COUNTS_NOW = 'The version that counts now';
export const PROPOSAL_NOW = 'The proposal now';
export const STATE_NOT_KNOWN_FORM = 'Studio does not know the state of this rule, so you cannot change it here:';
export const TEXT_MISSING_FORM = 'Studio cannot show a rule that this one touches, so you cannot save now';

/** What is wrong with a field. A problem that is not here gets the general sentence. */
export const FIELD_PROBLEMS: ReadonlyMap<string, string> = new Map([
  ['empty', 'Write something here.'],
  ['too-long', 'This is too long.'],
  ['too-many', 'These are too many.'],
  ['character', 'Kiblet does not take a character in this.'],
  ['path', 'This is not a file or folder in the project.'],
  ['kinds', 'The project does not have this kind of work.'],
  ['too-long-in-total', 'All parts of the rule together are too long.'],
  ['nothing-new', 'Nothing here is different from the version that counts now.'],
]);
export const FIELD_PROBLEM = 'Kiblet does not take this.';
export const EMPTY_FIELDS: ReadonlyMap<string, string> = new Map([
  ['text', 'Write the rule.'],
  ['reason', 'Write why.'],
]);
