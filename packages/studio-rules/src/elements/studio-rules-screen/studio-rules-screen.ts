// The Rules screens: a mosaic with one modal per rule. No I/O: the host sets `status` and `view`. Not self-registering:
// `src/index.ts` defines the tag once.
import '@ocelle/elements/ocelle-button.js';
import '@ocelle/elements/ocelle-dialog.js';
import '@ocelle/elements/ocelle-page-header.js';
import { LitElement, css, html, nothing } from 'lit';
import type { PropertyValues, TemplateResult } from 'lit';
import { property } from 'lit/decorators.js';
import * as words from '../../defaults/words.ts';
import type { Item } from '../../logic/differences.ts';
import { offers } from '../../logic/offers.ts';
import { step } from '../../logic/session.ts';
import { createSession } from '../../logic/state.ts';
import type { ScreenSession, SessionEvent, Step } from '../../logic/state.ts';
import type { FocusTarget, RulesIntent, RulesStatus, RulesView } from '../../types.ts';
import { copyExactText, exactTextStyles } from './exact-text.ts';
import { mosaicLayoutStyles } from './mosaic-layout.ts';
import { mosaic } from './mosaic-parts.ts';
import type { ModalParts } from './answer-parts.ts';
import { modalStyles } from './content-parts.ts';
import { formModal, formStyles } from './form-parts.ts';
import { proposalModal } from './proposal-parts.ts';
import { publicModal } from './public-parts.ts';
import { questionModal } from './question-parts.ts';
import { ruleModal } from './rule-parts.ts';
import { screenState, stateStyles } from './state-parts.ts';
import type { Announce } from './state-parts.ts';

/**
 * The Rules screens: waiting rules, approved rules and questions, each with one modal.
 *
 * @screen
 * @element studio-rules-screen
 * @tagname studio-rules-screen
 * @fires {CustomEvent<OpenItemDetail>} studio-rules-open-item - The person opens an item or reads it again.
 * @fires {CustomEvent<RuleApproveDetail>} studio-rule-approve - The person approves a waiting rule.
 * @fires {CustomEvent<RuleVersionDetail>} studio-rule-reject - The person confirms a rejection.
 * @fires {CustomEvent<RuleVersionDetail>} studio-rule-stop - The person confirms that an approved rule is stopped.
 * @fires {CustomEvent<RuleVersionDetail>} studio-rule-read-public-preview - The person asks what public projects would get.
 * @fires {CustomEvent<RuleGiveToPublicDetail>} studio-rule-give-to-public - The person gives an approved rule to public projects.
 * @fires {CustomEvent<QuestionAnswerDetail>} studio-question-answer - The person answers a question about a decision record.
 * @fires {CustomEvent<RuleSaveDetail>} studio-rule-save - The person saves a rule that they wrote or changed.
 * @fires {CustomEvent<RuleCheckSaveDetail>} studio-rule-check-save - "Check if it was saved".
 * @fires {CustomEvent<NoDetail>} studio-rules-retry - "Try again".
 * @fires {CustomEvent<NoDetail>} studio-rules-check-address - "Check the address".
 * @fires {CustomEvent<NoDetail>} studio-rules-sign-in - "Sign in again".
 */
export class StudioRulesScreen extends LitElement {
  static override styles = [
    css`
      :host {
        display: block;
      }
      [data-page] {
        display: grid;
        gap: var(--ocelle-space-4);
      }
      /* As far from the edge as the text of the page header. */
      [data-content] {
        padding-inline: var(--ocelle-space-6);
      }
    `,
    exactTextStyles,
    stateStyles,
    mosaicLayoutStyles,
    modalStyles,
    formStyles,
  ];

  /** The state of the whole screen. */
  @property({ reflect: true })
  status: RulesStatus = 'loading';

  /** All data of the screen; the last one stays when `status` leaves `ready`. */
  @property({ attribute: false })
  view: RulesView | null = null;

  #session: ScreenSession = createSession();
  /** The last session with an open modal: the dialog keeps its content while it closes. */
  #inDialog: ScreenSession | null = null;
  /** The states outside of the modal that are still there and were announced, and where. */
  #told = new Map<string, 'here' | 'in the modal'>();
  /** What had the focus before this update. */
  #had: Element | null = null;
  /** Where the focus goes after this update, if the control that had it is gone. */
  #focus: FocusTarget | null = null;
  /** Another form opened: its buttons can be the same elements, but the focus moves. */
  #isOtherForm = false;
  /** Where the focus goes when the dialog has closed. */
  #afterDialog: FocusTarget | null = null;

  protected override createRenderRoot(): ShadowRoot {
    const root = super.createRenderRoot() as ShadowRoot;
    root.addEventListener('copy', (event) => copyExactText(event as ClipboardEvent, root));
    // The second click of a double click does nothing: what is under the pointer now, such as "Approve" after "Go on with
    // the new state", was not there when the person began to press. A kind of work follows every click: it stays where it is.
    const isToggle = (each: EventTarget): boolean => each instanceof HTMLElement && each.dataset['kindToggle'] !== undefined;
    root.addEventListener('click', (event) => (event as MouseEvent).detail > 1 && !event.composedPath().some(isToggle) && event.stopPropagation(), { capture: true });
    // Enter that is held presses a button once.
    root.addEventListener('keydown', (event) => {
      const { key, repeat } = event as KeyboardEvent;
      if (repeat && key === 'Enter' && event.composedPath()[0] instanceof HTMLButtonElement) event.preventDefault();
    });
    // The browser scrolls only the button inside of a tile into view. With the keyboard the whole tile comes into view; the
    // pointer is on it already, and nothing may move under it.
    root.addEventListener('focusin', ({ target }) => {
      if (target instanceof HTMLElement && target.localName === 'ocelle-action-row' && target.shadowRoot?.activeElement?.matches(':focus-visible')) target.scrollIntoView({ block: 'nearest' });
    });
    return root;
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    if (changed.has('status') || changed.has('view')) this.#take(step(this.#session, { is: 'data', focused: this.#focusedTile() }, this.#data));
    this.#had = (this.renderRoot as ShadowRoot | undefined)?.activeElement ?? null;
  }

  get #data(): { status: RulesStatus; view: RulesView | null } {
    return { status: this.status, view: this.view };
  }

  #act = (event: SessionEvent): void => {
    const next = step(this.#session, event, this.#data);
    this.#take(next);
    this.requestUpdate();
    if (next.intent !== null) this.#send(next.intent);
  };

  #take({ session, focus }: Step): void {
    const before = this.#session.modal;
    const isClosing = before !== null && session.modal === null;
    this.#session = session;
    if (session.modal?.is === 'form' && !(before?.is === 'form' && before.rule === session.modal.rule)) this.#isOtherForm = true;
    if (session.modal !== null) {
      this.#inDialog = session;
      this.#afterDialog = null;
    }
    if (isClosing || (session.modal === null && this.#inDialog !== null)) this.#afterDialog = focus ?? this.#afterDialog;
    else this.#focus = focus ?? this.#focus;
  }

  /** One branch for each intent: the manifest check reads the names here. */
  #send({ name, detail }: RulesIntent): void {
    const options = { detail, bubbles: true, composed: true };
    switch (name) {
      case 'studio-rules-open-item':
        this.dispatchEvent(new CustomEvent('studio-rules-open-item', options));
        break;
      case 'studio-rule-approve':
        this.dispatchEvent(new CustomEvent('studio-rule-approve', options));
        break;
      case 'studio-rule-reject':
        this.dispatchEvent(new CustomEvent('studio-rule-reject', options));
        break;
      case 'studio-rule-stop':
        this.dispatchEvent(new CustomEvent('studio-rule-stop', options));
        break;
      case 'studio-rule-read-public-preview':
        this.dispatchEvent(new CustomEvent('studio-rule-read-public-preview', options));
        break;
      case 'studio-rule-give-to-public':
        this.dispatchEvent(new CustomEvent('studio-rule-give-to-public', options));
        break;
      case 'studio-question-answer':
        this.dispatchEvent(new CustomEvent('studio-question-answer', options));
        break;
      case 'studio-rule-save':
        this.dispatchEvent(new CustomEvent('studio-rule-save', options));
        break;
      case 'studio-rule-check-save':
        this.dispatchEvent(new CustomEvent('studio-rule-check-save', options));
        break;
      case 'studio-rules-retry':
        this.dispatchEvent(new CustomEvent('studio-rules-retry', options));
        break;
      case 'studio-rules-check-address':
        this.dispatchEvent(new CustomEvent('studio-rules-check-address', options));
        break;
      case 'studio-rules-sign-in':
        this.dispatchEvent(new CustomEvent('studio-rules-sign-in', options));
        break;
    }
  }

  /** The tile that has the focus, or gets it when the dialog has closed. */
  #focusedTile(): Item | null {
    const target = this.#afterDialog;
    if (this.#inDialog !== null && target?.is === 'tile' && target.subject.kind !== 'form') return target.subject;
    const row = (this.renderRoot as ShadowRoot | undefined)?.activeElement?.closest<HTMLElement>('ocelle-action-row');
    const id = row?.getAttribute('row-id');
    return id == null ? null : { kind: row?.dataset['kind'] as Item['kind'], id };
  }

  protected override updated(): void {
    const target = this.#focus;
    const isOtherForm = this.#isOtherForm;
    this.#focus = null;
    this.#isOtherForm = false;
    if (this.#inDialog !== null && this.#session.modal === null) return;
    const had = this.#had;
    // A field or a kind is named: the button that was pressed can still be there.
    if (target !== null && (isOtherForm || target.is === 'field' || target.is === 'kind')) return this.#moveTo(target);
    // The library takes the focus from a control that is locked only after this.
    const isLocked = had !== null && 'disabled' in had && had.disabled === true;
    if (had === null || (!isLocked && had.isConnected && had.checkVisibility() && had.matches(':focus-within, :focus'))) return;
    // Behind a modal nothing can have the focus.
    this.#moveTo(target ?? { is: this.#session.modal === null ? 'selected-tab' : 'start-line' });
  }

  #find(target: FocusTarget): HTMLElement | null {
    const root = this.renderRoot;
    const inDialog = this.#session.modal !== null ? 'ocelle-dialog ' : '';
    if (target.is === 'start-line') return root.querySelector(`${inDialog}[data-start]`);
    if (target.is === 'tile') {
      const { kind, id } = target.subject as Item;
      return [...root.querySelectorAll<HTMLElement>('ocelle-action-row')].find((row) => row.dataset['kind'] === kind && row.getAttribute('row-id') === id) ?? null;
    }
    if (target.is === 'add-rule') return root.querySelector('[data-add]');
    if (target.is === 'field') return [...root.querySelectorAll<HTMLElement>('ocelle-dialog [data-field]')].find((each) => each.dataset['field'] === target.field) ?? null;
    if (target.is === 'kind') return [...root.querySelectorAll<HTMLElement>('ocelle-dialog [data-kind-toggle]')].find((each) => each.dataset['kindToggle'] === target.kind) ?? null;
    if (target.is === 'action') return root.querySelector(`[data-action="${target.action}"]`);
    return root.querySelector('ocelle-tab[aria-selected="true"]');
  }

  #moveTo(target: FocusTarget): void {
    const element = this.#find(target) ?? this.#find({ is: 'selected-tab' }) ?? this.#find({ is: 'start-line' });
    // A new library element shows its content only after its own first update; before that nothing in it can have the focus.
    const owner = element?.closest<LitElement>('ocelle-notice, ocelle-tabs, ocelle-action-row, ocelle-button, ocelle-form-textarea, ocelle-form-select, ocelle-pill-tag');
    void Promise.resolve(owner?.updateComplete).then(() => element?.focus());
  }

  #dialogClosed = async (event: Event): Promise<void> => {
    if (event.target !== event.currentTarget || this.#session.modal !== null) return;
    this.#inDialog = null;
    this.requestUpdate();
    await this.updateComplete;
    const target = this.#afterDialog;
    this.#afterDialog = null;
    if (target !== null) this.#moveTo(target);
  };

  /**
   * For one render: a state behind a modal is announced when the modal has closed, unless the modal said it. One that is
   * not there any more is forgotten, so it is announced when it comes again.
   */
  #announcer(): Announce {
    const before = this.#told;
    const told = new Map<string, 'here' | 'in the modal'>();
    this.#told = told;
    const row = offers(this.#session)?.row;
    // What the modal says of the whole screen: row 2 can also come from a result, while the screen is in another state.
    const isSaid = row === 3 || (row === 2 && this.status === 'signed-out');
    return (state) => {
      const where = before.get(state) ?? (row === undefined ? 'here' : isSaid ? 'in the modal' : null);
      if (where !== null) told.set(state, where);
      return where === 'here';
    };
  }

  #modal(session: ScreenSession, view: RulesView): ModalParts | null {
    const { modal } = session;
    if (modal?.is === 'public') return publicModal(session, view, this.#act);
    if (modal?.is === 'form') return formModal(session, view, this.#act);
    if (modal?.is === 'item' && modal.kind === 'question') return questionModal(session, view, this.#act);
    return modal?.is === 'item' && modal.kind === 'rule' ? ruleModal(session, view, this.#act) : proposalModal(session, view, this.#act);
  }

  protected override render(): TemplateResult {
    const { status, view } = this;
    const isMosaic = status === 'ready' && view !== null;
    const isReading = !isMosaic && (status === 'ready' || status === 'loading');
    const shown = this.#session.modal !== null ? this.#session : this.#inDialog;
    const modal = shown === null || view === null ? null : this.#modal(shown, view);
    return html`<div data-page>
        <ocelle-page-header><h1 slot="heading">${words.PAGE_TITLE}</h1>${isReading ? nothing : html`<p slot="description">${words.PAGE_DESCRIPTION}</p>`}${isMosaic
          ? html`<ocelle-button slot="actions" data-add @ocelle-button-activate=${() => this.#act({ is: 'open-form', how: 'new' })}>${words.ADD_RULE}</ocelle-button>`
          : nothing}</ocelle-page-header>
        <div data-content>${isMosaic ? mosaic(this.#session, view, this.#act, this.#announcer()) : screenState(status, view, this.#act, this.#announcer())}</div>
      </div>
      ${modal === null
        ? nothing
        : html`<ocelle-dialog
            ?open=${this.#session.modal !== null}
            label=${modal.label}
            close-label=${words.CLOSE}
            @ocelle-dialog-close-request=${(event: Event) => {
              event.preventDefault();
              this.#act({ is: 'close' });
            }}
            @ocelle-dialog-close=${this.#dialogClosed}
            >${modal.body}${modal.footer}</ocelle-dialog
          >`}`;
  }
}
