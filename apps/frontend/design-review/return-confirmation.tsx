import { useRef, useState } from 'react';

import type { Language } from '../app/platform/i18n/languages';
import { Alert } from '../app/shared/ui/alert';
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
} from '../app/shared/ui/alert-dialog';
import { Button } from '../app/shared/ui/button';

/** The loan being closed: three days overdue at EGP 5 a day. */
const fine = 15;

const copy = {
  ar: {
    loan: ['النسخة', ' مع العضو كريم فوزي، متأخرة ثلاثة أيام.'],
    open: 'تأكيد الإرجاع',
    title: 'هل استلمت هذه النسخة؟',
    effect: (amount: string) =>
      `يغلق التأكيد الاستعارة ويوقف زيادة الغرامة. تظل الغرامة (${amount}) مستحقة حتى تُسدَّد أو يُعفى منها.`,
    cancel: 'رجوع',
    confirm: 'نعم، استلمتها',
    done: 'تم تأكيد الإرجاع',
    debt: (amount: string) =>
      `عادت النسخة إلى المكتبة. لا يزال المبلغ ${amount} مستحقًا على العضو.`,
  },
  en: {
    loan: ['Copy', ', held by Karim Fawzy, is three days overdue.'],
    open: 'Confirm return',
    title: 'Did you receive this copy?',
    effect: (amount: string) =>
      `Confirming closes the loan and stops the fine from growing. The fine (${amount}) stays due until it is paid or waived.`,
    cancel: 'Go back',
    confirm: 'Yes, I received it',
    done: 'Return confirmed',
    debt: (amount: string) =>
      `The copy is back in the library. ${amount} is still due from the member.`,
  },
};

/**
 * An example of confirming a return (design review only). The result stays on
 * the page and takes the focus, because the button that led to it is gone.
 */
export function ReturnConfirmation({ language }: { language: Language }) {
  const [returned, setReturned] = useState(false);
  const result = useRef<HTMLDivElement>(null);
  const text = copy[language];
  const amount = new Intl.NumberFormat(`${language}-EG-u-nu-latn`, {
    style: 'currency',
    currency: 'EGP',
    maximumFractionDigits: 0,
    minimumFractionDigits: 0,
  }).format(fine);

  return (
    <div className="flex max-w-xl flex-col items-start gap-4">
      <p>
        {text.loan[0]} <span dir="ltr">BK-0107-01</span>
        {text.loan[1]}
      </p>
      {returned && (
        <Alert ref={result} tabIndex={-1} variant="success" title={text.done}>
          {text.debt(amount)}
        </Alert>
      )}
      <AlertDialog>
        {!returned && (
          <AlertDialogTrigger render={<Button />}>
            {text.open}
          </AlertDialogTrigger>
        )}
        <AlertDialogContent finalFocus={() => result.current ?? true}>
          <AlertDialogHeader>
            <AlertDialogTitle>{text.title}</AlertDialogTitle>
            <AlertDialogDescription>
              {text.effect(amount)}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{text.cancel}</AlertDialogCancel>
            <AlertDialogAction onClick={() => setReturned(true)}>
              {text.confirm}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
