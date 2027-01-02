import { setCustomElementsManifest } from '@storybook/web-components-vite';
import type { Preview } from '@storybook/web-components-vite';
import manifest from '../../../packages/mission-ui/custom-elements.json';
// Ocelle token CSS (fonts resolve relative to the stylesheet; no external font URLs).
import '@ocelle/tokens/tokens.css';

// The committed element manifest drives the autodocs API tables (properties, events, slots) and the controls.
setCustomElementsManifest(manifest);

// Pin the theme: tokens.css has a prefers-color-scheme fallback under :root:not([data-theme="light"]), so an unpinned
// page can flip in headless Chromium. Dark is the default; the toolbar's `theme` global switches it per story.
document.documentElement.dataset.theme = 'dark';

const preview: Preview = {
  parameters: {
    layout: 'padded',
  },
  globalTypes: {
    theme: {
      description: 'Ocelle theme',
      toolbar: {
        title: 'Theme',
        icon: 'contrast',
        items: [
          { value: 'light', title: 'Light' },
          { value: 'dark', title: 'Dark' },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: {
    theme: 'dark',
  },
  decorators: [
    (story, context) => {
      document.documentElement.dataset.theme = context.globals['theme'] === 'light' ? 'light' : 'dark';
      return story();
    },
  ],
};

export default preview;
