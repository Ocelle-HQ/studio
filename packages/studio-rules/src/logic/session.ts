// The behaviour of the screen as one pure function (specs/030 plan D2, data-model.md "Session"): `step` takes the state,
// an event and the data, and gives the next state, at most one intent and where the focus goes. The rules that protect a
// yes are here. No browser is needed.
import type { FocusTarget, ItemKind, Result, RulesIntent, RulesStatus, RulesView, Sent, Session } from '../types.ts';
import type { Item } from './differences.ts';

/** What the host supplies. */
export interface ScreenData {
  status: RulesStatus;
  view: RulesView | null;
}

/** What a person can press. Tiles, tabs and closing are events of their own. */
export type Action =
  | 'approve'
  | 'reject'
  | 'confirm-reject'
  | 'back'
  | 'go-on'
  | 'read-again'
  | 'retry'
  | 'check-address'
  | 'sign-in'
  | 'see-rules'
  | 'close-message';

export type SessionEvent =
  /** `status` or `view` has a new value. `focused`: the tile that has the focus, or gets it when the dialog has closed. */
  | { is: 'data'; focused?: Item | null }
  | { is: 'choose-tab'; tab: Session['tab'] }
  | { is: 'open-item'; kind: ItemKind; id: string }
  | { is: 'press'; action: Action }
  /** Escape or the close button of the modal. */
  | { is: 'close' };

interface Tile extends Item {
  rule: string | null;
}

/** The session with what the function needs from one step to the next. */
export interface ScreenSession extends Session {
  /** The status that is on the screen; null before the first data. */
  status: RulesStatus | null;
  standing: Record<string, Sent & { result: Result; signedInAgain?: boolean }>;
  /** The tiles of the chosen tab, in the order on the page. */
  tiles: Tile[];
  /** The tiles when the tile of the open item was last among them. */
  around: Tile[];
  /** The number of the details that were shown when the open item left its list; null while it is in the list. */
  left: number | null;
}

export interface Step {
  session: ScreenSession;
  intent: RulesIntent | null;
  /** Where the focus goes when the control that has it goes away, or when the modal closes. */
  focus: FocusTarget | null;
}

/** What the open modal shows and offers: the row of the table in data-model.md. Closing is always offered. */
export interface Offer {
  row: number;
  actions: Action[];
}

export function createSession(): ScreenSession {
  return {
    tab: 'proposals',
    modal: null,
    shown: null,
    agreed: null,
    standing: {},
    waitingFor: {},
    handled: {},
    drafts: {},
    messages: [],
    later: [],
    opener: null,
    status: null,
    tiles: [],
    around: [],
    left: null,
  };
}

/** What the open modal shows and offers; null without the modal of an item. */
export const offers: (session: ScreenSession) => Offer | null = () => null;

export const step: (session: ScreenSession, event: SessionEvent, data: ScreenData) => Step = (session) => ({ session, intent: null, focus: null });
