import { AlertDialog as AlertDialogPrimitive } from '@base-ui/react/alert-dialog';
import { cn } from 'cn';
import type { ComponentProps } from 'react';

import { Button } from './button';

/**
 * A confirmation that cannot be dismissed by pressing outside it. Escape and
 * its two buttons close it, and focus returns to the control that opened it.
 */
function AlertDialog(props: AlertDialogPrimitive.Root.Props) {
  return <AlertDialogPrimitive.Root {...props} />;
}

/** The control that opens the dialog. */
function AlertDialogTrigger(props: AlertDialogPrimitive.Trigger.Props) {
  return (
    <AlertDialogPrimitive.Trigger data-slot="alert-dialog-trigger" {...props} />
  );
}

/**
 * The dialog box over its backdrop. It is centered from all four edges, so
 * neither page direction needs its own rule.
 */
function AlertDialogContent({
  className,
  ...props
}: Omit<AlertDialogPrimitive.Popup.Props, 'className'> & {
  className?: string;
}) {
  return (
    <AlertDialogPrimitive.Portal>
      <AlertDialogPrimitive.Backdrop
        data-slot="alert-dialog-overlay"
        className="fixed inset-0 z-50 bg-foreground/50"
      />
      <AlertDialogPrimitive.Popup
        data-slot="alert-dialog-content"
        className={cn(
          'fixed inset-0 z-50 m-auto flex h-fit max-h-[calc(100%-2rem)] w-[calc(100%-2rem)] max-w-md flex-col gap-6 overflow-y-auto border-(length:--stroke-display) border-border bg-popover p-6 text-popover-foreground shadow-elevated',
          className,
        )}
        {...props}
      />
    </AlertDialogPrimitive.Portal>
  );
}

/** Holds the title and description together. */
function AlertDialogHeader({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      data-slot="alert-dialog-header"
      className={cn('flex flex-col gap-2 text-start', className)}
      {...props}
    />
  );
}

/** The buttons, in the order they are reached by keyboard: cancel first. */
function AlertDialogFooter({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      data-slot="alert-dialog-footer"
      className={cn(
        'flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:justify-end',
        className,
      )}
      {...props}
    />
  );
}

/** Names the dialog. */
function AlertDialogTitle({
  className,
  ...props
}: ComponentProps<typeof AlertDialogPrimitive.Title>) {
  return (
    <AlertDialogPrimitive.Title
      data-slot="alert-dialog-title"
      className={cn('text-2xl leading-normal font-bold', className)}
      {...props}
    />
  );
}

/** Says what will happen; read along with the title. */
function AlertDialogDescription({
  className,
  ...props
}: ComponentProps<typeof AlertDialogPrimitive.Description>) {
  return (
    <AlertDialogPrimitive.Description
      data-slot="alert-dialog-description"
      className={cn('text-base text-popover-foreground', className)}
      {...props}
    />
  );
}

type CloseButtonProps = Omit<
  AlertDialogPrimitive.Close.Props,
  'className' | 'render'
> & {
  className?: string;
  variant?: ComponentProps<typeof Button>['variant'];
};

/**
 * Confirms and closes. When the dialog has to wait for a result, control `open`
 * and put a pending `Button` here instead.
 */
function AlertDialogAction({
  variant = 'primary',
  ...props
}: CloseButtonProps) {
  return (
    <AlertDialogPrimitive.Close
      data-slot="alert-dialog-action"
      render={<Button variant={variant} />}
      {...props}
    />
  );
}

/** Closes without doing anything. Write it first, so keyboard focus starts here. */
function AlertDialogCancel({
  variant = 'secondary',
  ...props
}: CloseButtonProps) {
  return (
    <AlertDialogPrimitive.Close
      data-slot="alert-dialog-cancel"
      render={<Button variant={variant} />}
      {...props}
    />
  );
}

export {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
};
