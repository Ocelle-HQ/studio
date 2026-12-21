import { LitElement } from "lit";
import "./ocelle-timeline-event.ts";
/**
 * An event history: one ordered list of its `ocelle-timeline-event` children, in source order, each with a dot on a
 * line that joins the events.
 *
 * @tagname ocelle-event-timeline
 * @slot - The events, `ocelle-timeline-event` elements, in source order. Other children, and events with `hidden` or `aria-hidden="true"`, are not shown.
 * @csspart list - The ordered list.
 */
export declare class OcelleEventTimeline extends LitElement {
    #private;
    /** Manual slot assignment: the timeline assigns each event to its item's slot (internal). @ignore */
    static shadowRootOptions: ShadowRootInit;
    static properties: {
        label: {
            type: StringConstructor;
        };
    };
    /** `aria-label` is observed, not a property: a non-blank host `aria-label` names the list, so its change updates the element. */
    static get observedAttributes(): string[];
    static styles: import("lit").CSSResult;
    /**
     * Names the list when the host has no non-blank `aria-label`; not shown. Trimmed; empty or white space counts as
     * absent.
     *
     * @default undefined
     */
    label: string | undefined;
    connectedCallback(): void;
    disconnectedCallback(): void;
    attributeChangedCallback(name: string, old: string | null, value: string | null): void;
    protected render(): unknown;
    protected updated(): void;
}
declare global {
    interface HTMLElementTagNameMap {
        "ocelle-event-timeline": OcelleEventTimeline;
    }
}
