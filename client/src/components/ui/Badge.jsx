import React from 'react';
import { twMerge } from 'tailwind-merge';

const variants = {
  neutral: 'bg-panel-2 text-muted border-line',
  accent: 'bg-accent-soft text-accent border-accent',
  good: 'bg-good-soft text-good border-good',
  warn: 'bg-warn-soft text-warn border-warn',
  bad: 'bg-bad-soft text-bad border-bad',
  info: 'bg-info-soft text-info border-info',
  // Semantic aliases
  success: 'bg-good-soft text-good border-good',
  warning: 'bg-warn-soft text-warn border-warn',
  danger: 'bg-bad-soft text-bad border-bad',
};

export function Badge({ className, variant = 'neutral', children, ...props }) {
  return (
    <span
      className={twMerge(
        'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border font-mono text-xs font-medium whitespace-nowrap',
        variants[variant] || variants.neutral,
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}

export default Badge;
