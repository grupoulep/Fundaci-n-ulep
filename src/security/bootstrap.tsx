import React from 'react';
import { createRoot } from 'react-dom/client';
import { enforceHttps } from './security';
import '../styles/index.css';

declare global {
  interface Window {
    $crisp?: unknown[];
    CRISP_WEBSITE_ID?: string;
  }
}

const CRISP_WEBSITE_ID = 'c58251f2-31f6-4ac7-8806-ed242d78fb81';
const CRISP_SCRIPT_SRC = 'https://client.crisp.chat/l.js';

function initCrispChat(): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  window.$crisp = window.$crisp ?? [];
  window.CRISP_WEBSITE_ID = CRISP_WEBSITE_ID;

  if (document.querySelector(`script[src="${CRISP_SCRIPT_SRC}"]`)) return;

  const script = document.createElement('script');
  script.src = CRISP_SCRIPT_SRC;
  script.async = true;
  document.getElementsByTagName('head')[0]?.appendChild(script);
}

/**
 * Shared secure entry bootstrap used by all pages.
 * Enforces HTTPS in public deployments and mounts inside React.StrictMode.
 */
export function mountPage(PageComponent: React.ComponentType): void {
  enforceHttps();
  initCrispChat();
  const rootElement = document.getElementById('root');
  if (!rootElement) return;
  createRoot(rootElement).render(
    <React.StrictMode>
      <PageComponent />
    </React.StrictMode>
  );
}
