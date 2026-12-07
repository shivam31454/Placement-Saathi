import React from 'react';
import { twMerge } from 'tailwind-merge';

const toneClasses = {
  default: 'text-ink',
  accent: 'text-accent',
  good: 'text-good',
  warn: 'text-warn',
  bad: 'text-bad',
  info: 'text-info',
};

export function Stat({
  label,
  value,
  sublabel,
  icon: Icon,
  tone = 'default',
  className,
}) {
  return (
    <div className={twMerge('flex flex-col justify-between', className)}>
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <span className="font-mono text-xs uppercase tracking-wider text-muted">
          {label}
        </span>
        {Icon &&
          (React.isValidElement(Icon) ? (
            Icon
          ) : (
            <Icon className="w-4 h-4 text-muted shrink-0" aria-hidden="true" />
          ))}
      </div>
      <div
        className={twMerge(
          'font-mono text-3xl sm:text-4xl font-bold tracking-tight tabular-nums leading-none',
          toneClasses[tone] || toneClasses.default
        )}
      >
        {value}
      </div>
      {sublabel && (
        <p className="font-mono text-xs text-muted mt-2">{sublabel}</p>
      )}
    </div>
  );
}

export default Stat;
