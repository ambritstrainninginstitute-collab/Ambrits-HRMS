import React from 'react';
import { logClientError } from '../services/errorLog';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('[ErrorBoundary caught error]:', error, errorInfo);
    logClientError(error, 'boundary');
  }

  handleReload = () => {
    window.location.reload();
  };

  handleGoHome = () => {
    window.location.href = '/';
  };

  render() {
    if (this.state.hasError) {
      return (
        <div style={{
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#F6F5F1',
          padding: 24,
          textAlign: 'center',
        }}>
          <div style={{
            background: '#FFFFFF',
            borderRadius: 20,
            padding: 32,
            maxWidth: 420,
            width: '100%',
            boxShadow: '0 4px 16px rgba(0,0,0,0.06)',
            border: '1px solid #ECEAE3',
          }}>
            <div style={{ fontSize: 40, marginBottom: 12 }}>⚠️</div>
            <h2 style={{ fontSize: 20, fontWeight: 700, color: '#0E0E10', margin: '0 0 8px 0' }}>
              Something went wrong
            </h2>
            <p style={{ fontSize: 14, color: '#7A7A82', marginBottom: 16, lineHeight: '1.4' }}>
              An unexpected application error occurred. We've logged this issue.
            </p>
            {this.state.error?.message && (
              <div style={{
                background: '#FEF2F2',
                color: '#DC2626',
                padding: '10px 14px',
                borderRadius: 8,
                fontSize: 12,
                fontFamily: 'monospace',
                textAlign: 'left',
                marginBottom: 20,
                wordBreak: 'break-all',
                maxHeight: 120,
                overflowY: 'auto'
              }}>
                {this.state.error.message}
              </div>
            )}
            <div style={{ display: 'flex', gap: 12 }}>
              <button
                onClick={this.handleReload}
                style={{
                  flex: 1,
                  padding: '12px 16px',
                  borderRadius: 12,
                  border: 'none',
                  background: '#2563EB',
                  color: '#FFFFFF',
                  fontWeight: 700,
                  fontSize: 14,
                  cursor: 'pointer',
                }}
              >
                Reload App
              </button>
              <button
                onClick={this.handleGoHome}
                style={{
                  flex: 1,
                  padding: '12px 16px',
                  borderRadius: 12,
                  border: '1px solid #ECEAE3',
                  background: '#F6F5F1',
                  color: '#0E0E10',
                  fontWeight: 600,
                  fontSize: 14,
                  cursor: 'pointer',
                }}
              >
                Go to Home
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
