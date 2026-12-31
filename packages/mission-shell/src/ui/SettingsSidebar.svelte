<script lang="ts">
  // The settings sidebar (029 FR-009, FR-010, FR-031b, FR-034; research R6), slotted into the frame's `sidebar-section`
  // slot, which the frame shows in the sidebar, the flyout or the drawer by tier. One navigation landmark named
  // "Settings"; two lists, each labelled by its level-2 heading (Application, and the open project); an `ocelle-nav-item`
  // link per offered section, the current one marked; a final back link that closes Settings. Every link's `href` is in
  // the shell's `#` route space; a plain activation (a primary click, or Enter, as links activate) is intercepted and
  // handed to the controller with the canonical destination, so no `studio-` event is emitted and the window never
  // navigates. A modified or middle click is left to the link. The component registers the Ocelle elements it renders.
  import '@ocelle/elements/ocelle-nav-item.js';
  import '@ocelle/elements/ocelle-section-header.js';
  import type { ShellController } from '../controller/shell-controller';
  import type { Destination } from '../core/routes';
  import { settingsSidebarOf, type SettingsSidebarInput } from './settings-navigation';

  let {
    snapshot,
    controller,
  }: {
    snapshot: SettingsSidebarInput;
    controller: Pick<ShellController, 'navigate' | 'closeSettings'>;
  } = $props();
  const model = $derived(settingsSidebarOf(snapshot));
  // The element belongs to the sidebar-section slot of sk-mission-shell, which is the parent that renders this component.
  const slotted = { slot: 'sidebar-section' };
  const heading = { slot: 'heading' };

  /** A plain activation: the primary button with no modifier (a keyboard Enter on a link arrives as one). */
  const plain = (event: MouseEvent): boolean => event.button === 0 && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey;

  /** Intercepts a plain activation of a link (the click its inner `<a>` delivers) and runs `go` instead. */
  function intercept(node: HTMLElement, go: () => void) {
    let run = go;
    const onClick = (event: MouseEvent): void => {
      if (!plain(event)) return;
      event.preventDefault();
      run();
    };
    node.addEventListener('click', onClick);
    return {
      update(next: () => void) {
        run = next;
      },
      destroy() {
        node.removeEventListener('click', onClick);
      },
    };
  }

  const open = (destination: Destination) => () => controller.navigate(destination);
  const close = () => controller.closeSettings();
</script>

<nav {...slotted} aria-label={model.label} data-settings-sidebar>
  {#each model.groups as group (group.id)}
    <ocelle-section-header variant="eyebrow">
      <h2 {...heading} id="settings-group-{group.id}">{group.heading}</h2>
    </ocelle-section-header>
    <ul aria-labelledby="settings-group-{group.id}">
      {#each group.items as item (item.id)}
        <li>
          <ocelle-nav-item href={item.href} label={item.label} current={item.current ? 'page' : undefined} use:intercept={open(item.destination)}
          ></ocelle-nav-item>
        </li>
      {/each}
    </ul>
  {/each}
  <ocelle-nav-item data-settings-back href={model.back.href} label={model.back.label} use:intercept={close}></ocelle-nav-item>
</nav>

<style>
  [data-settings-sidebar] {
    display: flex;
    flex-direction: column;
    gap: var(--sk-space-2);
  }
  ul {
    display: flex;
    flex-direction: column;
    gap: var(--sk-space-1);
    margin: 0;
    padding: 0;
  }
  li {
    display: block;
  }
  h2 {
    margin: 0;
  }
</style>
