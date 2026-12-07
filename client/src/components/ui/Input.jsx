import React, { useId } from 'react';
import { twMerge } from 'tailwind-merge';

export const Input = React.forwardRef(
  (
    {
      className,
      error,
      label,
      hint,
      endIcon,
      onEndIconClick,
      endIconLabel = 'Toggle input action',
      id,
      ...props
    },
    ref
  ) => {
    const generatedId = useId();
    const inputId = id || generatedId;
    const errorId = `${inputId}-error`;

    return (
      <div className="w-full">
        {label && (
          <label
            htmlFor={inputId}
            className="block font-mono text-xs uppercase tracking-wider text-muted mb-1.5"
          >
            {label}
          </label>
        )}
        <div className="relative">
          <input
            id={inputId}
            ref={ref}
            aria-invalid={error ? 'true' : undefined}
            aria-describedby={error ? errorId : undefined}
            className={twMerge(
              'w-full px-3.5 py-2.5 bg-panel-2 border border-line rounded-lg font-sans text-sm text-ink caret-accent',
              'placeholder:text-muted transition-colors duration-150',
              'hover:border-muted/60 focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/25',
              'disabled:opacity-50 disabled:cursor-not-allowed',
              endIcon && 'pr-10',
              error && 'border-bad focus:border-bad focus:ring-bad/25',
              className
            )}
            {...props}
          />
          {endIcon && (
            <button
              type="button"
              onClick={onEndIconClick}
              aria-label={endIconLabel}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded text-muted hover:text-ink transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent flex items-center justify-center"
            >
              {endIcon}
            </button>
          )}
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

Input.displayName = 'Input';

export default Input;
