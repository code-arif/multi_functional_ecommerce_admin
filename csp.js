// SEC-15: Content-Security-Policy for the panel HTML (injected as a meta tag).
// The production build gets a strict script policy. Dev mode also needs
// 'unsafe-inline' and a websocket for Vite's HMR client.

export function originFromUrl(value) {
  try {
    const url = new URL(value);
    if (url.protocol === 'http:' || url.protocol === 'https:') return url.origin;
  } catch {
    // relative URL or bad value: no origin to add
  }
  return null;
}

export function buildCsp({ dev = false, apiUrl = '' } = {}) {
  const connectSrc = ["'self'", originFromUrl(apiUrl)];
  if (dev) connectSrc.push('ws:', 'wss:');

  return [
    "default-src 'self'",
    dev ? "script-src 'self' 'unsafe-inline'" : "script-src 'self'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https:",
    "font-src 'self' data:",
    `connect-src ${connectSrc.filter(Boolean).join(' ')}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; ');
}
