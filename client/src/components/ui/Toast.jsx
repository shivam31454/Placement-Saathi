import React, { useState, useCallback } from 'react';
import { CheckCircle2, AlertTriangle, XCircle, Info, X } from 'lucide-react';
import { twMerge } from 'tailwind-merge';
import { ToastContext } from './toastContext';

const variantStyles = {
  default: 'bg-panel border-line text-ink',
  info: 'bg-panel border-info text-ink',
  good: 'bg-panel border-good text-ink',
  warn: 'bg-panel border-warn text-ink',
  bad: 'bg-panel border-bad text-ink',
  // Semantic aliases
  success: 'bg-panel border-good text-ink',
  warning: 'bg-panel border-warn text-ink',
  danger: 'bg-panel border-bad text-ink',
};

const variantIcons = {
  default: { Icon: Info, color: 'text-accent' },
  info: { Icon: Info, color: 'text-info' },
  good: { Icon: CheckCircle2, color: 'text-good' },
  warn: { Icon: AlertTriangle, color: 'text-warn' },
  bad: { Icon: XCircle, color: 'text-bad' },
  success: { Icon: CheckCircle2, color: 'text-good' },
  warning: { Icon: AlertTriangle, color: 'text-warn' },
  danger: { Icon: XCircle, color: 'text-bad' },
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toast = useCallback(
    ({ title, description, variant = 'default', duration = 4000 }) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, title, description, variant }]);
      if (duration > 0) {
        setTimeout(() => removeToast(id), duration);
      }
      return id;
    },
    [removeToast]
  );

  return (
    <ToastContext.Provider value={{ toast, removeToast }}>
      {children}
      <div
        aria-live="polite"
        aria-label="Notifications"
        className="fixed bottom-4 right-4 z-[80] flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2rem)] pointer-events-none"
      >
        {toasts.map((item) => {
          const { Icon, color } = variantIcons[item.variant] || variantIcons.default;
          return (
            <div
              key={item.id}
              role="status"
              className={twMerge(
                'pointer-events-auto border rounded-xl p-3.5 shadow-window flex items-start gap-3',
                variantStyles[item.variant] || variantStyles.default
              )}
            >
              <Icon className={twMerge('w-4 h-4 mt-0.5 shrink-0', color)} aria-hidden="true" />
              <div className="flex-1 min-w-0">
                {item.title && (
                  <p className="font-mono text-xs font-bold text-ink">{item.title}</p>
                )}
                {item.description && (
                  <p className="font-sans text-xs text-muted mt-0.5">{item.description}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => removeToast(item.id)}
                aria-label="Dismiss notification"
                className="p-1 rounded text-muted hover:text-ink transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export default ToastProvider;
