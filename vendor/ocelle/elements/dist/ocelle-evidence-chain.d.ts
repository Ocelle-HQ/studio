import { LitElement } from "lit";
import "./ocelle-evidence-step.ts";
/**
 * An evidence chain: one ordered list of its `ocelle-evidence-step` children, in source order, each default step with
 * a numbered marker, joined by connectors on each line and wrapping onto further lines in a narrow container.
 *
 * @tagname ocelle-evidence-chain
 * @slot - The steps, `ocelle-evidence-step` elements, in source order. Other children, and steps with `hidden` or `aria-hidden="true"`, are not shown.
 * @csspart list - The ordered list.
 */
export declare class OcelleEvidenceChain extends LitElement {
    #private;
    /** Manual slot assignment: the chain assigns each step to its item's slot (internal). @ignore */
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
        "ocelle-evidence-chain": OcelleEvidenceChain;
    }
}
