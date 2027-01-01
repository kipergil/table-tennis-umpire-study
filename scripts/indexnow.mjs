#!/usr/bin/env node
// Tells IndexNow (Bing, Yandex, Seznam, Naver; Bing feeds ChatGPT search, Copilot and DuckDuckGo)
// about pages that changed recently. Run after a content change has deployed:
//   node scripts/indexnow.mjs            # URLs whose sitemap lastmod is in the last 7 days
//   node scripts/indexnow.mjs --days 30  # a longer window
//   node scripts/indexnow.mjs --all      # every URL in the sitemap
//   node scripts/indexnow.mjs --dry-run  # list them without sending
// The key is public by design: it is served at /5fc4e04046c3a9fa2fad349f53937d8d.txt to prove ownership.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, SITE } from './build-seo.mjs';

export const KEY = '5fc4e04046c3a9fa2fad349f53937d8d';
const args = process.argv.slice(2);
const days = Number(args[args.indexOf('--days') + 1]) || 7;
const all = args.includes('--all');
const dry = args.includes('--dry-run');

const xml = readFileSync(join(ROOT, 'sitemap.xml'), 'utf8');
const since = new Date(Date.now() - days * 864e5).toISOString().slice(0, 10);
const urls = [...xml.matchAll(/<url>\s*<loc>([^<]+)<\/loc>(?:\s*<lastmod>([^<]+)<\/lastmod>)?/g)]
  .filter(([, , mod]) => all || (mod && mod >= since))
  .map(([, loc]) => loc);

console.log(`${urls.length} URL(s) ${all ? 'in the sitemap' : `changed since ${since}`}`);
urls.forEach((u) => console.log('  ' + u));
if (!urls.length || dry) process.exit(0);

const host = new URL(SITE).host;
const res = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify({ host, key: KEY, keyLocation: `${SITE}${KEY}.txt`, urlList: urls })
});
console.log(`IndexNow: HTTP ${res.status}${res.status === 200 || res.status === 202 ? ' (accepted)' : ' ' + (await res.text()).slice(0, 200)}`);
process.exit(res.ok ? 0 : 1);
