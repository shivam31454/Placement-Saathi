import React, { useId } from 'react';
import { ChevronDown } from 'lucide-react';
import { twMerge } from 'tailwind-merge';

export const Select = React.forwardRef(
  ({ className, error, label, hint, id, children, ...props }, ref) => {
    const generatedId = useId();
    const selectId = id || generatedId;
    const errorId = `${selectId}-error`;

    return (
      <div className="w-full">
        {label && (
          <label
            htmlFor={selectId}
            className="block font-mono text-xs uppercase tracking-wider text-muted mb-1.5"
          >
            {label}
          </label>
        )}
        <div className="relative">
          <select
            id={selectId}
            ref={ref}
            aria-invalid={error ? 'true' : undefined}
            aria-describedby={error ? errorId : undefined}
            className={twMerge(
              'w-full appearance-none pl-3.5 pr-9 py-2.5 bg-[var(--panel2)] border border-line rounded-lg font-sans text-sm text-ink',
              'transition-colors duration-150 cursor-pointer',
              'focus:outline-none focus:border-accent',
              'disabled:opacity-50 disabled:cursor-not-allowed',
              error && 'border-bad focus:border-bad',
              className
            )}
            {...props}
          >
            {children}
          </select>
          <ChevronDown
            className="w-4 h-4 text-muted pointer-events-none absolute right-3 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
        </div>
        {hint && !error && (
          <p className="mt-1.5 font-mono text-xs text-muted">{hint}</p>
        )}
        {error && (
          <p id={errorId} role="alert" className="mt-1.5 font-mono text-xs text-bad">
            {error}
          </p>
        )}
      </div>
    );
  }
);

Select.displayName = 'Select';

export default Select;
