// SEC-15: the admin panel serves a Content-Security-Policy in its HTML.
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildCsp, originFromUrl } from '../csp.js';
import configFactory from '../vite.config.js';

function directive(csp, name) {
  const part = csp.split(';').map((s) => s.trim()).find((s) => s.startsWith(`${name} `));
  assert.ok(part, `CSP has no ${name} directive: ${csp}`);
  return part;
}

test('production CSP forbids inline and third-party script', () => {
  const csp = buildCsp({ dev: false, apiUrl: 'https://api.example.com/api/v1' });
  const scriptSrc = directive(csp, 'script-src');

  assert.match(scriptSrc, /^script-src 'self'$/);
  assert.doesNotMatch(csp, /'unsafe-eval'/);
  assert.doesNotMatch(scriptSrc, /\*/);
});

test('production CSP allows the API origin in connect-src', () => {
  const csp = buildCsp({ dev: false, apiUrl: 'https://api.example.com/api/v1' });
  const connectSrc = directive(csp, 'connect-src');

  assert.match(connectSrc, /'self'/);
  assert.match(connectSrc, /https:\/\/api\.example\.com/);
  assert.doesNotMatch(connectSrc, /ws:/);
});

test('development CSP allows Vite HMR inline script and websocket', () => {
  const csp = buildCsp({ dev: true, apiUrl: 'http://localhost:8000/api/v1' });
  const scriptSrc = directive(csp, 'script-src');
  const connectSrc = directive(csp, 'connect-src');

  assert.match(scriptSrc, /'unsafe-inline'/);
  assert.match(connectSrc, /ws:/);
  assert.match(connectSrc, /http:\/\/localhost:8000/);
});

test('core directives are present', () => {
  for (const dev of [false, true]) {
    const csp = buildCsp({ dev, apiUrl: 'https://api.example.com/api/v1' });
    assert.match(directive(csp, 'default-src'), /^default-src 'self'$/);
    assert.match(directive(csp, 'object-src'), /^object-src 'none'$/);
    assert.match(directive(csp, 'base-uri'), /^base-uri 'self'$/);
    assert.match(directive(csp, 'form-action'), /^form-action 'self'$/);
    assert.match(directive(csp, 'frame-ancestors'), /^frame-ancestors 'none'$/);
  }
});

test('originFromUrl ignores relative and bad URLs', () => {
  assert.equal(originFromUrl('/api/v1'), null);
  assert.equal(originFromUrl('not a url'), null);
  assert.equal(originFromUrl(''), null);
  assert.equal(originFromUrl('https://api.example.com/api/v1'), 'https://api.example.com');
});

test('vite config injects a strict CSP meta tag into the built HTML', () => {
  const config = configFactory({ command: 'build', mode: 'production' });
  const plugin = config.plugins.find((p) => p && p.name === 'csp-meta');
  assert.ok(plugin, 'vite.config.js must register the csp-meta plugin');

  const result = plugin.transformIndexHtml('<html><head></head><body></body></html>');
  const tags = Array.isArray(result) ? result : result.tags;
  const meta = tags.find((t) => t.tag === 'meta' && t.attrs['http-equiv'] === 'Content-Security-Policy');
  assert.ok(meta, 'a CSP meta tag must be injected');
  assert.equal(meta.injectTo, 'head-prepend');
  assert.doesNotMatch(directive(meta.attrs.content, 'script-src'), /'unsafe-inline'/);
});
