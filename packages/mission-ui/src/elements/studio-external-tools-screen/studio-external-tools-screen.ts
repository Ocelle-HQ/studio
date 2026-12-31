// The External tools screen (029 contracts/external-tools-screen.md). Scaffold (029 T053): the class, exported and
// registered, rendering nothing, with no Ocelle registration and no event; T043 builds it. Its one property is the
// view state `status`: an element with no property makes the generated Svelte typing an intersection that the lint's
// no-redundant-type-constituents rule rejects. Every other property of the contract is left out, so the
// supplementary browser tests that set them are red on this scaffold by svelte-check diagnostics.
import { LitElement } from 'lit';
import { property } from 'lit/decorators.js';

/**
 * The External tools screen.
 *
 * @element studio-external-tools-screen
 * @tagname studio-external-tools-screen
 */
export class StudioExternalToolsScreen extends LitElement {
  /** The view state. */
  @property({ reflect: true })
  status: 'loading' | 'error' | 'empty' | 'ready' = 'loading';
}

if (!customElements.get('studio-external-tools-screen')) {
  customElements.define('studio-external-tools-screen', StudioExternalToolsScreen);
}
