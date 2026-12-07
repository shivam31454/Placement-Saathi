import React from 'react';
import { twMerge } from 'tailwind-merge';

const paddings = {
  none: 'p-0',
  sm: 'p-4',
  md: 'p-5',
  lg: 'p-6',
};

export function Card({
  className,
  children,
  hover = false,
  featured = false,
  padding = 'md',
  ...props
}) {
  return (
    <div
      className={twMerge(
        'bg-panel text-ink border border-line rounded-xl transition-colors duration-150',
        paddings[padding] || paddings.md,
        featured && 'border-accent/60 shadow-window',
        hover && 'hover:border-accent',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export default Card;
