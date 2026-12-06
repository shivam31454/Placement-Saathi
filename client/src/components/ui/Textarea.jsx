import React, { useId } from 'react';
import { twMerge } from 'tailwind-merge';

export const Textarea = React.forwardRef(
  ({ className, error, label, hint, id, rows = 4, ...props }, ref) => {
    const generatedId = useId();
    const textareaId = id || generatedId;
    const errorId = `${textareaId}-error`;

    return (
      <div className="w-full">
        {label && (
          <label
            htmlFor={textareaId}
            className="block font-mono text-xs uppercase tracking-wider text-muted mb-1.5"
          >
            {label}
          </label>
        )}
        <textarea
          id={textareaId}
          ref={ref}
          rows={rows}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={error ? errorId : undefined}
          className={twMerge(
            'w-full px-3.5 py-2.5 bg-[var(--panel2)] border border-line rounded-lg font-sans text-sm text-ink',
            'placeholder:text-muted transition-colors duration-150 resize-y',
            'focus:outline-none focus:border-accent',
            'disabled:opacity-50 disabled:cursor-not-allowed',
            error && 'border-bad focus:border-bad',
            className
          )}
          {...props}
        />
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

Textarea.displayName = 'Textarea';

export default Textarea;
