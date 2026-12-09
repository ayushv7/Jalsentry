import React, { useId } from 'react';
import { cn, focusRing } from '../../lib/cn';

export type ControlSize = 'md' | 'lg';

const controlBase =
  'w-full rounded-lg border border-border-strong bg-surface text-fg placeholder:text-muted transition-colors disabled:bg-surface-muted read-only:bg-surface-muted';

const controlSize: Record<ControlSize, string> = {
  md: 'h-9 px-3 text-sm',
  lg: 'h-11 px-3 text-base',
};

export function controlClass(size: ControlSize = 'md', extra?: string): string {
  return cn(controlBase, focusRing, 'focus-visible:ring-offset-0', controlSize[size], extra);
}

type InputProps = React.InputHTMLAttributes<HTMLInputElement> & { fieldSize?: ControlSize; mono?: boolean };

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ fieldSize = 'md', mono, className, ...rest }, ref) => (
    <input ref={ref} className={controlClass(fieldSize, cn(mono && 'font-mono', className))} {...rest} />
  )
);
Input.displayName = 'Input';

type SelectProps = React.SelectHTMLAttributes<HTMLSelectElement> & { fieldSize?: ControlSize };

export const Select: React.FC<SelectProps> = ({ fieldSize = 'md', className, children, ...rest }) => (
  <select className={controlClass(fieldSize, cn('cursor-pointer pr-8', className))} {...rest}>
    {children}
  </select>
);

type TextareaProps = React.TextareaHTMLAttributes<HTMLTextAreaElement> & { fieldSize?: ControlSize };

export const Textarea: React.FC<TextareaProps> = ({ fieldSize = 'md', className, ...rest }) => (
  <textarea
    className={cn(
      controlBase,
      focusRing,
      'focus-visible:ring-offset-0 px-3 py-2',
      fieldSize === 'lg' ? 'text-base' : 'text-sm',
      className
    )}
    {...rest}
  />
);

interface FieldProps {
  label: React.ReactNode;
  hint?: React.ReactNode;
  error?: React.ReactNode;
  className?: string;
  children: React.ReactElement<{ id?: string; 'aria-describedby'?: string; 'aria-invalid'?: boolean }>;
}

export const Field: React.FC<FieldProps> = ({ label, hint, error, className, children }) => {
  const autoId = useId();
  const id = children.props.id ?? autoId;
  const hintId = `${id}-hint`;
  const describedBy = error || hint ? hintId : undefined;

  return (
    <div className={cn('min-w-0', className)}>
      <label htmlFor={id} className="mb-1 block text-xs font-medium text-muted">
        {label}
      </label>
      {React.cloneElement(children, {
        id,
        'aria-describedby': describedBy,
        'aria-invalid': error ? true : undefined,
      })}
      {(error || hint) && (
        <p id={hintId} className={cn('mt-1 text-xs', error ? 'text-danger' : 'text-muted')}>
          {error || hint}
        </p>
      )}
    </div>
  );
};
