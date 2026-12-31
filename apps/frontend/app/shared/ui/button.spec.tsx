import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { FormEvent } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { Button } from './button';

/** A submit spy that also keeps jsdom from trying to navigate. */
function submitSpy() {
  return vi.fn((event: FormEvent) => event.preventDefault());
}

describe('Button', () => {
  it('is a button with its label as the name, and runs its action', async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Save</Button>);

    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('does not submit a form unless it says so', async () => {
    const onSubmit = submitSpy();
    render(
      <form onSubmit={onSubmit}>
        <Button>Cancel</Button>
        <Button type="submit">Save</Button>
      </form>,
    );
    const cancel = screen.getByRole('button', { name: 'Cancel' });

    expect(cancel).toHaveAttribute('type', 'button');
    await userEvent.click(cancel);
    expect(onSubmit).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it('is primary unless another variant is chosen', () => {
    render(
      <>
        <Button>One</Button>
        <Button variant="secondary">Two</Button>
        <Button variant="quiet">Three</Button>
        <Button variant="destructive">Four</Button>
      </>,
    );

    expect(
      screen.getAllByRole('button').map((button) => button.dataset.variant),
    ).toEqual(['primary', 'secondary', 'quiet', 'destructive']);
  });

  it('marks a destructive action with an icon that adds nothing to its name', () => {
    render(<Button variant="destructive">Delete book</Button>);

    const button = screen.getByRole('button', { name: 'Delete book' });

    expect(button.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });

  it('cannot be used while disabled', async () => {
    const onClick = vi.fn();
    render(
      <Button disabled onClick={onClick}>
        Save
      </Button>,
    );
    const button = screen.getByRole('button', { name: 'Save' });

    await userEvent.click(button);

    expect(button).toBeDisabled();
    expect(onClick).not.toHaveBeenCalled();
  });

  it('shows its progress text while pending, inside a live region', () => {
    const { rerender } = render(
      <Button pending={false} pendingText="Saving">
        Save
      </Button>,
    );
    const button = screen.getByRole('button', { name: 'Save' });
    const live = button.querySelector('[aria-live="polite"]');
    expect(live).not.toBeNull();

    rerender(
      <Button pending pendingText="Saving">
        Save
      </Button>,
    );

    expect(screen.getByRole('button', { name: 'Saving' })).toBe(button);
    expect(button.querySelector('[aria-live="polite"]')).toBe(live);
    expect(button).toHaveAttribute('aria-disabled', 'true');
  });

  it('keeps the space of both texts so that pending does not resize it', () => {
    render(
      <Button pending pendingText="Saving">
        Save the book
      </Button>,
    );

    const idle = screen.getByText('Save the book');

    expect(idle).toHaveAttribute('aria-hidden', 'true');
    expect(idle).toHaveClass('invisible');
  });

  it('cannot submit twice while pending, and keeps the focus', async () => {
    const onSubmit = submitSpy();
    const onClick = vi.fn();
    const form = (pending: boolean) => (
      <form onSubmit={onSubmit}>
        <input aria-label="Title" />
        <Button
          type="submit"
          pending={pending}
          pendingText="Saving"
          onClick={onClick}
        >
          Save
        </Button>
      </form>
    );
    const { rerender } = render(form(false));
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(onSubmit).toHaveBeenCalledTimes(1);

    rerender(form(true));
    const button = screen.getByRole('button', { name: 'Saving' });
    expect(button).toHaveFocus();
    await userEvent.click(button);
    await userEvent.keyboard('{Enter}');
    await userEvent.keyboard(' ');
    await userEvent.type(screen.getByRole('textbox'), 'x{Enter}');

    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('offers a large size', () => {
    render(<Button size="lg">Borrow</Button>);

    expect(screen.getByRole('button')).toHaveClass(
      'min-h-(--control-large-height)',
    );
  });
});
