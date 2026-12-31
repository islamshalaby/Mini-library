import { BookX, CircleCheck, CircleSlash } from 'lucide-react';
import { useState } from 'react';

import { directionOf, type Language } from '../app/platform/i18n/languages';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '../app/shared/ui/card';
import type { Book } from './data';

const labels = {
  ar: {
    noCover: 'لا يوجد غلاف',
    details: 'تفاصيل الكتاب',
    available: 'النسخ المتاحة:',
    unavailable: 'لا توجد نسخة متاحة الآن',
  },
  en: {
    noCover: 'No cover',
    details: 'Book details',
    available: 'Available copies:',
    unavailable: 'No copy available now',
  },
};

/**
 * The cover in gray, or a framed note of the same size when there is none or it
 * fails to load. It is decoration: the title and author are read beside it.
 */
function Cover({ src, missing }: { src?: string; missing: string }) {
  const [broken, setBroken] = useState(false);
  const frame =
    'h-36 w-24 shrink-0 self-start border-(length:--stroke-control) border-border';

  if (!src || broken) {
    return (
      <div
        className={`${frame} flex flex-col items-center justify-center gap-2 bg-muted p-2 text-center text-sm text-muted-foreground`}
      >
        <BookX aria-hidden="true" className="size-6" />
        {missing}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt=""
      className={`${frame} object-cover grayscale`}
      onError={() => setBroken(true)}
    />
  );
}

/** An example of the card the catalog will build (design review only). */
export function BookCard({
  book,
  language,
}: {
  book: Book;
  language: Language;
}) {
  const label = labels[language];
  const requested = book.translations[language];
  // A missing translation falls back as a whole, never field by field.
  const shownIn = requested ? language : book.defaultLanguage;
  const text = requested ?? book.translations[book.defaultLanguage];
  const Availability = book.availableCopies > 0 ? CircleCheck : CircleSlash;

  return (
    <Card className="w-full max-w-xs">
      <Cover src={book.cover} missing={label.noCover} />
      <div
        lang={shownIn}
        dir={directionOf(shownIn)}
        className="flex flex-col gap-3 wrap-anywhere"
      >
        <CardHeader>
          <CardTitle>{text?.title}</CardTitle>
          <CardDescription>{text?.category}</CardDescription>
        </CardHeader>
        <CardContent>{text?.summary}</CardContent>
      </div>
      <p>
        <bdi>{book.author}</bdi>
      </p>
      <p className="flex items-center gap-2 font-bold">
        <Availability aria-hidden="true" className="size-5 shrink-0" />
        {book.availableCopies > 0
          ? `${label.available} ${book.availableCopies}`
          : label.unavailable}
      </p>
      <CardFooter>
        <a
          href="#details"
          className="focus-frame inline-flex min-h-(--control-min-height) items-center font-bold underline underline-offset-4"
        >
          {label.details}
        </a>
      </CardFooter>
    </Card>
  );
}
