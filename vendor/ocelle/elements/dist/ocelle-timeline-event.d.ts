import { LitElement } from "lit";
/**
 * One event of an event timeline: its time (the `time` attribute, or a slotted time) above its content. Outside a
 * timeline it shows the same, as plain text.
 *
 * @tagname ocelle-timeline-event
 * @slot - The event's content.
 * @slot time - The event's time as marked-up nodes, for example a `<time datetime>`. It takes precedence over the `time` attribute while one of its nodes is visible (not `hidden` or `aria-hidden="true"`) and has text that is not blank, and takes the time's type through `::slotted()`.
 * @csspart time - The time, on its own line above the content: the slotted time, or the `time` attribute's text. Rendered only while the event has a time.
 * @csspart content - The content.
 */
export declare class OcelleTimelineEvent extends LitElement {
    #private;
    static properties: {
        time: {
            type: StringConstructor;
            reflect: boolean;
        };
        wrap: {
            type: StringConstructor;
            reflect: boolean;
        };
    };
    static styles: import("lit").CSSResult;
    /**
     * The event's time as the consumer formats it, shown on its own line above the content. Empty or white space counts
     * as no time. Ignored while the event has a slotted time (the `time` slot). Reflected.
     *
     * @default undefined
     */
    time: string | undefined;
    /**
     * `anywhere` breaks long identifiers in the content anywhere; the time keeps its own line. Unset wraps between words.
     * Reflected.
     *
     * @default undefined
     */
    wrap: "anywhere" | undefined;
    connectedCallback(): void;
    disconnectedCallback(): void;
    protected render(): unknown;
}
declare global {
    interface HTMLElementTagNameMap {
        "ocelle-timeline-event": OcelleTimelineEvent;
    }
}
