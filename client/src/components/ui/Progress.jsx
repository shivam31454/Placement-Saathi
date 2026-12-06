import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { twMerge } from 'tailwind-merge';

const barColors = {
  accent: 'bg-accent',
  good: 'bg-good',
  warn: 'bg-warn',
  bad: 'bg-bad',
  info: 'bg-info',
  // Semantic aliases
  success: 'bg-good',
  warning: 'bg-warn',
  danger: 'bg-bad',
};

const MotionDiv = motion.div;

export function Progress({
  value = 0,
  max = 100,
  variant = 'accent',
  label,
  showValue = false,
  statusText,
  statusVariant,
  className,
}) {
  const shouldReduceMotion = useReducedMotion();
  const clamped = Math.max(0, Math.min(100, max > 0 ? (value / max) * 100 : 0));

  const statusTextColor =
    statusVariant === 'good' || statusVariant === 'success'
      ? 'text-good'
      : statusVariant === 'warn' || statusVariant === 'warning'
      ? 'text-warn'
      : statusVariant === 'bad' || statusVariant === 'danger'
      ? 'text-bad'
      : statusVariant === 'info'
      ? 'text-info'
      : 'text-muted';

  return (
    <div className={twMerge('w-full', className)}>
      {(label || showValue || statusText) && (
        <div className="flex items-center justify-between gap-2 mb-1.5 font-mono text-xs">
          {label && <span className="text-ink font-medium">{label}</span>}
          <span className={twMerge('tabular-nums font-medium', statusTextColor)}>
            {statusText || (showValue ? `${Math.round(clamped)}%` : '')}
          </span>
        </div>
      )}
      <div
        role="progressbar"
        aria-valuenow={Math.round(clamped)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label || 'Progress'}
        className="w-full h-2 bg-line rounded overflow-hidden"
      >
        <MotionDiv
          initial={shouldReduceMotion ? { width: `${clamped}%` } : { width: 0 }}
          animate={{ width: `${clamped}%` }}
          transition={shouldReduceMotion ? { duration: 0 } : { duration: 0.35, ease: 'easeOut' }}
          className={twMerge('h-full rounded', barColors[variant] || barColors.accent)}
        />
      </div>
    </div>
  );
}

export default Progress;
