// On Vercel, api/index.js runs with the dependencies from the ROOT package.json, not
// backend/package.json. If a backend runtime dependency is missing at the root, the
// deployed API crashes with "Cannot find module". This test keeps the two in sync.
const test = require('node:test');
const assert = require('node:assert/strict');
const backendPkg = require('../package.json');
const rootPkg = require('../../package.json');

// Only used for the local zero-config embedded DB; never loaded on Vercel.
const LOCAL_ONLY = new Set(['mongodb-memory-server']);

test('every backend runtime dependency is also in the root package.json (used by Vercel)', () => {
  const missing = Object.keys(backendPkg.dependencies).filter(
    (dep) => !LOCAL_ONLY.has(dep) && !(rootPkg.dependencies && rootPkg.dependencies[dep])
  );
  assert.deepEqual(missing, [], `add these to the root package.json: ${missing.join(', ')}`);
});

test('root and backend agree on dependency version ranges', () => {
  const mismatched = Object.keys(rootPkg.dependencies || {}).filter(
    (dep) => backendPkg.dependencies[dep] && backendPkg.dependencies[dep] !== rootPkg.dependencies[dep]
  );
  assert.deepEqual(mismatched, [], `version ranges differ for: ${mismatched.join(', ')}`);
});
