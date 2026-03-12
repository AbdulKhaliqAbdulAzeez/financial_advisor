'use client';

import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
  onRetry?: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('UI render error captured by ErrorBoundary:', error, errorInfo);
  }

  private handleRetry = () => {
    this.setState({ hasError: false });
    this.props.onRetry?.();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="app-shell">
          <div className="dashboard-scroll" style={{ maxWidth: 760 }}>
            <section className="dash-section">
              <h2 className="dash-title">Something went wrong</h2>
              <p className="dash-muted" style={{ marginBottom: 16 }}>
                We hit a rendering issue while building this view. This is not your fault — try refreshing or returning home.
              </p>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <button className="topbar-badge dash-back-btn" onClick={this.handleRetry}>
                  🔄 Try Again
                </button>
                <button
                  className="topbar-badge dash-back-btn"
                  onClick={() => { window.location.href = '/'; }}
                >
                  🏠 Go Home
                </button>
              </div>
            </section>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}