<script lang="ts">
  // The top-bar Settings action (029 FR-008, FR-031a, FR-034; research R6): an `ocelle-button` toggle with one name,
  // "Settings", exposed as pressed while Settings is shown, mounted only when a section is offered. A button, so it
  // activates with Enter and with Space; it calls the controller, which enters or closes Settings, and emits no event.
  // The component registers the Ocelle element it renders, so no other import is needed in production or in tests.
  import '@ocelle/elements/ocelle-button.js';
  import type { ShellController, ShellSnapshot } from '../controller/shell-controller';
  import { UI_COPY } from './copy';

  let {
    settings,
    controller,
  }: {
    settings: Pick<ShellSnapshot['settings'], 'actionMounted' | 'actionPressed'>;
    controller: Pick<ShellController, 'toggleSettings'>;
  } = $props();
  // The element belongs to the top-bar slot of sk-mission-shell, which is the parent that renders this component.
  const slotted = { slot: 'top-bar-actions' };
</script>

{#if settings.actionMounted}
  <ocelle-button
    {...slotted}
    variant="quiet"
    size="compact"
    label={UI_COPY.settings.action}
    aria-pressed={settings.actionPressed ? 'true' : 'false'}
    onclick={() => controller.toggleSettings()}>{UI_COPY.settings.action}</ocelle-button
  >
{/if}
