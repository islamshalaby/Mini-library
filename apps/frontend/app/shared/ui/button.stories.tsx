import type { Meta, StoryObj } from '@storybook/react-vite';

import type { Language } from '../../platform/i18n/languages';
import { Button } from './button';

const copy = {
  ar: {
    primary: 'حفظ',
    secondary: 'إلغاء',
    quiet: 'تفاصيل أكثر',
    destructive: 'حذف الكتاب',
    large: 'تأكيد الاستلام',
    pending: 'جارٍ الحفظ…',
    deleting: 'جارٍ الحذف…',
    long: 'تأكيد إرجاع نسخة الكتاب إلى المكتبة وإغلاق الاستعارة المفتوحة',
    disabled: 'غير متاح',
  },
  en: {
    primary: 'Save',
    secondary: 'Cancel',
    quiet: 'More details',
    destructive: 'Delete book',
    large: 'Confirm handover',
    pending: 'Saving…',
    deleting: 'Deleting…',
    long: 'Confirm that this copy came back to the library and close the open loan',
    disabled: 'Not available',
  },
};

const variants = ['primary', 'secondary', 'quiet', 'destructive'] as const;

/** One button of every variant, in the state `state` describes. */
function Row({
  language,
  state,
}: {
  language: Language;
  state?: 'disabled' | 'pending';
}) {
  const text = copy[language];

  return (
    <div className="flex flex-wrap items-center gap-4">
      {variants.map((variant) =>
        state === 'pending' ? (
          <Button
            key={variant}
            variant={variant}
            pending
            pendingText={
              variant === 'destructive' ? text.deleting : text.pending
            }
          >
            {text[variant]}
          </Button>
        ) : (
          <Button
            key={variant}
            variant={variant}
            disabled={state === 'disabled'}
          >
            {text[variant]}
          </Button>
        ),
      )}
    </div>
  );
}

/** Every variant at rest, disabled and waiting. */
function AllStates({ language }: { language: Language }) {
  return (
    <div className="flex flex-col gap-6">
      <Row language={language} />
      <Row language={language} state="disabled" />
      <Row language={language} state="pending" />
    </div>
  );
}

const meta = { title: 'Components/Button' } satisfies Meta;

export default meta;

export const States: StoryObj = {
  render: (_, { globals }) => (
    <AllStates language={globals.language as Language} />
  ),
};

export const SizesAndLongText: StoryObj = {
  render: (_, { globals }) => {
    const text = copy[globals.language as Language];

    return (
      <div className="flex flex-col items-start gap-4">
        <Button>{text.primary}</Button>
        <Button size="lg">{text.large}</Button>
        <Button size="lg">{text.long}</Button>
        <Button variant="secondary">{text.long}</Button>
        <Button variant="destructive" size="lg">
          {text.destructive}
        </Button>
      </div>
    );
  },
};

export const OnBlackSurface: StoryObj = {
  render: (_, { globals }) => (
    <div data-surface="inverted" className="p-6">
      <AllStates language={globals.language as Language} />
    </div>
  ),
};
