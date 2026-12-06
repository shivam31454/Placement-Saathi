import React, { useEffect, useId } from 'react';
import { X } from 'lucide-react';
import { twMerge } from 'tailwind-merge';

const maxWidths = {
  sm: 'max-w-md',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
};

export function Modal({
  isOpen,
  onClose,
  title,
  eyebrow,
  filename,
  children,
  footer,
  size = 'md',
  className,
}) {
  const titleId = useId();

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const barLabel = filename || eyebrow || 'dialog.modal';

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-canvas/80"
      role="dialog"
      aria-modal="true"
      aria-labelledby={title ? titleId : undefined}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div
        className={twMerge(
          'w-full bg-panel text-ink border border-line rounded-xl shadow-window overflow-hidden max-h-[90vh] flex flex-col',
          maxWidths[size] || maxWidths.md,
          className
        )}
      >
        <div className="px-4 py-2.5 border-b border-line bg-panel-2 flex items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="w-2.5 h-2.5 rounded-full bg-line shrink-0" aria-hidden="true" />
            <span className="w-2.5 h-2.5 rounded-full bg-line shrink-0" aria-hidden="true" />
            <span className="w-2.5 h-2.5 rounded-full bg-line shrink-0" aria-hidden="true" />
            <span className="ml-2 font-mono text-xs text-muted truncate">{barLabel}</span>
          </div>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="p-1 rounded text-muted hover:text-ink hover:bg-panel transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="p-6 overflow-y-auto flex-1">
          {title && (
            <h2 id={titleId} className="font-sans text-xl font-bold text-ink tracking-tight mb-3">
              {title}
            </h2>
          )}
          {children}
        </div>

        {footer && (
          <div className="px-6 py-3.5 border-t border-line bg-panel-2 flex items-center justify-end gap-2.5">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

export default Modal;
