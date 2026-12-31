// The view's own words: navigation labels, tree headings, the Refresh labels and the settings section names. Shell copy, not data (the contract values
// come from the snapshot). The banner copy and the chrome messages are the controller's (core/connection.ts).
export const UI_COPY = {
  nav: {
    missions: 'Missions',
    drift: 'Drift',
    ops: 'Ops',
    projects: 'Projects',
    allProjects: 'All projects',
    pipeline: 'Pipeline',
    workPackages: 'Work Packages',
    artifacts: 'Artifacts',
  },
  trees: {
    workPackages: 'Work Packages',
    artifacts: 'Artifacts',
  },
  /** The product name beside the mark; it follows the mode (CP-1 A3). */
  brand: {
    desktop: 'kitty desktop',
    dashboard: 'kitty dashboard',
  },
  refresh: {
    label: 'Refresh',
    artifacts: 'Refresh artifacts',
    ops: 'Refresh Ops',
  },
  /** The settings sections' names and the in-development placeholder (029 FR-011): static text, never fixture data. */
  settings: {
    sections: {
      general: 'General',
      appearance: 'Appearance',
      tools: 'External tools',
      diagnostics: 'Diagnostics',
      project: 'Project settings',
      'dashboard-layout': 'Dashboard layout',
    },
    placeholder: 'This section is in development.',
    /** The settings sidebar (029 FR-009, FR-031): its landmark, the group headings and the back item. */
    sidebar: {
      label: 'Settings',
      application: 'Application',
      project: 'Project',
      back: { missions: 'Back to missions', projects: 'Back to projects' },
    },
    /** The top-bar Settings action (029 FR-031a): one name, pressed or not. */
    action: 'Settings',
  },
} as const;
