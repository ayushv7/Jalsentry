import React from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn, focusRing } from '../../lib/cn';

export interface SegmentOption<T extends string> {
  value: T;
  label: React.ReactNode;
  icon?: LucideIcon;
  count?: number;
}

interface SegmentedControlProps<T extends string> {
  options: SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  label: string;
  fullWidth?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const segmentSize = {
  sm: 'h-7 px-3 text-sm',
  md: 'h-8 px-3 text-sm',
  lg: 'h-11 px-3 text-base',
};

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  label,
  fullWidth,
  size = 'md',
  className,
}: SegmentedControlProps<T>) {
  return (
    <div className={cn('max-w-full overflow-x-auto scrollbar-none', fullWidth ? 'w-full' : 'w-fit', className)}>
      <div
        role="tablist"
        aria-label={label}
        className={cn('flex min-w-max gap-1 rounded-lg bg-surface-muted p-1', fullWidth && 'w-full')}
      >
        {options.map((opt) => {
          const active = opt.value === value;
          const Icon = opt.icon;
          return (
            <button
              key={opt.value}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onChange(opt.value)}
              className={cn(
                'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md font-medium transition-colors',
                focusRing,
                segmentSize[size],
                fullWidth && 'flex-1',
                active ? 'bg-surface font-semibold text-fg' : 'text-muted hover:text-fg'
              )}
            >
              {Icon && <Icon className={cn('hidden h-4 w-4 shrink-0 sm:block', active && 'text-primary')} aria-hidden="true" />}
              <span>{opt.label}</span>
              {opt.count !== undefined && (
                <span
                  className={cn(
                    'rounded-full px-2 font-mono text-xs tabular-nums',
                    active ? 'bg-primary text-on-accent' : 'bg-surface text-muted'
                  )}
                >
                  {opt.count}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
