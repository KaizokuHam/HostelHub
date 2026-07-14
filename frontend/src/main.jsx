import React from 'react';
import ReactDOM from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import App from './App';
import './index.css';

const logToMain = (message) => {
  console.error(message);
  if (window.electron && typeof window.electron.logError === 'function') {
    window.electron.logError(message);
  }
};

window.addEventListener('error', (event) => {
  const errorInfo = {
    message: event.message,
    filename: event.filename,
    lineno: event.lineno,
    colno: event.colno,
    stack: event.error ? event.error.stack : 'No stack'
  };
  logToMain(`Global Error: ${JSON.stringify(errorInfo, null, 2)}`);
});

window.addEventListener('unhandledrejection', (event) => {
  const reason = event.reason;
  const reasonInfo = reason instanceof Error ? {
    message: reason.message,
    stack: reason.stack
  } : reason;
  logToMain(`Global Unhandled Rejection: ${JSON.stringify(reasonInfo, null, 2)}`);
});

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <HashRouter>
      <AuthProvider>
        <ThemeProvider>
          <App />
          <Toaster
            position="top-right"
            toastOptions={{
              duration: 3000,
              style: {
                background: 'var(--surface)',
                color: 'var(--text)',
                borderRadius: 'var(--radius-md)',
                fontSize: '0.875rem',
                fontFamily: 'Inter, sans-serif',
                padding: '12px 16px',
                border: '1px solid var(--border)',
              },
              success: {
                iconTheme: { primary: 'var(--success)', secondary: 'var(--surface)' },
              },
              error: {
                iconTheme: { primary: 'var(--danger)', secondary: 'var(--surface)' },
                duration: 4000,
              },
            }}
          />
        </ThemeProvider>
      </AuthProvider>
    </HashRouter>
  </React.StrictMode>
);
