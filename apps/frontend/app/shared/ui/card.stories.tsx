import type { Meta, StoryObj } from '@storybook/react-vite';

import type { Language } from '../../platform/i18n/languages';
import { Button } from './button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from './card';

const copy = {
  ar: {
    title: 'استعاراتك',
    description: 'النسخ التي معك الآن',
    body: 'معك نسختان من أصل 3 مسموح بها.',
    action: 'عرض الاستعارات',
    longTitle:
      'تاريخ المكتبات العامة في العالم العربي من العصور الوسطى حتى يومنا هذا',
  },
  en: {
    title: 'Your loans',
    description: 'The copies you hold now',
    body: 'You hold 2 of the 3 copies allowed.',
    action: 'See loans',
    longTitle:
      'A history of public libraries in the Arab world from the Middle Ages to the present day',
  },
};

/** A card with every part, under the heading `title`. */
function Example({ language, title }: { language: Language; title: string }) {
  const text = copy[language];

  return (
    <Card className="max-w-sm">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{text.description}</CardDescription>
      </CardHeader>
      <CardContent>{text.body}</CardContent>
      <CardFooter>
        <Button variant="secondary">{text.action}</Button>
      </CardFooter>
    </Card>
  );
}

const meta = { title: 'Components/Card' } satisfies Meta;

export default meta;

export const AllParts: StoryObj = {
  render: (_, { globals }) => {
    const language = globals.language as Language;

    return <Example language={language} title={copy[language].title} />;
  },
};

export const LongTitle: StoryObj = {
  render: (_, { globals }) => {
    const language = globals.language as Language;

    return <Example language={language} title={copy[language].longTitle} />;
  },
};
