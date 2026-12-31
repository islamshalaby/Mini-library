import { cn } from 'cn';
import { CircleAlert } from 'lucide-react';
import { useId, type ReactNode } from 'react';

/** What a control needs so that the field's texts belong to it. */
interface FieldControlProps {
  id: string;
  'aria-describedby'?: string;
  'aria-invalid'?: true;
}

interface FieldProps {
  label: ReactNode;
  /** Help that stays visible, with or without an error. */
  description?: ReactNode;
  /** Already translated message; its presence makes the control invalid. */
  error?: ReactNode;
  className?: string;
  children: (control: FieldControlProps) => ReactNode;
}

/**
 * A labeled form field. The links between label, help, error and control are
 * written while rendering, so the server HTML already carries them.
 */
export function Field({
  label,
  description,
  error,
  className,
  children,
}: FieldProps) {
  const id = useId();
  const descriptionId = description ? `${id}-description` : undefined;
  const errorId = error ? `${id}-error` : undefined;

  return (
    <div data-slot="field" className={cn('flex flex-col gap-2', className)}>
      <label htmlFor={id} className="self-start text-base font-bold">
        {label}
      </label>
      {children({
        id,
        'aria-describedby':
          [descriptionId, errorId].filter(Boolean).join(' ') || undefined,
        'aria-invalid': error ? true : undefined,
      })}
      {description ? (
        <p id={descriptionId} className="text-sm text-muted-foreground">
          {description}
        </p>
      ) : null}
      {error ? (
        <p
          id={errorId}
          data-slot="field-error"
          className="flex items-start gap-2 border-s-4 border-border ps-2 text-sm font-bold"
        >
          <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <span>{error}</span>
        </p>
      ) : null}
    </div>
  );
}
