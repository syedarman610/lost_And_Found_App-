import React from 'react';

interface ErrorBoundaryState {
  error: Error | null;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('CampusFind ErrorBoundary caught error:', error, info);
  }

  render() {
    if (this.state.error) {
      let friendlyMessage = this.state.error.message;
      try {
        const parsed = JSON.parse(this.state.error.message) as {
          error?: string;
          operationType?: string;
          path?: string;
        };
        if (parsed && parsed.error) {
          friendlyMessage = `${parsed.error}${parsed.path ? ` (${parsed.operationType ?? 'op'} on ${parsed.path})` : ''}`;
        }
      } catch {
        // Plain text error message
      }

      return (
        <div className="min-h-screen bg-[#F8F9FA] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[#E5E7EB] rounded-2xl p-6 shadow-sm">
            <div className="w-11 h-11 rounded-xl bg-[#FEE2E2] text-[#B91C1C] grid place-items-center font-bold text-lg mb-4">
              !
            </div>
            <h1 className="text-lg font-bold text-[#1B2A4A] mb-2">
              Something went wrong
            </h1>
            <p className="text-sm text-[#4B5563] mb-4 break-words">
              {friendlyMessage || 'An unexpected application error occurred.'}
            </p>
            <button
              onClick={() => {
                this.setState({ error: null });
                window.location.reload();
              }}
              className="w-full min-h-[44px] rounded-xl bg-[#1B2A4A] text-white text-sm font-semibold"
            >
              Reload CampusFind
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
