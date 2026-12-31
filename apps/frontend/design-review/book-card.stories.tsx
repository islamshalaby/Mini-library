import type { Meta, StoryObj } from '@storybook/react-vite';

import type { Language } from '../app/platform/i18n/languages';
import { BookCard } from './book-card';
import { books } from './data';

const meta = { title: 'Compositions/Book card' } satisfies Meta;

export default meta;

/** The story of one of the synthetic books. */
function storyOf(name: keyof typeof books): StoryObj {
  return {
    render: (_, { globals }) => (
      <BookCard
        key={name}
        book={books[name]}
        language={globals.language as Language}
      />
    ),
  };
}

export const Translated: StoryObj = storyOf('translated');
export const FallbackLanguage: StoryObj = storyOf('fallbackLanguage');
export const MissingCover: StoryObj = storyOf('missingCover');
export const BrokenCover: StoryObj = storyOf('brokenCover');
export const LongTitle: StoryObj = storyOf('longTitle');

export const AllTogether: StoryObj = {
  render: (_, { globals }) => (
    <div className="flex flex-wrap items-start gap-6">
      {Object.entries(books).map(([name, book]) => (
        <BookCard
          key={name}
          book={book}
          language={globals.language as Language}
        />
      ))}
    </div>
  ),
};
