import { cn } from 'cn';
import type { ComponentProps } from 'react';

/** A data table that scrolls inside its own box instead of dropping columns. */
function Table({ className, ...props }: ComponentProps<'table'>) {
  return (
    <div data-slot="table-container" className="w-full overflow-x-auto">
      <table
        data-slot="table"
        className={cn('w-full border-collapse text-base', className)}
        {...props}
      />
    </div>
  );
}

/** The table's name, read before its cells. */
function TableCaption({ className, ...props }: ComponentProps<'caption'>) {
  return (
    <caption
      data-slot="table-caption"
      className={cn('pb-2 text-start text-lg font-bold', className)}
      {...props}
    />
  );
}

/** The row of column headers, set off by a heavier line. */
function TableHeader({ className, ...props }: ComponentProps<'thead'>) {
  return (
    <thead
      data-slot="table-header"
      className={cn('border-b-(length:--stroke-control) bg-muted', className)}
      {...props}
    />
  );
}

/** The data rows. */
function TableBody({ className, ...props }: ComponentProps<'tbody'>) {
  return (
    <tbody
      data-slot="table-body"
      className={cn('[&_tr:last-child]:border-b-0', className)}
      {...props}
    />
  );
}

/** One row, separated from the next by a thin line. */
function TableRow({ className, ...props }: ComponentProps<'tr'>) {
  return (
    <tr
      data-slot="table-row"
      className={cn(
        'border-b-(length:--stroke-separator) border-separator',
        className,
      )}
      {...props}
    />
  );
}

/** A header cell. It heads a column unless `scope="row"` says otherwise. */
function TableHead({
  className,
  scope = 'col',
  ...props
}: ComponentProps<'th'>) {
  return (
    <th
      data-slot="table-head"
      scope={scope}
      className={cn('px-3 py-2 text-start align-top font-bold', className)}
      {...props}
    />
  );
}

/** A data cell. */
function TableCell({ className, ...props }: ComponentProps<'td'>) {
  return (
    <td
      data-slot="table-cell"
      className={cn('px-3 py-2 text-start align-top', className)}
      {...props}
    />
  );
}

export {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
};
