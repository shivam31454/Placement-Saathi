import React from 'react';
import { twMerge } from 'tailwind-merge';

const sizes = {
  sm: 'w-7 h-7 text-xs',
  md: 'w-9 h-9 text-xs',
  lg: 'w-12 h-12 text-sm',
  xl: 'w-16 h-16 text-lg',
};

const statusColors = {
  online: 'bg-good',
  good: 'bg-good',
  warn: 'bg-warn',
  warning: 'bg-warn',
  bad: 'bg-bad',
  danger: 'bg-bad',
  offline: 'bg-muted',
};

export function Avatar({
  name = 'User',
  src,
  size = 'md',
  status,
  className,
}) {
  const initial = (name || 'U').trim().charAt(0).toUpperCase();

  return (
    <div
      className={twMerge(
        'relative inline-flex items-center justify-center rounded-full border border-line bg-panel-2 text-ink font-mono font-bold select-none shrink-0',
        sizes[size] || sizes.md,
        className
      )}
      aria-label={name}
    >
      {src ? (
        <img
          src={src}
          alt={name}
          className="w-full h-full object-cover rounded-full"
        />
      ) : (
        <span>{initial}</span>
      )}
      {status && (
        <span
          aria-label={`Status: ${status}`}
          className={twMerge(
            'absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2 border-panel',
            statusColors[status] || statusColors.online
          )}
        />
      )}
    </div>
  );
}

export default Avatar;
