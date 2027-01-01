#!/usr/bin/env node
// Builds the search-engine files from the site's own data:
//   sitemap.xml   every indexable URL, with lastmod taken from git history
// Run after changing cards or pages:  node scripts/build-seo.mjs
// tests/seo.test.mjs fails if the committed output is out of date.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const SITE = 'https://table-tennis-umpire-study.vercel.app/';
export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

// Date (YYYY-MM-DD) of the last change to any of the given paths: today if one has
// uncommitted changes, otherwise the last commit that touched them.
export function lastChanged(paths) {
  try {
    const dirty = execFileSync('git', ['status', '--porcelain', '--', ...paths], { cwd: ROOT }).toString().trim();
    if (dirty) return new Date().toISOString().slice(0, 10);
    const d = execFileSync('git', ['log', '-1', '--format=%cs', '--', ...paths], { cwd: ROOT }).toString().trim();
    return d || null;
  } catch {
    return null;
  }
}

// Every indexable page: path relative to the site root, and the source files it is built from.
export function pages() {
  return [
    { path: '', sources: ['index.html', 'data', 'js'] },
  ];
}

export function sitemapXml(list) {
  const urls = list.map((p) => {
    const mod = lastChanged(p.sources);
    return `  <url>\n    <loc>${SITE}${p.path}</loc>${mod ? `\n    <lastmod>${mod}</lastmod>` : ''}\n  </url>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`;
}

export function build() {
  const list = pages();
  writeFileSync(join(ROOT, 'sitemap.xml'), sitemapXml(list));
  return list.length;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const n = build();
  console.log(`sitemap.xml: ${n} URL(s)`);
  readFileSync(join(ROOT, 'sitemap.xml'));
}
