import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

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
} from './alert-dialog';
import { Button } from './button';

/** A synthetic confirmation, with its opener. */
function DeleteConfirmation({ onConfirm }: { onConfirm?: () => void }) {
  return (
    <AlertDialog>
      <AlertDialogTrigger render={<Button variant="secondary" />}>
        Delete
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete this book?</AlertDialogTitle>
          <AlertDialogDescription>
            Its loan history stays.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Keep it</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm}>Delete book</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

/** Opens the dialog from the keyboard and returns the control that did it. */
async function open() {
  const opener = screen.getByRole('button', { name: 'Delete' });
  opener.focus();
  await userEvent.keyboard('{Enter}');
  await screen.findByRole('alertdialog');
  return opener;
}

/** Waits until the dialog is gone and the focus is back. */
async function expectClosedWithFocusOn(element: HTMLElement) {
  await waitFor(() => {
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(element).toHaveFocus();
  });
}

describe('AlertDialog', () => {
  it('opens with a title and description, focus on the safe choice', async () => {
    render(<DeleteConfirmation />);
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();

    await open();
    const dialog = screen.getByRole('alertdialog');

    expect(dialog).toHaveAccessibleName('Delete this book?');
    expect(dialog).toHaveAccessibleDescription('Its loan history stays.');
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Keep it' })).toHaveFocus(),
    );
  });

  it('keeps the keyboard inside while open', async () => {
    render(<DeleteConfirmation />);
    await open();
    const dialog = screen.getByRole('alertdialog');

    for (let presses = 0; presses < 4; presses += 1) {
      await userEvent.tab();
      await waitFor(() =>
        expect(dialog).toContainElement(document.activeElement as HTMLElement),
      );
    }
  });

  it('closes on Escape without confirming, and returns focus', async () => {
    const onConfirm = vi.fn();
    render(<DeleteConfirmation onConfirm={onConfirm} />);
    const opener = await open();

    await userEvent.keyboard('{Escape}');

    await expectClosedWithFocusOn(opener);
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('closes from the cancel button without confirming', async () => {
    const onConfirm = vi.fn();
    render(<DeleteConfirmation onConfirm={onConfirm} />);
    const opener = await open();

    await userEvent.click(screen.getByRole('button', { name: 'Keep it' }));

    await expectClosedWithFocusOn(opener);
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('confirms once and closes from the action button', async () => {
    const onConfirm = vi.fn();
    render(<DeleteConfirmation onConfirm={onConfirm} />);
    const opener = await open();

    await userEvent.click(screen.getByRole('button', { name: 'Delete book' }));

    await expectClosedWithFocusOn(opener);
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('stays open when the page behind it is pressed', async () => {
    render(<DeleteConfirmation />);
    await open();

    await userEvent.click(
      document.querySelector('[data-slot="alert-dialog-overlay"]')!,
    );

    expect(screen.getByRole('alertdialog')).toBeInTheDocument();
  });

  it('is centered without a physical side, and scrolls when tall', async () => {
    render(<DeleteConfirmation />);
    await open();
    const dialog = screen.getByRole('alertdialog');

    expect(dialog).toHaveClass('fixed', 'inset-0', 'm-auto', 'overflow-y-auto');
    expect(dialog.className).not.toMatch(/translate/);
  });
});
