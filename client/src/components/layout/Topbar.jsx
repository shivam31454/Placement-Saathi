import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronDown, LogOut, Menu } from 'lucide-react';
import { twMerge } from 'tailwind-merge';
import Avatar from '../ui/Avatar';
import ThemeToggle from '../ui/ThemeToggle';

export function Topbar({
  brandPrefix = '>_',
  brandName = 'placement-saathi',
  brandTo = '/dashboard',
  showBrand = true,
  navItems = [],
  onMenuClick,
  menuBreakpoint = 'lg',
  user,
  onLogout,
  leftSlot,
}) {
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [menuOpen]);

  const mobileBtnHiddenClass = menuBreakpoint === 'md' ? 'md:hidden' : 'lg:hidden';

  return (
    <header aria-label="Application topbar" className="sticky top-0 z-40 min-h-[60px] bg-[var(--bg)] border-b border-line px-4 sm:px-6 pt-[env(safe-area-inset-top,0px)] flex items-center justify-between gap-3">
      <div className="flex items-center gap-3 min-w-0">
        {onMenuClick && (
          <button
            type="button"
            onClick={onMenuClick}
            aria-label="Open navigation menu"
            className={twMerge(
              'p-2 rounded-lg border border-line bg-panel-2 text-muted hover:text-ink hover:border-accent transition-colors',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
              mobileBtnHiddenClass
            )}
          >
            <Menu className="w-4 h-4" aria-hidden="true" />
          </button>
        )}

        {showBrand && (
          <Link
            to={brandTo}
            className="font-mono text-sm sm:text-base font-bold text-ink flex items-center gap-1.5 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded"
          >
            <span className="text-accent">{brandPrefix}</span>
            <span>{brandName}</span>
          </Link>
        )}

        {leftSlot}

        {navItems.length > 0 && (
          <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-1.5 ml-3">
            {navItems.map((item) => {
              const isActive = item.matchPrefix
                ? location.pathname === item.path || location.pathname.startsWith(`${item.path}/`)
                : location.pathname === item.path;

              return (
                <Link
                  key={item.path}
                  to={item.path}
                  data-tour={item.dataTour}
                  aria-current={isActive ? 'page' : undefined}
                  className={twMerge(
                    'px-2.5 py-1.5 rounded-lg border font-mono text-xs transition-colors duration-150 whitespace-nowrap',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
                    isActive
                      ? 'bg-panel-2 border-accent text-accent font-bold'
                      : 'border-transparent text-muted hover:text-ink hover:bg-panel-2'
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        )}
      </div>

      <div className="flex items-center gap-2.5 shrink-0">
        <ThemeToggle variant="inline" />

        <div className="relative" ref={menuRef}>
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            aria-haspopup="menu"
            aria-label="User menu"
            className="inline-flex items-center gap-2 px-2 py-1 rounded-lg border border-line bg-panel-2 text-ink hover:border-accent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <Avatar name={user?.name || 'User'} size="sm" />
            <span className="hidden sm:inline font-sans text-xs font-medium max-w-[120px] truncate">
              {user?.name || 'User'}
            </span>
            <ChevronDown className="w-3.5 h-3.5 text-muted" aria-hidden="true" />
          </button>

          {menuOpen && (
            <div
              role="menu"
              className="absolute right-0 mt-2 w-56 bg-panel border border-line rounded-xl shadow-window overflow-hidden z-50"
            >
              <div className="px-3.5 py-2.5 bg-panel-2 border-b border-line">
                <p className="font-sans text-xs font-bold text-ink truncate">
                  {user?.name || 'User'}
                </p>
                {user?.email && (
                  <p className="font-mono text-[11px] text-muted truncate mt-0.5">
                    {user.email}
                  </p>
                )}
              </div>
              <div className="p-1.5">
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onLogout?.();
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-lg font-mono text-xs text-bad hover:bg-bad-soft transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>log out</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

export default Topbar;
