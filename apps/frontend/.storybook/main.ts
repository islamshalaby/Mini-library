import type { StorybookConfig } from '@storybook/react-vite';

/**
 * Storybook is a review tool for the shared components (TD-057). It never
 * enters the application's build and reports nothing to anyone.
 */
const config: StorybookConfig = {
  stories: ['../app/shared/ui/*.stories.tsx', '../design-review/*.stories.tsx'],
  framework: {
    name: '@storybook/react-vite',
    options: {
      // The application's Vite configuration expects a whole application.
      builder: { viteConfigPath: '.storybook/vite.config.ts' },
    },
  },
  core: {
    disableTelemetry: true,
    enableCrashReports: false,
    disableWhatsNewNotifications: true,
  },
  typescript: { reactDocgen: false },
  // Panels and prompts that would only be in the way of a visual review.
  features: {
    actions: false,
    controls: false,
    interactions: false,
    sidebarOnboardingChecklist: false,
  },
};

export default config;
