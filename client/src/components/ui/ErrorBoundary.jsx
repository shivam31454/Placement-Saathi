import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    console.error('Uncaught error:', error, errorInfo);
    this.setState({ error, errorInfo });
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="ide-app min-h-screen flex items-center justify-center bg-canvas text-ink p-6">
          <div className="max-w-xl w-full bg-panel border border-line rounded-xl shadow-window overflow-hidden">
            <div className="px-4 py-2.5 bg-panel-2 border-b border-line flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-line" aria-hidden="true" />
              <span className="w-2.5 h-2.5 rounded-full bg-line" aria-hidden="true" />
              <span className="w-2.5 h-2.5 rounded-full bg-line" aria-hidden="true" />
              <span className="ml-2 font-mono text-xs text-muted">runtime.error</span>
            </div>
            <div className="p-6">
              <div className="flex items-center gap-2 text-bad font-mono text-xs mb-2">
                <AlertTriangle className="w-4 h-4" aria-hidden="true" />
                <span>uncaught exception</span>
              </div>
              <h1 className="font-sans text-2xl font-bold text-ink mb-2">
                Something went wrong
              </h1>
              <p className="font-sans text-sm text-muted mb-4">
                An unexpected error interrupted this screen. Reloading will restore your session.
              </p>
              <pre className="bg-panel-2 border border-line p-4 rounded-lg font-mono text-xs text-bad overflow-auto mb-4">
                {this.state.error && this.state.error.toString()}
              </pre>
              <details className="text-xs text-muted mb-6">
                <summary className="cursor-pointer font-mono hover:text-ink">
                  component stack
                </summary>
                <pre className="mt-2 p-3 bg-panel-2 border border-line rounded-lg font-mono text-muted overflow-auto">
                  {this.state.errorInfo && this.state.errorInfo.componentStack}
                </pre>
              </details>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="inline-flex items-center gap-2 px-4 py-2 bg-accent text-accent-ink border border-accent rounded-lg font-mono text-xs font-bold hover:-translate-y-px transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-[3px] focus-visible:ring-offset-canvas"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                Reload page
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
