import { addons } from 'storybook/manager-api';

// No add-on is installed, so the bottom panel would only take room away from
// the component under review.
addons.setConfig({ layoutCustomisations: { showPanel: () => false } });
