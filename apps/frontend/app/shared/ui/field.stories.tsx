import type { Meta, StoryObj } from '@storybook/react-vite';

import type { Language } from '../../platform/i18n/languages';
import { Field } from './field';
import { Input } from './input';

const copy = {
  ar: {
    name: 'الاسم',
    nameValue: 'منى عبد الرحمن',
    email: 'البريد الإلكتروني',
    help: 'نستخدمه لتسجيل الدخول فقط.',
    error: 'اكتب بريدًا إلكترونيًا صحيحًا.',
    placeholder: 'ابحث بعنوان الكتاب أو المؤلف',
    search: 'بحث',
    member: 'رقم العضوية',
    locked: 'لا يمكن تعديل رقم العضوية.',
    longLabel:
      'عنوان الكتاب كما هو مكتوب على الغلاف، بما في ذلك العنوان الفرعي',
    longHelp:
      'اكتب العنوان كاملًا بالتشكيل إن وُجد، مثل: «مُقَدِّمَةٌ فِي عِلْمِ المَكْتَبَاتِ».',
    longError:
      'العنوان أطول من المسموح. اختصر العنوان الفرعي أو انقله إلى خانة الوصف.',
    longValue: 'مُقَدِّمَةٌ فِي عِلْمِ المَكْتَبَاتِ وَالمَعْلُومَاتِ',
  },
  en: {
    name: 'Name',
    nameValue: 'Mona Abdelrahman',
    email: 'Email',
    help: 'We only use it to sign you in.',
    error: 'Enter a valid email address.',
    placeholder: 'Search by book title or author',
    search: 'Search',
    member: 'Member number',
    locked: 'The member number cannot be changed.',
    longLabel:
      'The book title exactly as printed on the cover, including its subtitle',
    longHelp:
      'Write the whole title with its punctuation, for example “An Introduction to Library Science”.',
    longError:
      'The title is longer than allowed. Shorten the subtitle or move it into the description.',
    longValue: 'An Introduction to Library and Information Science',
  },
};

const meta = { title: 'Components/Field' } satisfies Meta;

export default meta;

export const States: StoryObj = {
  render: (_, { globals }) => {
    const text = copy[globals.language as Language];

    return (
      <form className="flex max-w-md flex-col gap-6">
        <Field label={text.name}>
          {(control) => <Input {...control} defaultValue={text.nameValue} />}
        </Field>
        <Field label={text.search}>
          {(control) => <Input {...control} placeholder={text.placeholder} />}
        </Field>
        <Field label={text.email} description={text.help}>
          {(control) => <Input {...control} type="email" dir="ltr" />}
        </Field>
        <Field label={text.email} description={text.help} error={text.error}>
          {(control) => (
            <Input
              {...control}
              type="email"
              dir="ltr"
              defaultValue="not-an-email"
            />
          )}
        </Field>
        <Field label={text.member} description={text.locked}>
          {(control) => (
            <Input {...control} disabled dir="ltr" defaultValue="M-000123" />
          )}
        </Field>
      </form>
    );
  },
};

export const LongText: StoryObj = {
  render: (_, { globals }) => {
    const text = copy[globals.language as Language];

    return (
      <div className="max-w-md">
        <Field
          label={text.longLabel}
          description={text.longHelp}
          error={text.longError}
        >
          {(control) => <Input {...control} defaultValue={text.longValue} />}
        </Field>
      </div>
    );
  },
};
