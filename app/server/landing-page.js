// The long, photo-led landing page shown before a scorecard starts.
//
// A scorecard made from a library template gets that template's photos and
// pains (template-library/landing.js). The rest — areas with a sample
// question each, the result levels — always comes from the scorecard itself,
// so whatever the owner edits in the builder shows up here too. Owners can
// swap the photos, pains and "why" note in the builder (settings.landing),
// or switch back to the short page.
//
// Returns null when there is nothing to build a full page from (a scorecard
// written from scratch with no photo), and the take page falls back to the
// short page it always had.
const { BY_SLUG } = require('./template-library');
const LANDING = require('./template-library/landing');

const pexels = (id) => `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=1400`;
const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

const BY_TITLE = new Map();
for (const t of BY_SLUG.values()) BY_TITLE.set(norm(t.title), t.slug);

function findTemplateSlug(row, landing) {
  if (landing.template && LANDING[landing.template]) return landing.template;
  const m = String(row.cover_image || '').match(/^\/covers\/([a-z0-9-]+)\.svg$/);
  if (m && LANDING[m[1]]) return m[1];
  const byTitle = BY_TITLE.get(norm(row.title));
  return byTitle && LANDING[byTitle] ? byTitle : '';
}

function parse(json, fallback) {
  try { const v = JSON.parse(json); return v == null ? fallback : v; } catch { return fallback; }
}

function buildLandingPage(row, landing) {
  if (landing.page === 'simple') return null;
  const slug = findTemplateSlug(row, landing);
  const lib = slug ? LANDING[slug] : null;

  const ownCover = row.cover_image && !/^\/covers\//.test(row.cover_image) ? row.cover_image : '';
  const hero = landing.heroImage || ownCover || (lib ? pexels(lib[0]) : '');
  if (!hero) return null;
  const side = landing.sideImage || (lib ? pexels(lib[1]) : '') || hero;

  const categories = parse(row.categories, []);
  const questions = parse(row.questions, []);
  const scored = questions.filter(q => q && q.kind !== 'about');
  const areas = categories.slice(0, 6).map(c => {
    const q = scored.find(x => Array.isArray(x.cats) && x.cats.includes(c.key));
    return { label: c.label, sample: q ? q.text : '' };
  });
  const tiers = parse(row.tiers, []).slice(0, 4).map(t => ({
    label: t.label,
    line: Array.isArray(t.signs) && t.signs[0] ? t.signs[0] : '',
  }));

  return {
    template: slug,
    hero,
    side,
    photoCredit: !landing.heroImage && !ownCover && lib ? 'Pexels' : '',
    pains: [0, 1, 2].map(i => (landing.pains || [])[i] || (lib ? lib[2][i] : '')).filter(Boolean),
    why: landing.why || '',
    areas,
    tiers,
  };
}

module.exports = { buildLandingPage, findTemplateSlug, pexels };
