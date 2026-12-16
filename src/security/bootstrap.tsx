import React from 'react';
import { createRoot } from 'react-dom/client';
import { enforceHttps } from './security';
import '../styles/index.css';

const CHAT_WIDGET_SRC =
  'https://ais-dev-bmn4wqpza62s5jtodvxxxc-582520961682.us-east1.run.app/widget.js';
const CHAT_WIDGET_ID = 'cf_demo_localhost';

function initChatWidgetBubble(): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (document.querySelector(`script[src="${CHAT_WIDGET_SRC}"]`)) return;

  const script = document.createElement('script');
  script.src = CHAT_WIDGET_SRC;
  script.setAttribute('data-widget-id', CHAT_WIDGET_ID);
  script.async = true;
  document.head.appendChild(script);
}

/**
 * Shared secure entry bootstrap used by all pages.
 * Enforces HTTPS in public deployments and mounts inside React.StrictMode.
 */
export function mountPage(PageComponent: React.ComponentType): void {
  enforceHttps();
  initChatWidgetBubble();
  const rootElement = document.getElementById('root');
  if (!rootElement) return;
  createRoot(rootElement).render(
    <React.StrictMode>
      <PageComponent />
    </React.StrictMode>
  );
}
