import type { Meta, StoryObj } from '@storybook/react-vite';

import type { Language } from '../app/platform/i18n/languages';
import { LoanTable } from './loan-table';

const meta = { title: 'Compositions/Loan table' } satisfies Meta;

export default meta;

export const Overdue: StoryObj = {
  render: (_, { globals }) => (
    <LoanTable language={globals.language as Language} />
  ),
};
