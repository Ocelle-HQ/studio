// The External tools screen (029 contracts/external-tools-screen.md; research R7, R8; FR-013 to FR-019, FR-022,
// FR-023, FR-025, FR-037, FR-038, FR-041). Data in through properties, 030 intents out as bubbling, composed events;
// no I/O and no event name of its own. Its decisions are the pure row model (`external-tools-row.ts`) and copy table
// (`external-tools-copy.ts`): this element keeps the per-row editing state, renders, and dispatches what `intentDetail`
// returns, with the literal intent names the manifest gate requires. Every `ocelle-*` event is stopped at the render
// root, so only the intents leave it. Built on Ocelle elements; it imports, for registration, exactly the ones it
// renders. Self-registering under its tag (guarded), so a test or story that imports the module can create it.
import { LitElement, css, html, nothing } from 'lit';
import type { PropertyValues, TemplateResult } from 'lit';
import { property, state } from 'lit/decorators.js';
import { live } from 'lit/directives/live.js';
import '@ocelle/elements/ocelle-button.js';
import '@ocelle/elements/ocelle-disclosure.js';
import '@ocelle/elements/ocelle-empty-state.js';
import '@ocelle/elements/ocelle-fact.js';
import '@ocelle/elements/ocelle-facts.js';
import '@ocelle/elements/ocelle-form-input.js';
import '@ocelle/elements/ocelle-link.js';
import '@ocelle/elements/ocelle-metric.js';
import '@ocelle/elements/ocelle-notice.js';
import '@ocelle/elements/ocelle-pill-tag.js';
import '@ocelle/elements/ocelle-segmented-choice.js';
import '@ocelle/elements/ocelle-status-indicator.js';
import { SOURCE_KINDS, TOOL_IDS, emptyCapabilitySet, inventoryTotals } from '../../contract/settings/index.js';
import type { CapabilitySet, ToolId, ToolInventory, ToolObservation } from '../../contract/settings/index.js';
import {
  EMPTY_TEXT,
  LOADING_TEXT,
  SCOPE_STATEMENT,
  announcementText,
  failureText,
  filesOnlyText,
  impactText,
  lastScanText,
  roleText,
  savedText,
  scanLabel,
  sourceText,
  statusKey,
  statusLabel,
  toolName,
  totalsText,
} from '../../logic/external-tools-copy.js';
import type { StatusKey } from '../../logic/external-tools-copy.js';
import {
  applyExpand,
  applySubmittable,
  chooseMode,
  controlFlags,
  createRow,
  editDraft,
  intentDetail,
  issueBrowse,
  issueTest,
  offeredControls,
  reactToRowState,
  rescanFlags,
  rescanOffered,
  seedRow,
  testSubmittable,
  testedOk,
  toggleExpanded,
  unspoken,
} from '../../logic/external-tools-row.js';
import type { ControlFlags, ElementRow, FocusTarget, OfferedControls, RowControl, RowMode } from '../../logic/external-tools-row.js';
import type { Announcement, RowState, SavedLocations, ScreenNotice } from '../../logic/external-tools-types.js';
import { visuallyHidden } from '../../visually-hidden.js';

export type {
  StudioOpenDiagnosticsDetail,
  StudioSettingsPatchDetail,
  StudioToolBrowseDetail,
  StudioToolTestDetail,
  StudioToolsRescanDetail,
} from '../../logic/external-tools-row.js';

/** The view state of the External tools screen (FR-035). */
export type ExternalToolsScreenStatus = 'loading' | 'error' | 'empty' | 'ready';

const [AUTOMATIC, CUSTOM] = SOURCE_KINDS;

/** Every `ocelle-*` event an element this screen renders can dispatch; each is stopped at the render root. */
const OCELLE_EVENTS = [
  'ocelle-button-activate',
  'ocelle-disclosure-toggle',
  'ocelle-form-input-change',
  'ocelle-segmented-choice-change',
  'ocelle-link-activate',
  'ocelle-pill-tag-activate',
] as const;


/** The initial row state (data-model "RowState"). */
const EMPTY_ROW: RowState = { pending: null, pendingCandidate: null, test: null, browsed: null, failure: null, applied: 0, resetToAutomatic: 0 };

const emptyRows = (): Readonly<Record<ToolId, RowState>> => Object.fromEntries(TOOL_IDS.map((tool) => [tool, EMPTY_ROW])) as Record<ToolId, RowState>;

/** The tone of each status key: the colour beside the status text (FR-015: text as well as colour). */
const TONES: Readonly<Record<StatusKey, 'info' | 'success' | 'warning' | 'danger' | 'neutral'>> = {
  'permission-denied': 'danger',
  incompatible: 'warning',
  'unavailable-required': 'danger',
  'unavailable-optional': 'warning',
  pending: 'info',
  untested: 'neutral',
  available: 'success',
};

const order = (tool: ToolId): number => TOOL_IDS.indexOf(tool);

/**
 * The External tools screen of Settings: one expandable row per tool of the inventory, with its status, impact and,
 * on a host that allows it, the custom path editing of the expanded row (Automatic or Custom, a draft, Browse, Test
 * connection, Apply, Reset to automatic), and Rescan. No I/O; read-only where the capabilities offer nothing.
 *
 * @screen
 * @element studio-external-tools-screen
 * @tagname studio-external-tools-screen
 *
 * @fires {CustomEvent<StudioToolTestDetail>} studio-tool-test - Test connection: the automatic candidate, or the draft as typed in Custom mode
 * @fires {CustomEvent<StudioToolBrowseDetail>} studio-tool-browse - Browse for the row's tool
 * @fires {CustomEvent<StudioSettingsPatchDetail>} studio-settings-patch - Apply (sets the device-scope `tools.<tool>.customLocation` to the tested draft) or Reset to automatic (resets it)
 * @fires {CustomEvent<StudioToolsRescanDetail>} studio-tools-rescan - Rescan, offered with `tools.scan`
 * @fires {CustomEvent<StudioOpenDiagnosticsDetail>} studio-open-diagnostics - The row's Diagnostics link, rendered only while the Diagnostics section is offered
 */
export class StudioExternalToolsScreen extends LitElement {
  static override styles = css`
    :host {
      display: block;
      min-width: 0;
    }
    section,
    [data-summary],
    [data-editing] {
      display: flex;
      flex-direction: column;
      gap: var(--sk-space-3);
    }
    [data-totals],
    [data-actions],
    [data-row-head] {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--sk-space-2);
    }
    h1,
    h2,
    p {
      margin: 0;
    }
    [data-live] {
      ${visuallyHidden}
    }
  `;

  /** The view state (FR-035). */
  @property({ reflect: true })
  status: ExternalToolsScreenStatus = 'loading';

  /** The accepted inventory; its rows, in known-tool order, are the screen's rows (FR-014). */
  @property({ attribute: false })
  inventory: ToolInventory | null = null;

  /** The saved custom location per tool, or `'unknown'` without an accepted snapshot. */
  @property({ attribute: false })
  saved: SavedLocations = 'unknown';

  /** The resolved capabilities; with `offerAction` they decide which controls render (FR-018). */
  @property({ attribute: false })
  capabilities: CapabilitySet = emptyCapabilitySet();

  /** Each tool's row state from the shell. */
  @property({ attribute: false })
  rows: Readonly<Record<ToolId, RowState>> = emptyRows();

  /** A rescan is pending (FR-021). */
  @property({ type: Boolean, attribute: 'rescan-pending' })
  rescanPending = false;

  /** A device-scope patch is pending (FR-040). */
  @property({ type: Boolean, attribute: 'patch-pending' })
  patchPending = false;

  /** The screen-level failure (FR-038); the error state's text when `status` is `error`. */
  @property({ attribute: false })
  notice: ScreenNotice | null = null;

  /** The route's tool (FR-041), applied on each new `expandSeq`. */
  @property({ attribute: false })
  expandTool: ToolId | null = null;

  /** Increments each time `expandTool` must be applied. */
  @property({ type: Number, attribute: 'expand-seq' })
  expandSeq = 0;

  /** The Diagnostics section is offered (FR-016). */
  @property({ type: Boolean, attribute: 'diagnostics-link' })
  diagnosticsLink = false;

  /** The visit's announcements, spoken in `seq` order, each once, through the one polite live region (FR-022). */
  @property({ attribute: false })
  announcements: readonly Announcement[] = [];

  // Element-internal state (data-model "Element-internal row state"): the expanded row and each row's editing state.
  @state() private expanded: ToolId | null = null;
  @state() private editing: Partial<Record<ToolId, ElementRow>> = {};
  @state() private liveText = '';
  private lastExpandSeq = 0;
  private lastSpokenSeq = 0;
  private speech: string[] = [];
  private speaking: number | null = null;
  private focusAfter: { tool: ToolId; target: FocusTarget } | null = null;

  constructor() {
    super();
    const stop = (event: Event): void => event.stopPropagation();
    // The render root exists after createRenderRoot; listen on it once it is attached.
    this.addController({
      hostConnected: () => {
        for (const name of OCELLE_EVENTS) this.renderRoot.addEventListener(name, stop);
      },
      hostDisconnected: () => {
        for (const name of OCELLE_EVENTS) this.renderRoot.removeEventListener(name, stop);
      },
    });
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    if (this.speaking !== null) cancelAnimationFrame(this.speaking);
    this.speaking = null;
    this.speech = [];
  }

  private rowOf(tool: ToolId): ElementRow {
    return this.editing[tool] ?? createRow();
  }

  private setRow(tool: ToolId, row: ElementRow): void {
    if (this.editing[tool] !== row) this.editing = { ...this.editing, [tool]: row };
  }

  /** Expands `tool` (or none); a row's first expansion seeds its mode from the snapshot (FR-018). */
  private expand(tool: ToolId | null): void {
    this.expanded = tool;
    if (tool !== null) this.setRow(tool, seedRow(this.rowOf(tool), this.saved, tool));
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    // The route's tool first, so a data-seeded row state below meets a seeded row.
    if (changed.has('expandSeq') || changed.has('expandTool') || changed.has('inventory')) {
      const next = applyExpand({ expanded: this.expanded, lastExpandSeq: this.lastExpandSeq }, { expandTool: this.expandTool, expandSeq: this.expandSeq, inventory: this.inventory });
      this.lastExpandSeq = next.lastExpandSeq;
      if (next.expanded !== this.expanded) this.expand(next.expanded);
    }
    if (changed.has('rows')) {
      const previous = changed.get('rows') ?? emptyRows();
      for (const tool of TOOL_IDS) {
        const reaction = reactToRowState(this.rowOf(tool), previous[tool] ?? EMPTY_ROW, this.rows[tool] ?? EMPTY_ROW);
        this.setRow(tool, reaction.row);
        if (reaction.focus !== null) this.focusAfter = { tool, target: reaction.focus };
      }
    }
    if (changed.has('announcements')) this.queueSpeech();
  }

  protected override updated(): void {
    const focus = this.focusAfter;
    this.focusAfter = null;
    if (focus === null) return;
    const row = this.rowElement(focus.tool);
    if (focus.target === 'field') row?.querySelector<HTMLElement>('[data-control="draft"]')?.focus();
    // The mode choice: its Automatic segment, which a successful reset has just pressed.
    if (focus.target === 'mode') row?.querySelector<HTMLElement>(`[data-control="mode"] ocelle-segment[value="${AUTOMATIC}"]`)?.focus();
    // A cancelled browse (`browse`): focus stays on Browse, which kept it while busy.
  }

  // ---- speaking (FR-022): one polite live region, cleared before each text ----

  private queueSpeech(): void {
    for (const announcement of unspoken(this.announcements, this.lastSpokenSeq)) {
      this.lastSpokenSeq = announcement.seq;
      const text = announcementText(announcement);
      if (text !== null) this.speech.push(text);
    }
    this.speakNext();
  }

  private speakNext(): void {
    if (this.speaking !== null) return;
    const text = this.speech.shift();
    if (text === undefined) return;
    // Cleared for one frame, then the text, then one more frame before the next: each text is a change of the live
    // region, two identical results included. Frames, not timers (NFR-005).
    this.liveText = '';
    this.speaking = requestAnimationFrame(() => {
      this.liveText = text;
      this.speaking = requestAnimationFrame(() => {
        this.speaking = null;
        this.speakNext();
      });
    });
  }

  // ---- user actions ----

  private rowElement(tool: ToolId): HTMLElement | null {
    return this.renderRoot.querySelector<HTMLElement>(`ocelle-disclosure[data-tool="${tool}"]`);
  }

  /** The row with the draft field's current value (Test and Apply read the field, research R7 "Edits"). */
  private currentRow(tool: ToolId): ElementRow {
    const row = this.rowOf(tool);
    const field = this.rowElement(tool)?.querySelector<HTMLElement & { value?: string }>('[data-control="draft"]');
    const value = field?.value;
    if (row.mode !== CUSTOM || value === undefined || value === row.draft) return row;
    const edited = editDraft(row, value);
    this.setRow(tool, edited);
    return edited;
  }

  private onToggle(tool: ToolId, event: CustomEvent<{ open: boolean }>): void {
    const next = toggleExpanded(this.expanded, tool, event.detail.open === true);
    if (next !== this.expanded) this.expand(next);
  }

  private onDraft(tool: ToolId, event: Event): void {
    const value = (event.currentTarget as HTMLElement & { value?: string }).value ?? '';
    const row = this.rowOf(tool);
    if (event.type === 'input' || value !== row.draft) this.setRow(tool, editDraft(row, value));
  }

  private onMode(tool: ToolId, event: CustomEvent<{ value: string }>): void {
    const value = event.detail.value;
    const mode: RowMode | null = value === AUTOMATIC ? AUTOMATIC : value === CUSTOM ? CUSTOM : null;
    if (mode !== null) this.setRow(tool, chooseMode(this.rowOf(tool), mode));
  }

  private activate(tool: ToolId, control: RowControl): void {
    const row = this.currentRow(tool);
    const state = this.rows[tool] ?? EMPTY_ROW;
    const mode = row.mode ?? AUTOMATIC;
    switch (control) {
      case 'test':
        if (!testSubmittable(row, state)) return;
        this.setRow(tool, issueTest(row));
        this.dispatchEvent(new CustomEvent('studio-tool-test', { detail: intentDetail('test', tool, mode, row.draft), bubbles: true, composed: true }));
        return;
      case 'browse':
        if (controlFlags('browse', row, state, this.patchPending).busy) return;
        this.setRow(tool, issueBrowse(row));
        this.dispatchEvent(new CustomEvent('studio-tool-browse', { detail: intentDetail('browse', tool, mode, row.draft), bubbles: true, composed: true }));
        return;
      case 'apply':
        if (!applySubmittable(row, state, this.patchPending)) return;
        this.dispatchEvent(new CustomEvent('studio-settings-patch', { detail: intentDetail('apply', tool, mode, row.draft), bubbles: true, composed: true }));
        return;
      case 'reset':
        if (this.patchPending) return;
        this.dispatchEvent(new CustomEvent('studio-settings-patch', { detail: intentDetail('reset', tool, mode, row.draft), bubbles: true, composed: true }));
        return;
    }
  }

  private rescan(): void {
    if (this.rescanPending) return;
    this.dispatchEvent(new CustomEvent('studio-tools-rescan', { detail: intentDetail('rescan', TOOL_IDS[0], AUTOMATIC, ''), bubbles: true, composed: true }));
  }

  private openDiagnostics(tool: ToolId, event: Event): void {
    event.preventDefault();
    this.dispatchEvent(new CustomEvent('studio-open-diagnostics', { detail: intentDetail('open-diagnostics', tool, AUTOMATIC, ''), bubbles: true, composed: true }));
  }

  // ---- rendering ----

  private button(tool: ToolId, control: RowControl, label: string, flags: ControlFlags, primary = false): TemplateResult {
    return html`<ocelle-button
      data-control=${control}
      variant=${primary ? 'primary' : 'secondary'}
      ?busy=${flags.busy}
      ?disabled=${flags.disabled}
      @ocelle-button-activate=${() => this.activate(tool, control)}
      >${label}</ocelle-button
    >`;
  }

  /** The row's failures (FR-038): the latest row failure, and a test that failed or did not answer `available`. */
  private failures(state: RowState): string[] {
    const texts: string[] = [];
    if (state.failure !== null) texts.push(failureText(state.failure.kind, state.failure.code) ?? '');
    const outcome = state.test?.outcome;
    if (outcome !== undefined && !outcome.ok) texts.push(failureText('test', outcome.code) ?? '');
    if (outcome !== undefined && outcome.ok && statusKey(outcome.observation) !== 'available') {
      texts.push(announcementText({ seq: 0, key: 'test-not-available', observation: outcome.observation }) ?? '');
    }
    return texts.filter((text) => text !== '');
  }

  private renderEditing(tool: ToolId, row: ElementRow, state: RowState, controls: OfferedControls): TemplateResult | typeof nothing {
    if (row.mode === null) return nothing;
    const custom = row.mode === CUSTOM;
    const editable = controls.apply;
    const tested = testedOk(row, state);
    return html`<div data-editing>
      ${editable
        ? html`<ocelle-segmented-choice data-control="mode" label=${`Path for ${toolName(tool)}`} .value=${row.mode} @ocelle-segmented-choice-change=${(event: CustomEvent<{ value: string }>) => this.onMode(tool, event)}>
            <ocelle-segment value=${AUTOMATIC}>Automatic</ocelle-segment>
            <ocelle-segment value=${CUSTOM}>Custom</ocelle-segment>
          </ocelle-segmented-choice>`
        : nothing}
      ${controls.path ? html`<p data-saved>${savedText(this.saved, tool)}</p>` : nothing}
      ${custom && editable
        ? html`<ocelle-form-input
            data-control="draft"
            label="Custom location"
            .value=${live(row.draft)}
            @input=${(event: Event) => this.onDraft(tool, event)}
            @ocelle-form-input-change=${(event: Event) => this.onDraft(tool, event)}
          ></ocelle-form-input>`
        : nothing}
      <div data-actions>
        ${custom && controls.browse ? this.button(tool, 'browse', 'Browse', controlFlags('browse', row, state, this.patchPending)) : nothing}
        ${controls.test ? this.button(tool, 'test', 'Test connection', controlFlags('test', row, state, this.patchPending)) : nothing}
        ${controls.reset ? this.button(tool, 'reset', 'Reset to automatic', controlFlags('reset', row, state, this.patchPending)) : nothing}
      </div>
      ${tested ? html`<p data-tested>${announcementText({ seq: 0, key: 'test-available' })}</p>` : nothing}
      ${custom && editable
        ? html`<ocelle-notice data-scope tone="info" size="compact">${SCOPE_STATEMENT}</ocelle-notice>
            <div data-actions>${this.button(tool, 'apply', 'Apply', controlFlags('apply', row, state, this.patchPending), true)}</div>`
        : nothing}
    </div>`;
  }

  private renderRow(observation: ToolObservation): TemplateResult {
    const tool = observation.tool;
    const state = this.rows[tool] ?? EMPTY_ROW;
    const row = this.rowOf(tool);
    const controls = offeredControls(observation, this.capabilities, this.diagnosticsLink);
    const label = statusLabel(observation);
    const tone = TONES[statusKey(observation)];
    const filesOnly = filesOnlyText(observation);
    return html`<ocelle-disclosure
      data-tool=${tool}
      .open=${this.expanded === tool}
      @ocelle-disclosure-toggle=${(event: CustomEvent<{ open: boolean }>) => this.onToggle(tool, event)}
    >
      <span slot="summary" data-row-head>
        <span>${toolName(tool)}</span>
        <ocelle-status-indicator tone=${tone} label=${label}></ocelle-status-indicator>
        <ocelle-pill-tag status=${tone}>${label}</ocelle-pill-tag>
      </span>
      <ocelle-facts>
        <ocelle-fact label="Role">${roleText(observation)}</ocelle-fact>
        ${observation.version === undefined ? nothing : html`<ocelle-fact label="Version" wrap="anywhere">${observation.version}</ocelle-fact>`}
        <ocelle-fact label="Source">${sourceText(observation)}</ocelle-fact>
        ${controls.path && observation.location !== undefined ? html`<ocelle-fact label="Location" wrap="anywhere">${observation.location}</ocelle-fact>` : nothing}
        <ocelle-fact label="Viewing">${impactText(observation)}${filesOnly === null ? nothing : ` ${filesOnly}`}</ocelle-fact>
      </ocelle-facts>
      ${this.failures(state).map((text) => html`<ocelle-notice data-row-failure tone="danger" size="compact">${text}</ocelle-notice>`)}
      ${this.renderEditing(tool, row, state, controls)}
      ${controls.diagnostics
        ? html`<ocelle-link data-control="diagnostics" @ocelle-link-activate=${(event: Event) => this.openDiagnostics(tool, event)}>Diagnostics for ${toolName(tool)}</ocelle-link>`
        : nothing}
    </ocelle-disclosure>`;
  }

  private renderInventory(inventory: ToolInventory): TemplateResult {
    const notice = this.notice === null ? null : failureText(this.notice.kind, this.notice.code);
    const rescan = rescanFlags(this.rescanPending);
    const rows = [...inventory.tools].sort((a, b) => order(a.tool) - order(b.tool));
    return html`<div data-summary>
        <p data-scan>${scanLabel(inventory.scan)}</p>
        <p data-last-scan>${lastScanText(inventory.lastCompletedScanAt)}</p>
        <div data-totals>
          ${totalsText(inventoryTotals(inventory)).map((total) => html`<ocelle-metric layout="row" label=${total.label} display-value=${total.value}></ocelle-metric>`)}
        </div>
        ${rescanOffered(this.capabilities)
          ? html`<div data-actions>
              <ocelle-button data-control="rescan" ?busy=${rescan.busy} @ocelle-button-activate=${() => this.rescan()}>Rescan</ocelle-button>
            </div>`
          : nothing}
      </div>
      ${notice === null ? nothing : html`<ocelle-notice data-notice tone="danger">${notice}</ocelle-notice>`}
      ${this.status === 'empty' ? html`<ocelle-empty-state data-state="empty"><h2 slot="heading">${EMPTY_TEXT}</h2></ocelle-empty-state>` : nothing}
      ${rows.map((observation) => this.renderRow(observation))}`;
  }

  private renderBody(): TemplateResult | typeof nothing {
    if (this.status === 'loading') return html`<ocelle-empty-state data-state="loading"><h2 slot="heading">${LOADING_TEXT}</h2></ocelle-empty-state>`;
    if (this.status === 'error') {
      const text = this.notice === null ? null : failureText(this.notice.kind, this.notice.code);
      return html`<ocelle-empty-state data-state="error"><h2 slot="heading">${text ?? ''}</h2></ocelle-empty-state>`;
    }
    return this.inventory === null ? nothing : this.renderInventory(this.inventory);
  }

  protected override render(): TemplateResult {
    return html`<section aria-labelledby="external-tools-title">
      <h1 id="external-tools-title">External tools</h1>
      ${this.renderBody()}
      <div data-live role="status" aria-live="polite">${this.liveText}</div>
    </section>`;
  }
}

if (!customElements.get('studio-external-tools-screen')) {
  customElements.define('studio-external-tools-screen', StudioExternalToolsScreen);
}
