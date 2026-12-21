import { LitElement } from "lit";
import type { PropertyValues } from "lit";
import { Announcer } from "./live.ts";
import type { Politeness, Reading } from "./live.ts";
/** The notice's tones. */
export type NoticeTone = "info" | "success" | "warning" | "danger" | "neutral";
/** The notice's sizes. */
export type NoticeSize = "regular" | "compact";
/** The trigger that set the alert baseline pending, or none (data-model.md § Notice). */
type Pending = "none" | "insertion" | "role" | "live";
/**
 * A message about a state or result in a box whose look follows its tone, with an optional heading, in the regular or
 * the compact size, announced once by assistive technology when `announce` is set.
 *
 * @tagname ocelle-notice
 * @slot heading - The heading, optional; only elements are assigned to it, and it is absent when their text content is empty or whitespace only.
 * @slot - The body.
 * @csspart heading - The heading's box, not drawn when the heading is absent.
 * @csspart body - The body's box.
 */
export declare class OcelleNotice extends LitElement {
    #private;
    static properties: {
        tone: {
            reflect: boolean;
            noAccessor: boolean;
            useDefault: boolean;
        };
        size: {
            reflect: boolean;
            noAccessor: boolean;
            useDefault: boolean;
        };
        announce: {
            type: BooleanConstructor;
            reflect: boolean;
            noAccessor: boolean;
            useDefault: boolean;
        };
    };
    /** `role` and `hidden` are observed, not properties (FR-034): they change what the notice announces. */
    static get observedAttributes(): string[];
    static styles: import("lit").CSSResult;
    /** The element's internals: the host's node keeps its role and is never a live region of its own. */
    protected readonly internals: ElementInternals;
    /** The announcer: the live region after the box and its steps. */
    protected readonly announcer: Announcer;
    /** The trigger that set the alert baseline pending, reset by the end-of-task step. */
    protected pending: Pending;
    /** Set on disconnect, cleared in a later task: a connection while it is set is a move. */
    protected moving: boolean;
    /** Whether the element was constructed by the registration of its definition (first load). */
    protected readonly upgraded: boolean;
    constructor();
    /**
     * The tone: `info`, `success`, `warning`, `danger` or `neutral`; any other value behaves as `info` and the property
     * reads `"info"`, while the attribute keeps the value as written. Reflected.
     *
     * @default "info"
     */
    get tone(): "info" | "success" | "warning" | "danger" | "neutral";
    set tone(value: "info" | "success" | "warning" | "danger" | "neutral");
    /**
     * The size: `regular` or `compact`; any other value behaves as `regular` and the property reads `"regular"`, while
     * the attribute keeps the value as written. Reflected.
     *
     * @default "regular"
     */
    get size(): "regular" | "compact";
    set size(value: "regular" | "compact");
    /**
     * Whether the notice announces its text once on insertion after parsing, on reveal and on each change, politely
     * for `info`, `success` and `neutral` and assertively for `warning` and `danger`. Reflected.
     *
     * @default false
     */
    get announce(): boolean;
    set announce(value: boolean);
    /**
     * Sets attribute `name` to `value`; null or undefined removes it. Nothing is written when the attribute already holds
     * the value (Lit sets the property from each attribute change, so a write there would recurse), nor when the
     * attribute is absent and the value is the one the property reads.
     */
    private reflect;
    /** Sets up the internals: `ariaLive` off, so a host `role` of `alert` or `status` adds no live region (R-02). */
    protected setupInternals(): void;
    /** The announcer of this notice. */
    protected createAnnouncer(read: () => Reading): Announcer;
    /** The host role that makes the notice announce, or null. */
    protected liveRole(): "alert" | "status" | null;
    /** Whether the notice announces: `announce`, or a host role `alert` or `status`. */
    protected isLive(): boolean;
    /** The politeness: assertive for a host `alert`, polite for `status`, else by the tone (FR-009). */
    protected politeness(): Politeness;
    /** The elements assigned to the heading slot. */
    private headings;
    /** Whether the heading is present: its elements' text content is not empty or whitespace only (FR-006). */
    protected headingPresent(): boolean;
    /** The notice's text as FR-008 defines it, heading then body, before whitespace is collapsed. */
    protected text(): string;
    /** What the notice announces now. */
    protected reading(): Reading;
    /** The region's live politeness: the notice's while it announces, else off. */
    protected syncLive(): void;
    /** The first-load query: constructed by the registration, or connected while the document is loading (R-02). */
    protected isFirstLoad(): boolean;
    /** The move query: connected while the move flag is set. */
    protected isMove(): boolean;
    /** On disconnect: the move flag set. */
    protected startMove(): void;
    /** In the task after a disconnect: the move flag cleared, and a notice still removed cancels. */
    protected endMove(): void;
    connectedCallback(): void;
    disconnectedCallback(): void;
    attributeChangedCallback(name: string, old: string | null, value: string | null): void;
    /** Light-DOM mutations (the host's own attributes left out): the heading's layout and the text change. */
    protected mutated(records: readonly MutationRecord[]): void;
    /** A connection: a move, the first load, or an insertion after parsing. */
    protected onConnect(): void;
    /** `hidden` set or removed: a cancel, or a reveal announced as an insertion. */
    protected onHidden(hidden: boolean): void;
    /** A change of the host role from `previous`. */
    protected onRole(previous: string | null): void;
    /** A `tone` change: announced when it changes the politeness (while the alert baseline is pending, the wait's re-check drops it). */
    protected onTone(): void;
    /** `announce` set or removed: becoming live takes the baseline, stopping cancels; a live role decides alone. */
    protected onAnnounce(): void;
    /** A light-DOM change: announced when it changes the text (while the alert baseline is pending, the wait's re-check drops it). */
    protected onContent(): void;
    /** The notice began announcing (or stays silent after a role change, its baseline then unread): the current text, at the end of the task for `alert`. */
    protected becameLive(): void;
    /** The notice stopped announcing: cancel. */
    protected stopLive(): void;
    /**
     * The alert path: no copy, the baseline taken at the end of the task (R-02). An insertion or a reveal leaves the
     * baseline as it is: the end-of-task step replaces it before any wait started in the task can end, and a change away
     * from `alert` in the same task triggers as an insertion, which sets it to none.
     */
    protected alertPath(trigger: "insertion" | "role"): void;
    /** Posts the end-of-task step. */
    protected postAlertStep(): void;
    /** The end-of-task step: the baseline taken if it is still pending; nothing once the marker was reset. */
    protected alertStep(): void;
    /**
     * A change away from `alert` that keeps the notice live while the alert baseline is pending: an insertion's trigger,
     * the baseline taken for a notice that became live as `alert`, or after a role change a trigger whose re-check drops
     * it when neither the text nor the politeness changed.
     */
    protected leaveAlert(): void;
    protected updated(changed: PropertyValues): void;
    protected render(): unknown;
}
declare global {
    interface HTMLElementTagNameMap {
        "ocelle-notice": OcelleNotice;
    }
}
export {};
