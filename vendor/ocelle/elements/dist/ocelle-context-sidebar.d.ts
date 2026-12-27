import { LitElement } from "lit";
/**
 * A context sidebar: a navigation landmark holding a head, sections and a footer, ruled off from each other.
 *
 * @tagname ocelle-context-sidebar
 * @slot head - The sidebar's head, the team or project it belongs to.
 * @slot - The sections, one element each (a `ul` of links, a `div`, an `ocelle-section-header`), drawn as padded blocks with a divider between each two.
 * @slot footer - The sidebar's footer, kept at its block end.
 */
export declare class OcelleContextSidebar extends LitElement {
    #private;
    static properties: {
        label: {
            type: StringConstructor;
        };
    };
    static styles: import("lit").CSSResult;
    /**
     * The name of the navigation landmark, trimmed, used while the host has no `aria-label`; empty or whitespace-only
     * counts as none, and the landmark is then unnamed. Not reflected.
     *
     * @default undefined
     */
    label: string | undefined;
    /**
     * The landmark in the internals: the `navigation` role, and as its name the trimmed `label`, or none; a host
     * `aria-label` wins over that name natively. Set on update rather than in the constructor, where the manifest
     * analyzer would list the role as a field.
     */
    protected updated(): void;
    protected render(): unknown;
}
declare global {
    interface HTMLElementTagNameMap {
        "ocelle-context-sidebar": OcelleContextSidebar;
    }
}
