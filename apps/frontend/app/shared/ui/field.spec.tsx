import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { Field } from './field';
import { Input } from './input';

/** The synthetic field of the task's example. */
function EmailField({ error }: { error?: string }) {
  return (
    <Field label="Email" description="We never share it." error={error}>
      {(control) => (
        <Input {...control} type="email" defaultValue="not-an-email" />
      )}
    </Field>
  );
}

describe('Field with Input', () => {
  it('names the input by its label, which focuses it', async () => {
    render(<EmailField />);
    const input = screen.getByRole('textbox', { name: 'Email' });

    await userEvent.click(screen.getByText('Email'));

    expect(input).toHaveFocus();
  });

  it('describes the input with the help text', () => {
    render(<EmailField />);
    const input = screen.getByRole('textbox');

    expect(input).toHaveAccessibleDescription('We never share it.');
    expect(input).not.toHaveAttribute('aria-invalid');
  });

  it('links a visible error and announces the input as invalid', () => {
    render(<EmailField error="Enter a valid email address." />);
    const input = screen.getByRole('textbox', { name: 'Email' });

    expect(input).toHaveValue('not-an-email');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription(
      'We never share it. Enter a valid email address.',
    );
    expect(screen.getByText('Enter a valid email address.')).toBeVisible();
  });

  it('keeps every field apart from its neighbors', () => {
    render(
      <>
        <EmailField error="First error" />
        <EmailField />
      </>,
    );
    const [first, second] = screen.getAllByRole('textbox');

    expect(first.id).not.toBe(second.id);
    expect(second).toHaveAccessibleDescription('We never share it.');
  });

  it('has no description when there is neither help nor error', () => {
    render(<Field label="Name">{(control) => <Input {...control} />}</Field>);

    expect(screen.getByRole('textbox')).not.toHaveAttribute('aria-describedby');
  });

  it('is already linked in the server HTML, before any script runs', () => {
    const page = new DOMParser().parseFromString(
      renderToString(<EmailField error="Enter a valid email address." />),
      'text/html',
    );
    const input = page.querySelector('input')!;

    expect(page.querySelector('label')!.htmlFor).toBe(input.id);
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(
      input
        .getAttribute('aria-describedby')!
        .split(' ')
        .map((id) => page.getElementById(id)?.textContent),
    ).toEqual(['We never share it.', 'Enter a valid email address.']);
  });

  it('marks an invalid input without changing its size', () => {
    render(<EmailField error="Enter a valid email address." />);

    expect(screen.getByRole('textbox')).toHaveClass(
      'border-(length:--stroke-control)',
      'aria-invalid:border-dashed',
      'min-h-(--control-min-height)',
    );
  });
});
