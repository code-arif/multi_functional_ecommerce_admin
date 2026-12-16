// SEC-20: the admin panel must not track its local .env file.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' });

test('.env is not tracked by git', () => {
  const tracked = git('ls-files', '--', '.env').trim();
  assert.equal(tracked, '', '.env is tracked; run git rm --cached .env');
});

test('.env is ignored by git', () => {
  assert.doesNotThrow(() => git('check-ignore', '-q', '.env'), '.env must be in .gitignore');
});

test('.env.example documents the variables the code reads', () => {
  const example = readFileSync(resolve(root, '.env.example'), 'utf8');
  assert.match(example, /^VITE_API_URL=/m);
  assert.match(example, /^VITE_STORE_URL=/m);
  assert.doesNotMatch(example, /(KEY|SECRET|TOKEN|PASSWORD)\s*=\s*\S+/i);
});
