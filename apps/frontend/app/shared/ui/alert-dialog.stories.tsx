import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';

import type { Language } from '../../platform/i18n/languages';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from './alert-dialog';
import { Button } from './button';

const copy = {
  ar: {
    open: 'حذف الكتاب',
    title: 'هل تريد حذف هذا الكتاب؟',
    body: 'سيختفي الكتاب من القائمة، ويبقى سجل استعاراته السابقة.',
    longBody:
      'سيختفي الكتاب من القائمة ومن البحث، ولن يستطيع أحد طلبه أو استلامه. ستُلغى الطلبات السابقة، أما الاستعارات المفتوحة فيمكنك استرجاع نسخها وتسجيل الدفع والإعفاء كالمعتاد. يبقى سجل الاستعارات السابقة كاملًا.',
    cancel: 'رجوع',
    confirm: 'نعم، احذف',
    deleting: 'جارٍ الحذف…',
  },
  en: {
    open: 'Delete book',
    title: 'Delete this book?',
    body: 'The book leaves the list. Its past loan records stay.',
    longBody:
      'The book leaves the list and the search, so nobody can request or collect it. Earlier requests are cancelled. For open loans you can still take back the copies and record payments and waivers as usual. All past loan records stay.',
    cancel: 'Go back',
    confirm: 'Yes, delete',
    deleting: 'Deleting…',
  },
};

/** A confirmation that closes at once, or one that waits after confirming. */
function Confirm({
  language,
  long = false,
  waits = false,
}: {
  language: Language;
  long?: boolean;
  waits?: boolean;
}) {
  const [pending, setPending] = useState(false);
  const text = copy[language];

  return (
    <AlertDialog onOpenChange={() => setPending(false)}>
      <AlertDialogTrigger render={<Button variant="destructive" />}>
        {text.open}
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{text.title}</AlertDialogTitle>
          <AlertDialogDescription>
            {long ? text.longBody : text.body}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{text.cancel}</AlertDialogCancel>
          {waits ? (
            <Button
              variant="destructive"
              pending={pending}
              pendingText={text.deleting}
              onClick={() => setPending(true)}
            >
              {text.confirm}
            </Button>
          ) : (
            <AlertDialogAction variant="destructive">
              {text.confirm}
            </AlertDialogAction>
          )}
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

const meta = { title: 'Components/AlertDialog' } satisfies Meta;

export default meta;

export const Confirmation: StoryObj = {
  render: (_, { globals }) => (
    <Confirm language={globals.language as Language} />
  ),
};

export const LongText: StoryObj = {
  render: (_, { globals }) => (
    <Confirm language={globals.language as Language} long />
  ),
};

export const WaitsForResult: StoryObj = {
  render: (_, { globals }) => (
    <Confirm language={globals.language as Language} waits />
  ),
};
