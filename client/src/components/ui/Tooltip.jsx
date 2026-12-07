import React, { useState, useId } from 'react';
import { twMerge } from 'tailwind-merge';

const positions = {
  top: 'bottom-full left-1/2 -translate-x-1/2 mb-2',
  bottom: 'top-full left-1/2 -translate-x-1/2 mt-2',
  left: 'right-full top-1/2 -translate-y-1/2 mr-2',
  right: 'left-full top-1/2 -translate-y-1/2 ml-2',
};

export function Tooltip({ content, position = 'top', className, children }) {
  const [open, setOpen] = useState(false);
  const tooltipId = useId();

  if (!content) return children;

  return (
    <span
      className={twMerge('relative inline-flex items-center', className)}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
      aria-describedby={open ? tooltipId : undefined}
    >
      {children}
      {open && (
        <span
          id={tooltipId}
          role="tooltip"
          className={twMerge(
            'absolute z-[70] px-2.5 py-1 rounded-lg bg-panel-2 text-ink border border-line font-mono text-xs whitespace-nowrap pointer-events-none shadow-window',
            positions[position] || positions.top
          )}
        >
          {content}
        </span>
      )}
    </span>
  );
}

export default Tooltip;
