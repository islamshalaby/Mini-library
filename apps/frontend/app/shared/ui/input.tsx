import { Input as InputPrimitive } from '@base-ui/react/input';
import { cn } from 'cn';
import type { ComponentProps } from 'react';

/**
 * A single-line text control. An invalid one turns its frame dashed, which
 * needs no color and moves nothing.
 */
function Input({ className, ...props }: ComponentProps<'input'>) {
  return (
    <InputPrimitive
      data-slot="input"
      className={cn(
        'focus-frame min-h-(--control-min-height) w-full min-w-0 border-(length:--stroke-control) border-input bg-background px-3 py-2 text-base text-foreground placeholder:text-muted-foreground',
        'aria-invalid:border-dashed',
        'disabled:cursor-not-allowed disabled:border-disabled-foreground disabled:bg-disabled-background disabled:text-disabled-foreground',
        className,
      )}
      {...props}
    />
  );
}

export { Input };
