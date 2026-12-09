import React from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '../../lib/cn';

interface PageHeaderProps {
  title: React.ReactNode;
  description?: React.ReactNode;
  badge?: React.ReactNode;
  actions?: React.ReactNode;
}

export const PageHeader: React.FC<PageHeaderProps> = ({ title, description, badge, actions }) => (
  <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-end sm:justify-between">
    <div className="min-w-0">
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="text-2xl font-semibold text-fg">{title}</h1>
        {badge}
      </div>
      {description && <p className="mt-1 text-sm text-muted">{description}</p>}
    </div>
    {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
  </div>
);

interface StatTileProps {
  label: React.ReactNode;
  value: React.ReactNode;
  hint?: React.ReactNode;
  tone?: 'default' | 'danger' | 'success' | 'primary';
}

const toneClass = {
  default: 'text-fg',
  danger: 'text-danger',
  success: 'text-success',
  primary: 'text-primary',
};

export const StatTile: React.FC<StatTileProps> = ({ label, value, hint, tone = 'default' }) => (
  <div className="min-w-0 rounded-xl border border-border bg-surface p-3 sm:p-4">
    <p className="truncate text-xs font-medium text-muted">{label}</p>
    <p className={cn('mt-1 truncate text-lg font-semibold tabular-nums sm:text-2xl', toneClass[tone])}>{value}</p>
    {hint && <p className="mt-1 truncate text-xs text-muted">{hint}</p>}
  </div>
);

interface EmptyStateProps {
  icon?: LucideIcon;
  title: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({ icon: Icon, title, description, action, className }) => (
  <div className={cn('flex flex-col items-center gap-2 px-6 py-12 text-center', className)}>
    {Icon && (
      <div className="mb-1 flex h-10 w-10 items-center justify-center rounded-full bg-surface-muted text-muted">
        <Icon className="h-5 w-5" aria-hidden="true" />
      </div>
    )}
    <p className="text-sm font-semibold text-fg">{title}</p>
    {description && <p className="max-w-sm text-sm text-muted">{description}</p>}
    {action && <div className="mt-2">{action}</div>}
  </div>
);

interface CalloutProps {
  tone?: 'info' | 'success' | 'warning' | 'danger';
  icon?: LucideIcon;
  title?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
  children?: React.ReactNode;
}

const calloutTone = {
  info: 'bg-primary-subtle text-primary',
  success: 'bg-success-subtle text-success',
  warning: 'bg-warning-subtle text-warning',
  danger: 'bg-danger-subtle text-danger',
};

export const Callout: React.FC<CalloutProps> = ({ tone = 'info', icon: Icon, title, action, className, children }) => (
  <div
    role={tone === 'danger' || tone === 'warning' ? 'alert' : 'status'}
    className={cn(
      'flex flex-col items-start gap-3 rounded-lg p-4 text-sm sm:flex-row sm:items-center sm:justify-between',
      calloutTone[tone],
      className
    )}
  >
    <div className="flex min-w-0 items-start gap-3">
      {Icon && (
        <span className="flex h-5 shrink-0 items-center">
          <Icon className="h-4 w-4" aria-hidden="true" />
        </span>
      )}
      <div className="min-w-0">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div className={cn(!!title && 'mt-1')}>{children}</div>}
      </div>
    </div>
    {action && <div className="shrink-0">{action}</div>}
  </div>
);
