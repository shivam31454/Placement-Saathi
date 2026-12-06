import React from 'react';
import { twMerge } from 'tailwind-merge';

export function Table({ className, children, ...props }) {
  return (
    <div className="w-full overflow-x-auto border border-line rounded-xl bg-panel">
      <table
        className={twMerge('w-full border-collapse text-left text-sm', className)}
        {...props}
      >
        {children}
      </table>
    </div>
  );
}

export function TableHeader({ className, children, ...props }) {
  return (
    <thead
      className={twMerge(
        'bg-panel-2 border-b border-line sticky top-0 z-10',
        className
      )}
      {...props}
    >
      {children}
    </thead>
  );
}

export function TableBody({ className, children, ...props }) {
  return (
    <tbody className={twMerge('divide-y divide-line', className)} {...props}>
      {children}
    </tbody>
  );
}

export function TableRow({ className, children, ...props }) {
  return (
    <tr
      className={twMerge('hover:bg-panel-2/60 transition-colors', className)}
      {...props}
    >
      {children}
    </tr>
  );
}

export function TableHead({ className, numeric = false, children, ...props }) {
  return (
    <th
      className={twMerge(
        'px-4 py-3 font-mono text-xs uppercase tracking-wider text-muted font-medium whitespace-nowrap',
        numeric && 'text-right',
        className
      )}
      {...props}
    >
      {children}
    </th>
  );
}

export function TableCell({ className, numeric = false, children, ...props }) {
  return (
    <td
      className={twMerge(
        'px-4 py-3 text-ink align-middle font-sans',
        numeric && 'text-right font-mono tabular-nums text-xs',
        className
      )}
      {...props}
    >
      {children}
    </td>
  );
}

export default Table;
