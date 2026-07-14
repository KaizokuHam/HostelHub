import React from 'react';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError(error) {
    // Update state so the next render will show the fallback UI.
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("ErrorBoundary caught an error", error, errorInfo);
    this.setState({ errorInfo });

    const currentRoute = window.location.hash || window.location.pathname;
    const lastApiCall = window.__lastApiCall || {};
    
    const logMessage = `ErrorBoundary Route Crash:\n` +
      `- Current Route: ${currentRoute}\n` +
      `- Component: ErrorBoundary / Route Child\n` +
      `- Last API Endpoint: ${lastApiCall.url || 'None'}\n` +
      `- Method: ${lastApiCall.method || 'None'}\n` +
      `- HTTP Status: ${lastApiCall.status || 'None'}\n` +
      `- Response Body: ${lastApiCall.responseBody || 'None'}\n` +
      `- Error: ${error.message}\n` +
      `- Stack: ${error.stack}\n` +
      `- Component Stack: ${errorInfo?.componentStack}`;

    if (window.electron && typeof window.electron.logError === 'function') {
      window.electron.logError(logMessage);
    }
  }

  render() {
    if (this.state.hasError) {
      // You can render any custom fallback UI
      return (
        <div className="flex flex-col items-center justify-center h-full min-h-[50vh] p-8 text-center bg-red-50 rounded-lg shadow-sm border border-red-100">
          <svg className="w-16 h-16 text-red-500 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
          </svg>
          <h1 className="text-2xl font-bold text-red-800 mb-2">Something went wrong.</h1>
          <p className="text-red-600 mb-4 text-sm max-w-md">
            An unexpected error occurred in the application. Please try refreshing the page or contact support if the problem persists.
          </p>
          <button 
            onClick={() => window.location.reload()}
            className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 transition-colors"
          >
            Refresh Page
          </button>
          
          <details className="mt-6 text-left w-full max-w-2xl bg-white p-4 rounded border overflow-auto text-xs text-red-900" open>
            <summary className="font-semibold cursor-pointer mb-2">Error Details</summary>
            <div className="font-bold text-red-700">Message: {this.state.error && this.state.error.message}</div>
            <pre className="mt-2 bg-gray-50 p-2 rounded">Stack: {this.state.error && this.state.error.stack}</pre>
            <pre className="mt-2 text-gray-600 bg-gray-50 p-2 rounded">Component Stack: {this.state.errorInfo?.componentStack}</pre>
          </details>
        </div>
      );
    }

    return this.props.children; 
  }
}

export default ErrorBoundary;
