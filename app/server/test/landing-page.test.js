const test = require('node:test');
const assert = require('node:assert');
const { sanitizeLanding } = require('../demographics');
const { buildLandingPage } = require('../landing-page');
const { TEMPLATES, BY_SLUG } = require('../template-library');
const LANDING = require('../template-library/landing');

const rowFrom = (t, extra = {}) => ({
  title: t.title, cover_image: t.coverImage,
  categories: JSON.stringify(t.categories), questions: JSON.stringify(t.questions), tiers: JSON.stringify(t.tiers), ...extra,
});

test('every library template has two photos and three pains', () => {
  for (const t of TEMPLATES) {
    const l = LANDING[t.slug];
    assert.ok(l, `no landing content for ${t.slug}`);
    assert.ok(Number.isInteger(l[0]) && Number.isInteger(l[1]), t.slug);
    assert.strictEqual(l[2].length, 3, t.slug);
  }
  assert.strictEqual(Object.keys(LANDING).length, TEMPLATES.length);
});

test('a template scorecard gets the full page with areas, sample questions and tiers', () => {
  const t = BY_SLUG.get('solar-readiness-assessment');
  const page = buildLandingPage(rowFrom(t), sanitizeLanding({}));
  assert.match(page.hero, /^https:\/\/images\.pexels\.com\/photos\/\d+\//);
  assert.strictEqual(page.pains.length, 3);
  assert.strictEqual(page.areas.length, 3);
  assert.ok(page.areas.every(a => a.sample));
  assert.strictEqual(page.tiers[0].label, 'Solar-ready');
});

test('the template is still found after renaming, by its saved slug', () => {
  const t = BY_SLUG.get('salon-business-health-check');
  const page = buildLandingPage(rowFrom(t, { title: 'My salon check', cover_image: '' }), sanitizeLanding({ template: t.slug }));
  assert.strictEqual(page.template, t.slug);
});

test('owner photo and pains win, blank pains fall back to the template', () => {
  const t = BY_SLUG.get('solar-readiness-assessment');
  const page = buildLandingPage(rowFrom(t, { cover_image: '/uploads/me.jpg' }), sanitizeLanding({ pains: ['', 'Mine', ''] }));
  assert.strictEqual(page.hero, '/uploads/me.jpg');
  assert.strictEqual(page.photoCredit, '');
  assert.strictEqual(page.pains[1], 'Mine');
  assert.strictEqual(page.pains.length, 3);
});

test('short page gives no full page', () => {
  const t = BY_SLUG.get('solar-readiness-assessment');
  assert.strictEqual(buildLandingPage(rowFrom(t), sanitizeLanding({ page: 'simple' })), null);
});

const scratch = (title, labels = []) => ({ id: 7, slug: 'abc', title, cover_image: '', categories: JSON.stringify(labels.map((label, i) => ({ key: 'c' + i, label }))), questions: '[]', tiers: '[]' });

test('a scorecard from scratch borrows the photos of the closest template, not its pains', () => {
  const page = buildLandingPage(scratch('How ready is your bakery to grow?', ['Ovens', 'Orders']), sanitizeLanding({}));
  const bakery = Object.keys(LANDING).find(s => /bakery/.test(s));
  assert.ok(bakery);
  assert.strictEqual(page.hero, `https://images.pexels.com/photos/${LANDING[bakery][0]}/pexels-photo-${LANDING[bakery][0]}.jpeg?auto=compress&cs=tinysrgb&w=1400`);
  assert.strictEqual(page.fromTemplate, false);
  assert.strictEqual(page.template, '');
  assert.deepStrictEqual(page.pains, []);
});

test('a scorecard from scratch with no close match still gets a photo page', () => {
  const page = buildLandingPage(scratch('Untitled scorecard'), sanitizeLanding({}));
  assert.ok(page);
  assert.match(page.hero, /^https:\/\/images\.pexels\.com\/photos\/\d+\//);
  assert.match(page.side, /^https:\/\/images\.pexels\.com\/photos\/\d+\//);
  assert.strictEqual(page.photoCredit, 'Pexels');
  const own = buildLandingPage(scratch('Untitled scorecard'), sanitizeLanding({ pains: ['Slow replies'] }));
  assert.deepStrictEqual(own.pains, ['Slow replies']);
});

test('an old drawn cover never shows as the photo', () => {
  const page = buildLandingPage({ ...scratch('Zebra'), cover_image: '/covers/unknown-thing.svg' }, sanitizeLanding({}));
  assert.doesNotMatch(page.hero, /\/covers\//);
});

test('unsafe photo links are dropped', () => {
  assert.strictEqual(sanitizeLanding({ heroImage: 'javascript:alert(1)' }).heroImage, '');
  assert.strictEqual(sanitizeLanding({ sideImage: "https://x.test/a.jpg') ;" }).sideImage, '');
  assert.strictEqual(sanitizeLanding({ heroImage: 'https://x.test/a.jpg' }).heroImage, 'https://x.test/a.jpg');
});
