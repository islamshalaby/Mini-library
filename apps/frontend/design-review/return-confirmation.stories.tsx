import type { Meta, StoryObj } from '@storybook/react-vite';

import type { Language } from '../app/platform/i18n/languages';
import { ReturnConfirmation } from './return-confirmation';

const meta = { title: 'Compositions/Return confirmation' } satisfies Meta;

export default meta;

export const LateReturn: StoryObj = {
  render: (_, { globals }) => (
    <ReturnConfirmation
      key={String(globals.language)}
      language={globals.language as Language}
    />
  ),
};
