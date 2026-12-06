import React, { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import { twMerge } from 'tailwind-merge';

const getInitialTheme = () => {
  if (typeof window === 'undefined') return true;
  return localStorage.getItem('theme') !== 'light';
};

const ThemeToggle = ({ variant = 'floating', className }) => {
  const [isDark, setIsDark] = useState(getInitialTheme);

  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
      document.documentElement.classList.remove('light');
    } else {
      document.documentElement.classList.remove('dark');
      document.documentElement.classList.add('light');
    }
  }, [isDark]);

  const toggleTheme = () => {
    setIsDark((prev) => {
      const next = !prev;
      localStorage.setItem('theme', next ? 'dark' : 'light');
      return next;
    });
  };

  const label = isDark ? 'Switch to light theme' : 'Switch to dark theme';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={label}
      title={label}
      className={twMerge(
        'inline-flex items-center justify-center border border-line bg-panel text-ink transition-colors duration-150',
        'hover:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-[3px] focus-visible:ring-offset-canvas',
        variant === 'floating'
          ? 'fixed bottom-6 left-6 z-50 w-10 h-10 rounded-full shadow-window'
          : 'w-9 h-9 rounded-lg',
        className
      )}
    >
      {isDark ? (
        <Sun className="w-4 h-4 text-warn" aria-hidden="true" />
      ) : (
        <Moon className="w-4 h-4 text-accent" aria-hidden="true" />
      )}
    </button>
  );
};

export default ThemeToggle;
