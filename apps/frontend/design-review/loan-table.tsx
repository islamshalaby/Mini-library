import { CircleCheck, TriangleAlert } from 'lucide-react';

import { directionOf, type Language } from '../app/platform/i18n/languages';
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../app/shared/ui/table';

/** Synthetic loans, seen on 31 December 2026; EGP 5 for each overdue day. */
const loans = [
  {
    code: 'BK-0042-02',
    title: 'مقدمة في علم المكتبات',
    titleLanguage: 'ar',
    member: 'Mona Abdelrahman',
    due: '2026-12-10',
    daysLate: 21,
    fine: 105,
  },
  {
    code: 'BK-0107-01',
    title: 'Designing quiet reading rooms',
    titleLanguage: 'en',
    member: 'كريم فوزي',
    due: '2026-12-28',
    daysLate: 3,
    fine: 15,
  },
  {
    code: 'BK-0210-03',
    title: 'حكايات من حارتنا',
    titleLanguage: 'ar',
    member: 'Sara Hany',
    due: '2027-01-06',
    daysLate: 0,
    fine: 0,
  },
] as const;

const copy = {
  ar: {
    captions: { latn: 'الغرامات بأرقام 123', arab: 'الغرامات بأرقام ١٢٣' },
    book: 'الكتاب',
    copy: 'النسخة',
    member: 'العضو',
    due: 'موعد الإرجاع',
    status: 'الحالة',
    fine: 'الغرامة',
    onTime: 'في الموعد',
    late: 'أيام التأخير:',
  },
  en: {
    captions: { latn: 'Fines', arab: 'Fines' },
    book: 'Book',
    copy: 'Copy',
    member: 'Member',
    due: 'Due date',
    status: 'Status',
    fine: 'Fine',
    onTime: 'On time',
    late: 'Days overdue:',
  },
};

/**
 * The digit family for Arabic is not decided yet, so the review shows both.
 * English has one: Arabic-Indic digits would reorder the parts of its dates.
 */
const digitFamilies = { ar: ['latn', 'arab'], en: ['latn'] } as const;

/** One table of the loans with its numbers written in `digits`. */
function Loans({
  language,
  digits,
}: {
  language: Language;
  digits: 'latn' | 'arab';
}) {
  const text = copy[language];
  const locale = `${language}-EG-u-nu-${digits}`;
  const number = new Intl.NumberFormat(locale);
  const money = new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: 'EGP',
    maximumFractionDigits: 0,
    minimumFractionDigits: 0,
  });
  const date = new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeZone: 'UTC',
  });

  return (
    <Table>
      <TableCaption>{text.captions[digits]}</TableCaption>
      <TableHeader>
        <TableRow>
          <TableHead>{text.book}</TableHead>
          <TableHead>{text.copy}</TableHead>
          <TableHead>{text.member}</TableHead>
          <TableHead>{text.due}</TableHead>
          <TableHead>{text.status}</TableHead>
          <TableHead className="text-end">{text.fine}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {loans.map((loan) => {
          const Status = loan.daysLate > 0 ? TriangleAlert : CircleCheck;

          return (
            <TableRow key={loan.code}>
              <TableHead scope="row" className="min-w-40">
                <span
                  lang={loan.titleLanguage}
                  dir={directionOf(loan.titleLanguage)}
                >
                  {loan.title}
                </span>
              </TableHead>
              <TableCell className="whitespace-nowrap">
                <span dir="ltr">{loan.code}</span>
              </TableCell>
              <TableCell>
                <bdi>{loan.member}</bdi>
              </TableCell>
              <TableCell className="whitespace-nowrap">
                {date.format(new Date(loan.due))}
              </TableCell>
              <TableCell>
                <span className="flex items-center gap-2 whitespace-nowrap">
                  <Status aria-hidden="true" className="size-4 shrink-0" />
                  {loan.daysLate > 0
                    ? `${text.late} ${number.format(loan.daysLate)}`
                    : text.onTime}
                </span>
              </TableCell>
              <TableCell className="text-end whitespace-nowrap">
                {money.format(loan.fine)}
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}

/** An example of the loan list circulation will build (design review only). */
export function LoanTable({ language }: { language: Language }) {
  return (
    <div className="flex flex-col gap-8">
      {digitFamilies[language].map((digits) => (
        <Loans key={digits} language={language} digits={digits} />
      ))}
    </div>
  );
}
