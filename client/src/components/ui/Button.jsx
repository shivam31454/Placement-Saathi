import React from 'react';
import { Loader2 } from 'lucide-react';
import { twMerge } from 'tailwind-merge';

const variants = {
  primary:
    'bg-accent text-accent-ink border border-accent font-mono font-bold hover:-translate-y-px active:translate-y-0',
  secondary:
    'bg-panel text-ink border border-line font-mono font-bold hover:border-accent',
  outline:
    'bg-transparent text-ink border border-line font-mono font-medium hover:border-accent hover:text-accent',
  ghost:
    'bg-transparent text-muted border border-transparent font-sans font-medium hover:text-ink hover:bg-panel-2',
  danger:
    'bg-transparent text-bad border border-bad font-mono font-bold hover:bg-bad hover:text-canvas',
};

const sizes = {
  sm: 'px-3 py-1.5 text-xs gap-1.5',
  md: 'px-4 py-2 text-sm gap-2',
  lg: 'px-5 py-2.5 text-sm gap-2',
  icon: 'p-2',
};

export function Button({
  className,
  variant = 'primary',
  size = 'md',
  isLoading = false,
  icon: Icon,
  children,
  disabled,
  ...props
}) {
  const isDisabled = disabled || isLoading;

  return (
    <button
      disabled={isDisabled}
      aria-busy={isLoading || undefined}
      className={twMerge(
        'inline-flex items-center justify-center rounded-lg transition-all duration-150 select-none',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-[3px] focus-visible:ring-offset-canvas',
        'disabled:opacity-50 disabled:pointer-events-none',
        variants[variant] || variants.primary,
        sizes[size] || sizes.md,
        className
      )}
      {...props}
    >
      {isLoading && <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />}
      {!isLoading &&
        Icon &&
        (React.isValidElement(Icon) ? (
          Icon
        ) : (
          <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
        ))}
      {children}
    </button>
  );
}

export default Button;
