import type { Meta, StoryObj } from '@storybook/react-vite';

import type { Language } from '../../platform/i18n/languages';
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from './table';

const copy = {
  ar: {
    caption: 'ساعات عمل المكتبة',
    day: 'اليوم',
    opens: 'من',
    closes: 'إلى',
    notes: 'ملاحظات',
    note: 'تسليم الكتب واستلامها',
    days: ['الأحد', 'الإثنين', 'الثلاثاء'],
  },
  en: {
    caption: 'Library opening hours',
    day: 'Day',
    opens: 'Opens',
    closes: 'Closes',
    notes: 'Notes',
    note: 'Handover and returns',
    days: ['Sunday', 'Monday', 'Tuesday'],
  },
};

/** A small table; `columns` repeats the notes column until it must scroll. */
function Hours({ language, columns }: { language: Language; columns: number }) {
  const text = copy[language];
  const notes = Array.from({ length: columns }, (_, index) => index);

  return (
    <Table>
      <TableCaption>{text.caption}</TableCaption>
      <TableHeader>
        <TableRow>
          <TableHead>{text.day}</TableHead>
          <TableHead>{text.opens}</TableHead>
          <TableHead>{text.closes}</TableHead>
          {notes.map((column) => (
            <TableHead key={column}>{text.notes}</TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {text.days.map((day) => (
          <TableRow key={day}>
            <TableHead scope="row">{day}</TableHead>
            <TableCell>10:00</TableCell>
            <TableCell>18:00</TableCell>
            {notes.map((column) => (
              <TableCell key={column}>{text.note}</TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

const meta = { title: 'Components/Table' } satisfies Meta;

export default meta;

export const Basic: StoryObj = {
  render: (_, { globals }) => (
    <Hours language={globals.language as Language} columns={1} />
  ),
};

export const Wide: StoryObj = {
  render: (_, { globals }) => (
    <Hours language={globals.language as Language} columns={6} />
  ),
};
