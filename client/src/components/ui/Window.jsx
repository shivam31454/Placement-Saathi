import React from 'react';
import { twMerge } from 'tailwind-merge';

const paddings = {
  none: 'p-0',
  sm: 'p-4',
  md: 'p-5',
  lg: 'p-6',
};

export function Window({
  filename = 'panel.tsx',
  headerRight,
  padding = 'md',
  className,
  bodyClassName,
  children,
  ...props
}) {
  return (
    <div
      className={twMerge(
        'bg-panel text-ink border border-line rounded-xl overflow-hidden shadow-window',
        className
      )}
      {...props}
    >
      <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 bg-panel-2 border-b border-line">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="w-2.5 h-2.5 rounded-full bg-line shrink-0" aria-hidden="true" />
          <span className="w-2.5 h-2.5 rounded-full bg-line shrink-0" aria-hidden="true" />
          <span className="w-2.5 h-2.5 rounded-full bg-line shrink-0" aria-hidden="true" />
          <span className="ml-2 font-mono text-xs text-muted truncate">{filename}</span>
        </div>
        {headerRight && <div className="flex items-center gap-2 shrink-0">{headerRight}</div>}
      </div>
      <div className={twMerge(paddings[padding] || paddings.md, bodyClassName)}>
        {children}
      </div>
    </div>
  );
}

export default Window;
