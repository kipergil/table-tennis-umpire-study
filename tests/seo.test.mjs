// Search-engine basics: metadata limits, valid JSON-LD, and a sitemap that matches the pages.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, SITE, pages, buildAll } from '../scripts/build-seo.mjs';

const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const decode = (s) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');

function meta(html) {
  const title = decode((html.match(/<title>([^<]*)<\/title>/) || [])[1] || '');
  const desc = decode((html.match(/<meta name="description" content="([^"]*)"/) || [])[1] || '');
  const canonical = (html.match(/<link rel="canonical" href="([^"]*)"/) || [])[1];
  const robots = (html.match(/<meta name="robots" content="([^"]*)"/) || [])[1] || '';
  const h1 = (html.match(/<h1[\s>]/g) || []).length;
  const ld = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  return { title, desc, canonical, robots, h1, ld };
}

const file = (path) => (path === '' ? 'index.html' : path.endsWith('/') ? path + 'index.html' : path);

test('every sitemap page has a title, description, one H1, canonical and valid JSON-LD', () => {
  const titles = new Set();
  const descs = new Set();
  for (const p of pages()) {
    const m = meta(read(file(p.path)));
    assert.ok(m.title && m.title.length <= 60, `${p.path || '/'}: title "${m.title}" (${m.title.length})`);
    assert.ok(m.desc && m.desc.length <= 155, `${p.path || '/'}: description (${m.desc.length})`);
    assert.equal(m.h1, 1, `${p.path || '/'}: H1 count`);
    assert.equal(m.canonical, SITE + p.path, `${p.path || '/'}: canonical`);
    assert.ok(!/noindex/.test(m.robots), `${p.path || '/'}: noindex page in sitemap`);
    assert.ok(m.ld.length > 0, `${p.path || '/'}: no JSON-LD`);
    for (const block of m.ld) JSON.parse(block);
    assert.ok(!titles.has(m.title), `duplicate title ${m.title}`);
    assert.ok(!descs.has(m.desc), `duplicate description on ${p.path}`);
    titles.add(m.title);
    descs.add(m.desc);
  }
});

test('sitemap.xml lists exactly the indexable pages (run node scripts/build-seo.mjs)', () => {
  const locs = [...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]).sort();
  assert.deepEqual(locs, pages().map((p) => SITE + p.path).sort());
});

test('robots.txt allows crawling and points to the sitemap', () => {
  const r = read('robots.txt');
  assert.match(r, /^Sitemap: https:\/\/table-tennis-umpire-study\.vercel\.app\/sitemap\.xml$/m);
  assert.doesNotMatch(r, /^Disallow: \/\s*$/m);
});

test('generated rules pages match the card data (run node scripts/build-seo.mjs)', () => {
  const strip = (h) => h.replace(/"dateModified":"[^"]*"/g, '').replace(/ · updated [^<]*/g, '');
  for (const b of buildAll().built) {
    assert.equal(strip(read(b.path + 'index.html')), strip(b.html), `${b.path} is out of date`);
  }
});

test('every generated page is linked from at least two other pages', () => {
  const built = buildAll().built;
  const all = [{ path: '', html: read('index.html') }, ...built];
  for (const b of built) {
    const from = all.filter((o) => o.path !== b.path && o.html.includes(`href="/${b.path}"`)).length;
    assert.ok(from >= 2, `/${b.path} is linked from ${from} page(s)`);
  }
});

test('llms.txt and the numbers CSV match the card data (run node scripts/build-seo.mjs)', async () => {
  const { llmsTxt, NUMBERS_CSV } = await import('../scripts/build-seo.mjs');
  const { built } = buildAll();
  assert.equal(read('llms.txt'), llmsTxt(built));
  assert.equal(read(NUMBERS_CSV), built.find((b) => b.csv).csv);
});

test('the IndexNow key file is served and matches the script', async () => {
  const src = read('scripts/indexnow.mjs');
  const key = src.match(/KEY = '([0-9a-f]{32})'/)[1];
  assert.equal(read(`${key}.txt`), key);
});
