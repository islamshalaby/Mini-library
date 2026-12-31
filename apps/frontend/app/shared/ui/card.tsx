import { cn } from 'cn';
import type { ComponentProps } from 'react';

/** A framed group of information. It is not a control. */
function Card({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      data-slot="card"
      className={cn(
        'flex flex-col gap-4 border-(length:--stroke-control) border-border bg-card p-4 text-card-foreground',
        className,
      )}
      {...props}
    />
  );
}

/** Holds a card's title and description together. */
function CardHeader({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      data-slot="card-header"
      className={cn('flex flex-col gap-1', className)}
      {...props}
    />
  );
}

/** The card's heading, at the level that fits the page around it. */
function CardTitle({
  className,
  level = 2,
  ...props
}: ComponentProps<'h2'> & { level?: 2 | 3 | 4 }) {
  const Heading = `h${level}` as const;

  return (
    <Heading
      data-slot="card-title"
      className={cn('text-2xl leading-normal font-bold', className)}
      {...props}
    />
  );
}

/** Secondary text under the title. */
function CardDescription({ className, ...props }: ComponentProps<'p'>) {
  return (
    <p
      data-slot="card-description"
      className={cn('text-sm text-muted-foreground', className)}
      {...props}
    />
  );
}

/** The card's body. */
function CardContent({ className, ...props }: ComponentProps<'div'>) {
  return <div data-slot="card-content" className={cn(className)} {...props} />;
}

/** Actions or closing facts, wrapping when space runs out. */
function CardFooter({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      data-slot="card-footer"
      className={cn('flex flex-wrap items-center gap-2', className)}
      {...props}
    />
  );
}

export {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
};
