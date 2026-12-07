import React from 'react';
import { twMerge } from 'tailwind-merge';
import Button from './Button';

export function EmptyState({
  icon: Icon,
  eyebrow = '// empty',
  title,
  description,
  actionLabel,
  onAction,
  secondaryAction,
  className,
}) {
  return (
    <div
      className={twMerge(
        'bg-panel border border-dashed border-line rounded-xl px-6 py-10 text-center flex flex-col items-center justify-center',
        className
      )}
    >
      {Icon && (
        <div className="w-10 h-10 rounded-lg border border-line bg-panel-2 flex items-center justify-center text-accent mb-4">
          {React.isValidElement(Icon) ? (
            Icon
          ) : (
            <Icon className="w-5 h-5" aria-hidden="true" />
          )}
        </div>
      )}
      {eyebrow && (
        <p className="font-mono text-xs text-accent mb-1.5">{eyebrow}</p>
      )}
      {title && (
        <h3 className="font-sans text-lg font-bold text-ink tracking-tight mb-1.5">
          {title}
        </h3>
      )}
      {description && (
        <p className="font-sans text-sm text-muted max-w-md mx-auto mb-5">
          {description}
        </p>
      )}
      {(actionLabel || secondaryAction) && (
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          {actionLabel && onAction && (
            <Button size="sm" onClick={onAction}>
              {actionLabel}
            </Button>
          )}
          {secondaryAction}
        </div>
      )}
    </div>
  );
}

export default EmptyState;
