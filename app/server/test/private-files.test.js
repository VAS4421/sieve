const test = require('node:test');
const assert = require('node:assert');
const { isPrivatePath } = require('../security');
const { buildLandingPage } = require('../landing-page');

test('server code, notes and build files are never served, however the path is written', () => {
  for (const p of ['/app/server/db.js', '/app//server/db.js', '/app/%73erver/db.js', '/APP/server/db.js', '/app/server/../server/routes/auth.js',
    '/app/public/dashboard.html', '/Dockerfile', '/README.md', '/SECURITY-REPORT.md', '/Sieve_Engine_Integration.docx',
    '/scorecard-templates.js', '/x/package.json', '/%E0%A4%A', '/app%2Fserver%2Fdb.js']) {
    assert.ok(isPrivatePath(p), p);
  }
});

test('the real site stays reachable', () => {
  for (const p of ['/', '/index.html', '/templates.html', '/styles.css', '/script.js', '/covers/ad-spend-readiness-audit.svg',
    '/dashboard.html', '/builder.html', '/take/index.html', '/take/take.js', '/logo.png', '/favicon.png']) {
    assert.ok(!isPrivatePath(p), p);
  }
});

test('odd template names never reach built-in object keys', () => {
  const row = { title: 'x', cover_image: '/covers/constructor.svg', categories: '[]', questions: '[]', tiers: '[]' };
  const page = buildLandingPage(row, { template: 'constructor' });
  assert.strictEqual(page.template, '');
  assert.doesNotMatch(page.hero, /undefined/);
});
