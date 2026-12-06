import React, { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { PanelLeftClose, PanelLeftOpen, X } from 'lucide-react';
import { twMerge } from 'tailwind-merge';

export function Sidebar({
  brandPrefix = '>_',
  brandName = 'placement-saathi',
  brandTo = '/',
  subtitle,
  items = [],
  collapsed = false,
  onToggleCollapse,
  mobileOpen = false,
  onCloseMobile,
  drawerOnly = false,
  footer,
}) {
  const location = useLocation();

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onCloseMobile?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen, onCloseMobile]);

  const renderNavLinks = (isMobile = false) => (
    <nav aria-label="Sidebar navigation" className="flex-1 p-3 space-y-1 overflow-y-auto">
      {items.map((item) => {
        const Icon = item.icon;
        const isActive = item.matchPrefix
          ? location.pathname === item.path || location.pathname.startsWith(`${item.path}/`)
          : location.pathname === item.path;

        return (
          <Link
            key={item.path}
            to={item.path}
            onClick={() => {
              if (isMobile) onCloseMobile?.();
            }}
            data-tour={item.dataTour}
            title={!isMobile && collapsed ? item.label : undefined}
            aria-current={isActive ? 'page' : undefined}
            className={twMerge(
              'flex items-center gap-3 px-3 py-2.5 rounded-lg border font-mono text-xs transition-colors duration-150',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-[2px] focus-visible:ring-offset-panel',
              !isMobile && collapsed && 'justify-center px-2',
              isActive
                ? 'bg-panel-2 border-accent text-accent font-bold'
                : 'border-transparent text-muted hover:text-ink hover:bg-panel-2'
            )}
          >
            {Icon && <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />}
            {(isMobile || !collapsed) && <span className="truncate">{item.label}</span>}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <>
      {!drawerOnly && (
        <aside
          className={twMerge(
            'hidden md:flex flex-col bg-panel border-r border-line shrink-0 transition-[width] duration-150',
            collapsed ? 'w-16' : 'w-60'
          )}
        >
          <div className="h-[60px] px-3.5 border-b border-line flex items-center justify-between gap-2">
            {!collapsed && (
              <Link
                to={brandTo}
                className="font-mono text-sm font-bold text-ink flex items-center gap-1.5 min-w-0 truncate focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded"
              >
                <span className="text-accent shrink-0">{brandPrefix}</span>
                <span className="truncate">{brandName}</span>
              </Link>
            )}
            {onToggleCollapse && (
              <button
                type="button"
                onClick={onToggleCollapse}
                aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                className={twMerge(
                  'p-1.5 rounded-lg border border-line bg-panel-2 text-muted hover:text-ink hover:border-accent transition-colors',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
                  collapsed && 'mx-auto'
                )}
              >
                {collapsed ? (
                  <PanelLeftOpen className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <PanelLeftClose className="w-4 h-4" aria-hidden="true" />
                )}
              </button>
            )}
          </div>

          {!collapsed && subtitle && (
            <div className="px-4 py-2.5 border-b border-line bg-panel-2/60">
              <p className="font-mono text-[11px] uppercase tracking-wider text-muted truncate">
                {subtitle}
              </p>
            </div>
          )}

          {renderNavLinks(false)}

          {footer && (
            <div className="p-3 border-t border-line">{footer({ collapsed })}</div>
          )}
        </aside>
      )}

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden" role="dialog" aria-modal="true" aria-label="Navigation menu">
          <div
            className="fixed inset-0 bg-canvas/80"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-64 max-w-[85vw] bg-panel border-r border-line shadow-window flex flex-col h-full">
            <div className="h-[60px] px-4 border-b border-line flex items-center justify-between gap-2 bg-panel-2">
              <Link
                to={brandTo}
                onClick={onCloseMobile}
                className="font-mono text-sm font-bold text-ink flex items-center gap-1.5 truncate"
              >
                <span className="text-accent">{brandPrefix}</span>
                <span className="truncate">{brandName}</span>
              </Link>
              <button
                type="button"
                onClick={onCloseMobile}
                aria-label="Close navigation menu"
                className="p-1.5 rounded-lg border border-line bg-panel text-muted hover:text-ink hover:border-accent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {subtitle && (
              <div className="px-4 py-2.5 border-b border-line">
                <p className="font-mono text-[11px] uppercase tracking-wider text-muted truncate">
                  {subtitle}
                </p>
              </div>
            )}

            {renderNavLinks(true)}

            {footer && (
              <div className="p-3 border-t border-line">{footer({ collapsed: false })}</div>
            )}
          </aside>
        </div>
      )}
    </>
  );
}

export default Sidebar;
