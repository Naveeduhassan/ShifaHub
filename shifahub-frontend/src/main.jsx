// src/main.jsx
import React from 'react';
import ReactDOM from 'react-dom/client';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from './utils/reactQuery';
import App from './App';
import './index.css';
import './i18n';
import ErrorBoundary from './components/common/ErrorBoundary';
import { registerSW } from 'virtual:pwa-register';

// Register service worker for PWA
if (typeof window !== 'undefined') {
  registerSW({
    onNeedRefresh() {
      if (confirm('New content available. Reload?')) {
        window.location.reload();
      }
    },
    onOfflineReady() {
      console.log('App ready for offline use');
    },
  });
}

ReactDOM.createRoot(document.getElementById('root')).render(

  <React.StrictMode>
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <App />
      </QueryClientProvider>
    </ErrorBoundary>
  </React.StrictMode>
);