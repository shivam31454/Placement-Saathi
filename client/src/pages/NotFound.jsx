import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Terminal } from 'lucide-react';
import { Button, ThemeToggle, Window } from '../components/ui';

export default function NotFound() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-canvas text-ink flex flex-col">
      <header
        aria-label="Not found topbar"
        className="h-[60px] border-b border-line bg-panel px-4 sm:px-6 flex items-center justify-between"
      >
        <Link
          to="/"
          className="font-mono text-base font-bold text-ink flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded"
        >
          <span className="text-accent">&gt;_</span>
          <span>placement-saathi</span>
        </Link>
        <ThemeToggle variant="inline" />
      </header>

      <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
        <Window filename="route.not_found" className="max-w-md w-full" padding="lg">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-bad">
              <Terminal className="w-4 h-4" aria-hidden="true" />
              <span>status: error</span>
            </div>

            <div className="font-mono text-5xl sm:text-6xl font-bold tracking-tight text-accent tabular-nums">
              404
            </div>

            <div className="space-y-1.5">
              <h1 className="font-sans text-xl font-bold text-ink">
                Page not found
              </h1>
              <p className="font-sans text-sm text-muted leading-relaxed">
                The route you requested does not exist or has been moved.
              </p>
            </div>

            <div className="pt-2">
              <Button
                variant="primary"
                size="md"
                icon={ArrowLeft}
                onClick={() => navigate('/')}
              >
                Back to home
              </Button>
            </div>
          </div>
        </Window>
      </main>
    </div>
  );
}
