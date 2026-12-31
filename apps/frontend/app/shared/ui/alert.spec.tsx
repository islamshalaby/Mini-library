import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { Alert } from './alert';

describe('Alert', () => {
  it('says its meaning in a title and a message', () => {
    render(
      <Alert variant="warning" title="This copy is overdue">
        Return it before borrowing again.
      </Alert>,
    );

    const alert = screen.getByRole('status');

    expect(within(alert).getByText('This copy is overdue')).toBeInTheDocument();
    expect(
      within(alert).getByText('Return it before borrowing again.'),
    ).toBeInTheDocument();
  });

  it('interrupts only for an error', () => {
    render(
      <>
        <Alert variant="error" title="The loan was not saved">
          Try again.
        </Alert>
        <Alert title="Note">A</Alert>
        <Alert variant="success" title="Saved">
          B
        </Alert>
        <Alert variant="warning" title="Careful">
          C
        </Alert>
      </>,
    );

    expect(screen.getByRole('alert')).toHaveTextContent(
      'The loan was not saved',
    );
    expect(screen.getAllByRole('status')).toHaveLength(3);
  });

  it('gives each variant its own icon, hidden from screen readers', () => {
    const { container } = render(
      <>
        <Alert variant="info" title="a">
          a
        </Alert>
        <Alert variant="success" title="b">
          b
        </Alert>
        <Alert variant="warning" title="c">
          c
        </Alert>
        <Alert variant="error" title="d">
          d
        </Alert>
      </>,
    );

    const icons = [...container.querySelectorAll('svg')];

    expect(new Set(icons.map((icon) => icon.getAttribute('class'))).size).toBe(
      4,
    );
    for (const icon of icons) {
      expect(icon).toHaveAttribute('aria-hidden', 'true');
    }
  });
});
