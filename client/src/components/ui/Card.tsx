import React from 'react';
import { cn } from '../../lib/cn';

interface CardProps extends React.HTMLAttributes<HTMLElement> {
  as?: 'section' | 'div' | 'article';
  padded?: boolean;
}

export const Card: React.FC<CardProps> = ({ as: Tag = 'section', padded = true, className, children, ...rest }) => (
  <Tag className={cn('min-w-0 rounded-xl border border-border bg-surface', padded && 'p-4 sm:p-5', className)} {...rest}>
    {children}
  </Tag>
);

interface CardHeaderProps {
  title: React.ReactNode;
  description?: React.ReactNode;
  eyebrow?: React.ReactNode;
  actions?: React.ReactNode;
  as?: 'h2' | 'h3' | 'h4';
  size?: 'card' | 'section';
  className?: string;
}

export const CardHeader: React.FC<CardHeaderProps> = ({
  title,
  description,
  eyebrow,
  actions,
  as: Heading = 'h3',
  size = 'card',
  className,
}) => (
  <div className={cn('flex flex-col items-start gap-3 sm:flex-row sm:justify-between', className)}>
    <div className="min-w-0">
      {eyebrow && <div className="mb-1 flex flex-wrap items-center gap-2">{eyebrow}</div>}
      <Heading className={cn('font-semibold text-fg', size === 'section' ? 'text-base' : 'text-sm')}>{title}</Heading>
      {description && <div className="mt-1 text-sm text-muted">{description}</div>}
    </div>
    {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
  </div>
);

export const Divider: React.FC<{ className?: string }> = ({ className }) => (
  <hr className={cn('my-5 border-0 border-t border-border', className)} />
);

export const InsetPanel: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({ className, children, ...rest }) => (
  <div className={cn('rounded-lg bg-surface-muted p-4', className)} {...rest}>
    {children}
  </div>
);
