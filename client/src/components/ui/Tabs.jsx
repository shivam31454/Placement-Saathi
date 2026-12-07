import React from 'react';
import { twMerge } from 'tailwind-merge';

export function Tabs({ items = [], value, onChange, className, size = 'md' }) {
  return (
    <div
      role="tablist"
      className={twMerge(
        'inline-flex items-center bg-panel-2 border border-line rounded-lg p-1 gap-1',
        className
      )}
    >
      {items.map((item) => {
        const isActive = item.value === value;
        const Icon = item.icon;
        return (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={isActive}
            disabled={item.disabled}
            onClick={() => onChange?.(item.value)}
            className={twMerge(
              'inline-flex items-center justify-center gap-1.5 rounded-md font-mono text-xs font-medium transition-colors duration-150',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-[2px] focus-visible:ring-offset-panel-2',
              'disabled:opacity-50 disabled:cursor-not-allowed',
              size === 'sm' ? 'px-2.5 py-1' : 'px-3 py-1.5',
              isActive
                ? 'bg-panel text-accent border border-line'
                : 'text-muted border border-transparent hover:text-ink'
            )}
          >
            {Icon && <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
            <span>{item.label}</span>
          </button>
        );
      })}
    </div>
  );
}

export default Tabs;
