import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { twMerge } from 'tailwind-merge';

export function PageHeader({
  eyebrow,
  title,
  description,
  breadcrumbs,
  actions,
  className,
}) {
  return (
    <header
      className={twMerge(
        'pb-5 mb-7 border-b border-line flex flex-col gap-4 md:flex-row md:items-end md:justify-between',
        className
      )}
    >
      <div className="min-w-0">
        {breadcrumbs && breadcrumbs.length > 0 && (
          <nav aria-label="Breadcrumb" className="mb-2">
            <ol className="flex flex-wrap items-center gap-1.5 font-mono text-xs text-muted">
              {breadcrumbs.map((crumb, idx) => {
                const isLast = idx === breadcrumbs.length - 1;
                return (
                  <li key={`${crumb.label}-${idx}`} className="inline-flex items-center gap-1.5">
                    {crumb.to && !isLast ? (
                      <Link
                        to={crumb.to}
                        className="hover:text-ink transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded"
                      >
                        {crumb.label}
                      </Link>
                    ) : (
                      <span className={isLast ? 'text-ink' : undefined}>{crumb.label}</span>
                    )}
                    {!isLast && <ChevronRight className="w-3.5 h-3.5 text-muted" aria-hidden="true" />}
                  </li>
                );
              })}
            </ol>
          </nav>
        )}

        {eyebrow && (
          <p className="font-mono text-xs text-accent mb-1.5">{eyebrow}</p>
        )}
        <h1 className="font-sans text-2xl sm:text-3xl font-bold tracking-tight text-ink">
          {title}
        </h1>
        {description && (
          <p className="font-sans text-sm sm:text-base text-muted mt-1.5 max-w-2xl">
            {description}
          </p>
        )}
      </div>

      {actions && (
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">{actions}</div>
      )}
    </header>
  );
}

export default PageHeader;
