import type { Language } from '../app/platform/i18n/languages';

/** Synthetic books for the design review. Nothing here comes from a catalog. */
export interface Book {
  /** Not translated: the name as the book prints it. */
  author: string;
  defaultLanguage: Language;
  translations: Partial<
    Record<Language, { title: string; category: string; summary: string }>
  >;
  cover?: string;
  availableCopies: number;
}

/** A colored drawing, so that the grayscale display of covers can be seen. */
const drawnCover = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="96" height="144">' +
    '<rect width="96" height="144" fill="#1f6f8b"/>' +
    '<circle cx="48" cy="56" r="28" fill="#f4a259"/>' +
    '<rect x="12" y="104" width="72" height="12" fill="#f4e285"/>' +
    '</svg>',
)}`;

/** An address that answers with something that is not an image. */
const brokenCover = 'data:image/png;base64,AAAA';

const introduction: Book = {
  author: 'Mona Abdelrahman',
  defaultLanguage: 'ar',
  availableCopies: 2,
  cover: drawnCover,
  translations: {
    ar: {
      title: 'مقدمة في علم المكتبات',
      category: 'علوم المكتبات',
      summary: 'كتاب قصير عن تنظيم المكتبة وخدمة القراء.',
    },
    en: {
      title: 'An introduction to library science',
      category: 'Library science',
      summary: 'A short book on arranging a library and serving readers.',
    },
  },
};

const arabicOnly: Book = {
  author: 'سلمى الشناوي',
  defaultLanguage: 'ar',
  availableCopies: 0,
  cover: drawnCover,
  translations: {
    ar: {
      title: 'حكايات من حارتنا',
      category: 'أدب',
      summary: 'قصص قصيرة عن الجيران والأماكن.',
    },
  },
};

const longTitle: Book = {
  ...introduction,
  translations: {
    ar: {
      title:
        'تاريخ المكتبات العامة في العالم العربي من العصور الوسطى حتى يومنا هذا، مع ملحق عن فهرسة المخطوطات',
      category: 'تاريخ',
      summary: 'دراسة طويلة العنوان لاختبار التفاف السطور.',
    },
    en: {
      title:
        'A history of public libraries in the Arab world from the Middle Ages to the present day, with an appendix on cataloguing manuscripts',
      category: 'History',
      summary: 'A study with a long title, to test how lines wrap.',
    },
  },
};

export const books = {
  translated: introduction,
  fallbackLanguage: arabicOnly,
  missingCover: { ...introduction, cover: undefined },
  brokenCover: { ...introduction, cover: brokenCover },
  longTitle,
} satisfies Record<string, Book>;
