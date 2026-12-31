import { Button as ButtonPrimitive } from '@base-ui/react/button';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from 'cn';
import { LoaderCircle, TriangleAlert } from 'lucide-react';
import type { ComponentProps, ReactNode } from 'react';

const buttonVariants = cva(
  [
    'focus-frame inline-flex max-w-full min-w-(--control-min-height) cursor-pointer items-center justify-center gap-2 border-(length:--stroke-control) text-center text-base font-bold select-none',
    'transition-[color,background-color,border-color] duration-(--motion-duration) motion-reduce:transition-none',
    'aria-disabled:cursor-progress',
    'disabled:cursor-not-allowed disabled:border-disabled-foreground disabled:bg-disabled-background disabled:text-disabled-foreground disabled:shadow-none',
    '[&_svg]:size-5 [&_svg]:shrink-0',
  ],
  {
    variants: {
      variant: {
        primary:
          'border-primary bg-primary text-primary-foreground shadow-halo enabled:not-aria-disabled:hover:bg-primary-hover enabled:not-aria-disabled:active:bg-primary-pressed enabled:not-aria-disabled:active:shadow-pressed',
        secondary:
          'border-border bg-background text-foreground shadow-brutal enabled:not-aria-disabled:hover:bg-accent enabled:not-aria-disabled:active:shadow-pressed',
        // At rest it takes the text color of its surface, so it can be read on
        // black too; its own light surfaces bring the dark text back.
        quiet:
          'border-transparent bg-transparent text-inherit underline-offset-4 enabled:not-aria-disabled:hover:bg-accent enabled:not-aria-disabled:hover:text-foreground enabled:not-aria-disabled:hover:underline enabled:not-aria-disabled:active:bg-secondary enabled:not-aria-disabled:active:text-foreground',
        destructive:
          'border-(length:--stroke-double) border-double border-destructive bg-background text-foreground enabled:not-aria-disabled:hover:bg-accent enabled:not-aria-disabled:active:bg-secondary',
      },
      size: {
        default: 'min-h-(--control-min-height) px-4 py-2',
        lg: 'min-h-(--control-large-height) px-6 py-3',
      },
    },
    // The heavier frame takes its width from the padding, not from the size.
    compoundVariants: [
      { variant: 'destructive', size: 'default', className: 'px-3 py-1' },
      { variant: 'destructive', size: 'lg', className: 'px-5 py-2' },
    ],
    defaultVariants: { variant: 'primary', size: 'default' },
  },
);

/** A pending button always says what it is doing. */
type PendingProps =
  | { pending: boolean; pendingText: ReactNode }
  | { pending?: never; pendingText?: never };

type ButtonProps = Omit<ComponentProps<typeof ButtonPrimitive>, 'className'> &
  VariantProps<typeof buttonVariants> &
  PendingProps & { className?: string };

/** Both texts share one cell, so the button keeps the size of the longer one. */
const textCell = 'col-start-1 row-start-1 flex items-center justify-center';

/**
 * The one button of the application. It does not submit unless it is given
 * `type="submit"`. While `pending` it keeps the focus but ignores activation,
 * so one action cannot be sent twice.
 */
function Button({
  className,
  variant = 'primary',
  size = 'default',
  disabled = false,
  pending = false,
  pendingText,
  children,
  ...props
}: ButtonProps) {
  const label = (
    <>
      {variant === 'destructive' && <TriangleAlert aria-hidden="true" />}
      {children}
    </>
  );

  return (
    <ButtonPrimitive
      data-slot="button"
      data-variant={variant}
      className={cn(buttonVariants({ variant, size }), className)}
      disabled={disabled || pending}
      focusableWhenDisabled={pending && !disabled}
      {...props}
    >
      {pendingText === undefined ? (
        label
      ) : (
        <span aria-live="polite" className="grid">
          <span
            aria-hidden={pending || undefined}
            className={cn(textCell, 'gap-2', pending && 'invisible')}
          >
            {label}
          </span>
          <span
            aria-hidden={!pending || undefined}
            className={cn(textCell, 'gap-2', !pending && 'invisible')}
          >
            <LoaderCircle
              aria-hidden="true"
              className="animate-spin motion-reduce:animate-none"
            />
            {pendingText}
          </span>
        </span>
      )}
    </ButtonPrimitive>
  );
}

export { Button };
