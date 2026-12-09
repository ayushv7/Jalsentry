import React from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '../../lib/cn';

export type BadgeVariant =
  | 'neutral'
  | 'primary'
  | 'success'
  | 'warning'
  | 'danger'
  | 'critical'
  | 'high'
  | 'medium'
  | 'low';

const variantClass: Record<BadgeVariant, string> = {
  neutral: 'bg-surface-muted text-muted',
  primary: 'bg-primary-subtle text-primary',
  success: 'bg-success-subtle text-success',
  warning: 'bg-warning-subtle text-warning',
  danger: 'bg-danger-subtle text-danger',
  critical: 'bg-risk-critical-subtle text-risk-critical',
  high: 'bg-risk-high-subtle text-risk-high',
  medium: 'bg-risk-medium-subtle text-risk-medium',
  low: 'bg-risk-low-subtle text-risk-low',
};

interface BadgeProps {
  variant?: BadgeVariant;
  icon?: LucideIcon;
  mono?: boolean;
  className?: string;
  children: React.ReactNode;
}

export const Badge: React.FC<BadgeProps> = ({ variant = 'neutral', icon: Icon, mono, className, children }) => (
  <span
    className={cn(
      'inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-medium',
      mono && 'font-mono',
      variantClass[variant],
      className
    )}
  >
    {Icon && <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />}
    {children}
  </span>
);
