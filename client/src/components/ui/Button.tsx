import React from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn, focusRing } from '../../lib/cn';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

const variantClass: Record<ButtonVariant, string> = {
  primary: 'bg-primary text-on-accent hover:bg-primary-hover',
  secondary: 'bg-surface text-fg border border-border-strong hover:bg-surface-muted',
  ghost: 'bg-transparent text-fg hover:bg-surface-muted',
  danger: 'bg-danger text-on-accent hover:bg-danger-hover',
};

const sizeClass: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 gap-2 text-sm',
  md: 'h-9 px-4 gap-2 text-sm',
  lg: 'h-11 px-5 gap-2 text-base',
};

const iconOnlySize: Record<ButtonSize, string> = {
  sm: 'h-8 w-8',
  md: 'h-9 w-9',
  lg: 'h-11 w-11',
};

const iconSize: Record<ButtonSize, string> = {
  sm: 'w-4 h-4',
  md: 'w-4 h-4',
  lg: 'w-5 h-5',
};

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: LucideIcon;
  iconRight?: LucideIcon;
  fullWidth?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    { variant = 'secondary', size = 'md', icon: Icon, iconRight: IconRight, fullWidth, className, children, type, ...rest },
    ref
  ) => (
    <button
      ref={ref}
      type={type ?? 'button'}
      className={cn(
        'inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-lg font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50',
        focusRing,
        variantClass[variant],
        sizeClass[size],
        fullWidth && 'w-full',
        className
      )}
      {...rest}
    >
      {Icon && <Icon className={cn(iconSize[size], 'shrink-0')} aria-hidden="true" />}
      {children !== undefined && <span className="truncate">{children}</span>}
      {IconRight && <IconRight className={cn(iconSize[size], 'shrink-0')} aria-hidden="true" />}
    </button>
  )
);
Button.displayName = 'Button';

interface IconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  icon: LucideIcon;
  label: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
}

export const IconButton: React.FC<IconButtonProps> = ({
  icon: Icon,
  label,
  variant = 'ghost',
  size = 'md',
  className,
  type,
  ...rest
}) => (
  <button
    type={type ?? 'button'}
    aria-label={label}
    title={label}
    className={cn(
      'inline-flex shrink-0 items-center justify-center rounded-lg transition-colors disabled:cursor-not-allowed disabled:opacity-50',
      focusRing,
      variantClass[variant],
      variant === 'ghost' && 'text-muted hover:text-fg',
      iconOnlySize[size],
      className
    )}
    {...rest}
  >
    <Icon className={iconSize[size]} aria-hidden="true" />
  </button>
);
