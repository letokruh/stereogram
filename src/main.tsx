import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { App } from './App.tsx'
import { logError } from './analytics'

window.addEventListener('error', (e) => logError(e.error ?? e.message, { kind: 'error' }))
window.addEventListener('unhandledrejection', (e) => logError(e.reason, { kind: 'unhandledrejection' }))

// The app works without the service worker; a failed registration (offline, private mode) is not an error.
if ('serviceWorker' in navigator)
  window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {}))

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
