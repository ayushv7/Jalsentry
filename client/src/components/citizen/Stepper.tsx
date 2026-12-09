import React from 'react';
import { Check } from 'lucide-react';
import { cn, focusRing } from '../../lib/cn';

interface StepperProps {
  steps: string[];
  current: number;
  onSelect: (step: number) => void;
  label: string;
}

export const Stepper: React.FC<StepperProps> = ({ steps, current, onSelect, label }) => (
  <nav aria-label={label}>
    <ol className="grid" style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}>
      {steps.map((name, idx) => {
        const number = idx + 1;
        const done = number < current;
        const active = number === current;
        return (
          <li key={name} className="relative flex justify-center">
            {idx > 0 && (
              <span
                aria-hidden="true"
                style={{ left: 'calc(-50% + 1.5rem)', right: 'calc(50% + 1.5rem)' }}
                className={cn('absolute top-4 h-0.5', number <= current ? 'bg-primary' : 'bg-border-strong')}
              />
            )}
            <button
              type="button"
              onClick={() => onSelect(number)}
              aria-current={active ? 'step' : undefined}
              className={cn('relative flex min-h-11 w-full min-w-0 flex-col items-center gap-2 rounded-lg', focusRing)}
            >
              <span
                className={cn(
                  'flex h-8 w-8 items-center justify-center rounded-full text-sm font-semibold',
                  done && 'bg-primary text-on-accent',
                  active && 'bg-primary text-on-accent ring-4 ring-primary-subtle',
                  !done && !active && 'border-2 border-border-strong bg-surface text-muted'
                )}
              >
                {done ? <Check className="h-4 w-4" aria-hidden="true" /> : number}
              </span>
              <span className={cn('w-full truncate px-1 text-center text-sm', active ? 'font-semibold text-fg' : 'text-muted')}>{name}</span>
            </button>
          </li>
        );
      })}
    </ol>
  </nav>
);
