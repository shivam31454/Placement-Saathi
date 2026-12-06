import React from 'react';
import { Loader2 } from 'lucide-react';
import Window from './Window';

const LoadingSpinner = ({ message = 'Preparing your workspace...', fullScreen = true }) => {
  const content = (
    <Window filename="session.loading" className="max-w-sm w-full">
      <div className="flex items-center gap-3 py-2" role="status" aria-live="polite">
        <Loader2 className="w-5 h-5 text-accent animate-spin shrink-0" aria-hidden="true" />
        <div>
          <p className="font-mono text-xs text-ink font-medium">loading modules</p>
          <p className="font-sans text-xs text-muted mt-0.5">{message}</p>
        </div>
      </div>
    </Window>
  );

  if (!fullScreen) return content;

  return (
    <div className="ide-app flex min-h-screen items-center justify-center bg-canvas text-ink p-6">
      {content}
    </div>
  );
};

export default LoadingSpinner;
