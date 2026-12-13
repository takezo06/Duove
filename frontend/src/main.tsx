import React from 'react';
import ReactDOM from 'react-dom/client';
import { Analytics, type BeforeSendEvent } from '@vercel/analytics/react';
import App from './App';
import { AuthProvider } from './context/AuthContext';
import { installSessionGuard } from './lib/sessionGuard';
import './index.css';

installSessionGuard();

// Vercel Web Analytics: cookieless page counts (see /privacy). Only the path is sent: sign-in links
// put tokens in the query and hash, so those never leave the browser.
function pathOnly(event: BeforeSendEvent) {
  const url = new URL(event.url);
  return { ...event, url: url.origin + url.pathname };
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <AuthProvider>
      <App />
      <Analytics beforeSend={pathOnly} />
    </AuthProvider>
  </React.StrictMode>
);
