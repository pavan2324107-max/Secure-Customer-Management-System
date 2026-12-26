import { Component } from 'react';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      message: error?.message || 'An unexpected UI error occurred.',
    };
  }

  componentDidCatch(error) {
    // Log minimal error info without crashing the browser tab
    console.error('[UI ErrorBoundary]', error);
  }

  handleReload = () => {
    this.setState({ hasError: false, message: '' });
    window.location.href = '/dashboard';
  };

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: '2rem' }}>
          <div className="card" style={{ maxWidth: 440, textAlign: 'center' }}>
            <h2 style={{ margin: '0 0 0.5rem' }}>Something went wrong</h2>
            <p className="muted">{this.state.message}</p>
            <button type="button" className="btn btn-primary" onClick={this.handleReload}>
              Return to Dashboard
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
