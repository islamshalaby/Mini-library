import { cn } from 'cn';
import { CircleCheck, Info, OctagonAlert, TriangleAlert } from 'lucide-react';
import type { ComponentProps, ReactNode } from 'react';

const icons = {
  info: Info,
  success: CircleCheck,
  warning: TriangleAlert,
  error: OctagonAlert,
};

type AlertProps = Omit<ComponentProps<'div'>, 'title' | 'role'> & {
  variant?: keyof typeof icons;
  /** Names the problem or result in words; the icon never carries it alone. */
  title: ReactNode;
};

/**
 * A persistent message. An error is announced at once; every other variant
 * waits for a pause. Any next action goes in the children.
 */
function Alert({
  className,
  variant = 'info',
  title,
  children,
  ...props
}: AlertProps) {
  const Icon = icons[variant];

  return (
    <div
      data-slot="alert"
      data-variant={variant}
      role={variant === 'error' ? 'alert' : 'status'}
      className={cn(
        'flex w-full items-start gap-3 border-(length:--stroke-control) border-border bg-card p-4 text-start text-base text-card-foreground',
        variant === 'error' &&
          'border-(length:--stroke-double) border-double p-3',
        className,
      )}
      {...props}
    >
      <Icon aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
      <div className="flex min-w-0 flex-col gap-1">
        <p className="font-bold">{title}</p>
        <div>{children}</div>
      </div>
    </div>
  );
}

export { Alert };
