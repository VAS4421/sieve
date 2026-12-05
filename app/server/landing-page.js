// The long, photo-led landing page shown before a scorecard starts.
//
// A scorecard made from a library template gets that template's photos and
// pains (template-library/landing.js). The rest — areas with a sample
// question each, the result levels — always comes from the scorecard itself,
// so whatever the owner edits in the builder shows up here too. Owners can
// swap the photos, pains and "why" note in the builder (settings.landing),
// or switch back to the short page.
//
// A scorecard written from scratch gets the full page too: its photos come
// from the library template closest to its title and areas (or a general
// business photo when nothing is close), and the pains section stays hidden
// until the owner writes their own. Old drawn /covers/*.svg covers are never
// used as the photo. Returns null only for "Short page".
const { BY_SLUG } = require('./template-library');
const LANDING = require('./template-library/landing');

const has = (slug) => !!slug && Object.prototype.hasOwnProperty.call(LANDING, slug);
const pexels = (id) => `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=1400`;
const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

const BY_TITLE = new Map();
for (const t of BY_SLUG.values()) BY_TITLE.set(norm(t.title), t.slug);

// words that say nothing about the topic
const STOP = new Set('a an and are as at be by can do does for from has have how i in is it its my of on or our the their this to was what when where which who why will with you your yours ready score scorecard check quiz test assessment really right much more most well strong healthy business'.split(' '));
const words = (s) => norm(s).split(' ').filter(w => w.length > 2 && !STOP.has(w)).map(w => w.replace(/(ing|es|s)$/, ''));
const INDEX = [...BY_SLUG.values()].map(t => ({ slug: t.slug, words: new Set(words([t.title, t.description, t.slug, ...(t.categories || []).map(c => c.label)].join(' '))) }));

// rarer words count for more ("bakery" says more than "money")
const DF = new Map();
for (const t of INDEX) for (const w of t.words) DF.set(w, (DF.get(w) || 0) + 1);
const weight = (w) => Math.log(INDEX.length / (DF.get(w) || INDEX.length));

// General African business photos for a scorecard that matches no template.
const GENERAL = [[30688593, 30690398], [34690061, 10375901], [36551042, 30688597], [38649010, 9301496]];

function closestTemplate(row, categories) {
  const mine = new Set(words([row.title, row.intro, ...categories.map(c => c.label)].join(' ')));
  if (!mine.size) return '';
  let best = '', bestScore = 0;
  for (const t of INDEX) {
    let n = 0;
    for (const w of mine) if (t.words.has(w)) n += weight(w);
    if (n > bestScore) { best = t.slug; bestScore = n; }
  }
  return bestScore >= 2 && has(best) ? best : '';
}

function generalPhotos(row) {
  const key = String(row.slug || row.id || row.title || '');
  let h = 0;
  for (const ch of key) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return GENERAL[h % GENERAL.length];
}

function findTemplateSlug(row, landing) {
  if (has(landing.template)) return landing.template;
  const m = String(row.cover_image || '').match(/^\/covers\/([a-z0-9-]+)\.svg$/);
  if (m && has(m[1])) return m[1];
  const byTitle = BY_TITLE.get(norm(row.title));
  return has(byTitle) ? byTitle : '';
}

function parse(json, fallback) {
  try { const v = JSON.parse(json); return v == null ? fallback : v; } catch { return fallback; }
}

function buildLandingPage(row, landing) {
  if (landing.page === 'simple') return null;
  const categories = parse(row.categories, []);
  const slug = findTemplateSlug(row, landing);
  const lib = slug ? LANDING[slug] : null;
  // from scratch: borrow only the photos of the closest template
  const near = lib ? null : (LANDING[closestTemplate(row, categories)] || null);
  const photos = lib ? [lib[0], lib[1]] : near ? [near[0], near[1]] : generalPhotos(row);

  const ownCover = row.cover_image && !/^\/covers\//.test(row.cover_image) ? row.cover_image : '';
  const hero = landing.heroImage || ownCover || pexels(photos[0]);
  const side = landing.sideImage || pexels(photos[1]);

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
    photoCredit: !landing.heroImage && !ownCover ? 'Pexels' : '',
    fromTemplate: !!lib,
    pains: [0, 1, 2].map(i => (landing.pains || [])[i] || (lib ? lib[2][i] : '')).filter(Boolean),
    why: landing.why || '',
    areas,
    tiers,
  };
}

module.exports = { buildLandingPage, findTemplateSlug, pexels };
