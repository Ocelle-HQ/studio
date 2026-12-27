import { LitElement } from "lit";
/**
 * A workflow step with one native selection action and descriptive kind, role and outcomes.
 *
 * @tagname ocelle-workflow-node
 * @attr {string} aria-label - Additional name context if no host naming references resolve.
 * @attr {string} aria-labelledby - Space-separated IDs in the host tree supplying additional name context.
 * @attr {string} aria-describedby - Space-separated IDs in the host tree supplying additional description.
 * @attr {string} aria-current - An optional current-step state on the action.
 * @slot status - Optional noninteractive status shown with the step details and included in the action's description.
 * @csspart control - The native selection button.
 * @fires {CustomEvent<{nodeId: string}>} ocelle-workflow-node-select - A noncancelable, bubbling and composed request from the node during native activation.
 */
export declare class OcelleWorkflowNode extends LitElement {
    #private;
    static properties: {
        nodeId: {
            type: StringConstructor;
            attribute: string;
        };
        label: {
            type: StringConstructor;
        };
        kind: {
            type: StringConstructor;
        };
        accountableRole: {
            type: StringConstructor;
            attribute: string;
        };
        outcomes: {
            attribute: boolean;
        };
        selected: {
            type: BooleanConstructor;
            reflect: boolean;
        };
        waiting: {
            type: BooleanConstructor;
            reflect: boolean;
        };
        invalid: {
            type: BooleanConstructor;
            reflect: boolean;
        };
        selectionTabIndex: {
            attribute: boolean;
        };
        presentation: {
            type: StringConstructor;
            reflect: boolean;
        };
        typeLabel: {
            type: StringConstructor;
            attribute: string;
        };
        icon: {};
        iconTint: {
            type: StringConstructor;
            attribute: string;
        };
    };
    static get observedAttributes(): string[];
    static styles: import("lit").CSSResult[];
    /** The host's stable step identifier. An empty identifier does not request selection. @default "" */
    nodeId: string;
    /** The step's visible title and first part of its accessible name. @default "" */
    label: string;
    /** The displayed workflow step kind. @default "" */
    kind: string;
    /** The displayed accountable role. @default "" */
    accountableRole: string;
    /** Descriptive outcome labels, in the order supplied by the host. @default [] */
    outcomes: readonly string[];
    /** Whether the host has selected this step. @default false */
    selected: boolean;
    /** Whether the step is waiting for a run to continue. @default false */
    waiting: boolean;
    /** Whether the host identifies a validation problem with the step. @default false */
    invalid: boolean;
    /** Set to -1 to exclude the native action from Tab navigation while keeping direct focus. @default 0 */
    selectionTabIndex: 0 | -1;
    /** Set to "compact" to paint and select the whole card. Reflected. @default null */
    presentation: string | null;
    /** The compact type or provider text. Blank or omitted text uses the step kind. @default null */
    typeLabel: string | null;
    /** The exact name of a decorative compact icon from the Ocelle registry. @default null */
    icon: string | null;
    /** The compact icon tint: neutral, accent, info, success or warning. Neutral is the fallback. @default null */
    iconTint: string | null;
    constructor();
    connectedCallback(): void;
    attributeChangedCallback(name: string, previous: string | null, value: string | null): void;
    /** Forwards focus to the selection action after render. */
    focus(options?: FocusOptions): void;
    protected render(): unknown;
    protected updated(): void;
}
declare global {
    interface HTMLElementTagNameMap {
        "ocelle-workflow-node": OcelleWorkflowNode;
    }
}
