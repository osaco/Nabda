import { Component, type ErrorInfo, type ReactNode } from 'react';
import { ar } from '@/core/i18n/ar';
import { Button } from '@/ui/Button';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo): void {
    // Offline-only: no external telemetry or error reporting SDKs.
  }

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-dvh items-center justify-center bg-surface p-6 text-center">
          <div className="w-full max-w-sm space-y-4 rounded-2xl border border-border bg-surface-elevated p-6">
            <h1 className="text-lg font-bold text-ink">{ar.errors.boundaryTitle}</h1>
            <p className="text-sm leading-relaxed text-ink-muted">{ar.errors.boundaryBody}</p>
            <Button onClick={() => window.location.reload()} className="w-full">
              {ar.errors.reloadButton}
            </Button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
