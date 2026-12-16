// SEC-21: the admin panel must not use the vulnerable xlsx package.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const lock = JSON.parse(readFileSync(resolve(root, 'package-lock.json'), 'utf8'));
const pkg = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8'));

test('xlsx is SheetJS 0.20.3 or newer, not 0.18.5', () => {
  const entry = lock.packages['node_modules/xlsx'];
  assert.ok(entry, 'xlsx must stay installed for ProductImportPage');
  assert.notEqual(entry.version, '0.18.5', 'xlsx 0.18.5 has prototype pollution and ReDoS advisories');
  const [major, minor, patch] = entry.version.split('.').map((n) => Number.parseInt(n, 10));
  const ok = major > 0 || minor > 20 || (minor === 20 && patch >= 3);
  assert.ok(ok, `xlsx ${entry.version} is older than 0.20.3`);
  assert.match(pkg.dependencies.xlsx, /^https:\/\/cdn\.sheetjs\.com\/xlsx-0\.20\.3\//);
});
