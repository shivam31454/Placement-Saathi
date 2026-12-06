import React from 'react';
import { twMerge } from 'tailwind-merge';

export function Skeleton({ className, ...props }) {
  return (
    <div
      aria-hidden="true"
      className={twMerge(
        'bg-panel-2 border border-line rounded-lg animate-pulse',
        className
      )}
      {...props}
    />
  );
}

export default Skeleton;
