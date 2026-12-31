import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from './card';

describe('Card', () => {
  it('groups a heading with its content without becoming a control', () => {
    const { container } = render(
      <Card>
        <CardHeader>
          <CardTitle>The Days</CardTitle>
          <CardDescription>Taha Hussein</CardDescription>
        </CardHeader>
        <CardContent>Two copies available</CardContent>
        <CardFooter>Shelf 3</CardFooter>
      </Card>,
    );

    expect(
      screen.getByRole('heading', { level: 2, name: 'The Days' }),
    ).toBeInTheDocument();
    expect(container).toHaveTextContent(
      'Taha HusseinTwo copies availableShelf 3',
    );
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(container.querySelector('[tabindex]')).toBeNull();
  });

  it('takes the heading level of the page around it', () => {
    render(<CardTitle level={3}>The Days</CardTitle>);

    expect(screen.getByRole('heading', { level: 3 })).toHaveTextContent(
      'The Days',
    );
  });

  it('does not clip the focus frame of what it holds', () => {
    const { container } = render(<Card>x</Card>);

    expect(container.firstChild).not.toHaveClass('overflow-hidden');
  });
});
