import type { Meta, StoryObj } from '@storybook/react-vite';

import type { Language } from '../../platform/i18n/languages';
import { Alert } from './alert';
import { Button } from './button';

const copy = {
  ar: {
    info: ['للعلم', 'تغلق المكتبة الساعة 6 مساءً يوم الخميس.'],
    success: ['تم تأكيد الإرجاع', 'عادت النسخة إلى المكتبة وأُغلقت الاستعارة.'],
    warning: ['اقترب موعد الإرجاع', 'بقي يوم واحد على موعد إرجاع الكتاب.'],
    error: [
      'تعذّر حفظ التعديلات',
      'انقطع الاتصال بالمكتبة. ما كتبته ما زال في الصفحة.',
    ],
    retry: 'حاول مرة أخرى',
  },
  en: {
    info: ['Good to know', 'The library closes at 6 pm on Thursdays.'],
    success: [
      'Return confirmed',
      'The copy is back and the loan is now closed.',
    ],
    warning: ['Due soon', 'One day is left before this book is due.'],
    error: [
      'Your changes were not saved',
      'The connection to the library was lost. What you typed is still here.',
    ],
    retry: 'Try again',
  },
};

const variants = ['info', 'success', 'warning', 'error'] as const;

const meta = { title: 'Components/Alert' } satisfies Meta;

export default meta;

export const Variants: StoryObj = {
  render: (_, { globals }) => {
    const text = copy[globals.language as Language];

    return (
      <div className="flex max-w-xl flex-col gap-4">
        {variants.map((variant) => (
          <Alert key={variant} variant={variant} title={text[variant][0]}>
            {text[variant][1]}
          </Alert>
        ))}
      </div>
    );
  },
};

export const WithNextAction: StoryObj = {
  render: (_, { globals }) => {
    const text = copy[globals.language as Language];

    return (
      <div className="max-w-xl">
        <Alert variant="error" title={text.error[0]}>
          <p>{text.error[1]}</p>
          <Button variant="secondary" className="mt-3">
            {text.retry}
          </Button>
        </Alert>
      </div>
    );
  },
};
