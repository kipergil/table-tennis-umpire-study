#!/usr/bin/env node
// Builds the search-engine pages and files from the site's own data (data/cards, js/umpire.js):
//   rules/…/index.html                  one page per rules topic, with every question, answer and clause
//   rules/index.html                    the hub
//   table-tennis-rules-quiz/index.html  the exam-style true/false and decision cards
//   become-a-table-tennis-umpire/index.html
//   sitemap.xml                         every indexable page, with lastmod from git history
//   img/og/*.png                        share images (only with --images; needs Playwright)
// Run after changing cards or pages:  node scripts/build-seo.mjs
// tests/seo.test.mjs fails if the committed output is out of date.
//
// Rules for generated pages: text comes only from the data; counts are computed, never typed;
// a page with fewer than MIN_CARDS cards is published with noindex and left out of the sitemap,
// but never deleted once it has been public.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { CALLS } from '../js/grading.js';
import { CHECKED, COVER_LABEL, LEVELS, LINKS, STEPS } from '../js/umpire.js';

export const SITE = 'https://table-tennis-umpire-study.vercel.app/';
export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const MIN_CARDS = 3;
const BRAND = 'TT Umpire Study';
const UMAMI = '<script async src="https://umami-kips-u25134.vm.elestio.app/script.js" data-website-id="9bc5fe30-3e40-43f3-a752-c1d219d755cb" data-domains="table-tennis-umpire-study.vercel.app" data-exclude-hash="true"></script>';

const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const manifest = JSON.parse(read('data/manifest.json'));
const LEVEL_NAME = Object.fromEntries(manifest.levels.map((l) => [l.id, l.name]));
const LEVEL_ORDER = ['basic', 'intermediate', 'advanced'];
const EXAM_DECK = 'data/cards/exam-style.json';

export function loadCards() {
  const out = [];
  for (const d of manifest.decks) {
    const raw = JSON.parse(read(d.file));
    for (const c of Array.isArray(raw) ? raw : raw.cards) out.push({ ...c, deck: d.file });
  }
  return out;
}

// Date (YYYY-MM-DD) of the last change to any of the given paths: today if one has
// uncommitted changes, otherwise the last commit that touched them.
export function lastChanged(paths) {
  try {
    const dirty = execFileSync('git', ['status', '--porcelain', '--', ...paths], { cwd: ROOT }).toString().trim();
    if (dirty) return new Date().toISOString().slice(0, 10);
    return execFileSync('git', ['log', '-1', '--format=%cs', '--', ...paths], { cwd: ROOT }).toString().trim() || null;
  } catch {
    return null;
  }
}

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
const plain = (s) => String(s ?? '').replace(/\*\*(.+?)\*\*/g, '$1');
const fmtDate = (d) => (d ? new Date(d + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : '');

// ---- Card text -------------------------------------------------------------------------------

function questionText(c) {
  if (c.format === 'tf') return `True or false: ${c.q}`;
  if (c.format === 'call') return `${c.match === 'doubles' ? 'Doubles' : 'Singles'}, your decision: ${c.q}`;
  return c.q;
}

function answerText(c) {
  if (c.format === 'tf') return c.answer ? 'True' : 'False';
  if (c.format === 'call') return (CALLS[c.match].find(([k]) => k === c.answer) || [, c.answer])[1];
  if (c.format === 'number') return `${c.value} ${c.unit || ''}`.trim();
  if (c.format === 'multi') return c.answers.map((i) => c.options[i]).join('; ');
  if (c.format === 'flip') return c.a;
  return c.options[c.answer];
}

function cardHTML(c) {
  const calls = [
    c.umpire?.signal && ['Umpire signal', c.umpire.signal],
    c.umpire?.call && ['Umpire call', c.umpire.call],
    c.au && ['Assistant umpire', [c.au.signal, c.au.call].filter(Boolean).join('. ') || 'No signal or call']
  ].filter(Boolean);
  return `
      <article class="qa" id="${esc(c.id.toLowerCase())}">
        <h3>${esc(questionText(c))}</h3>
        ${c.options && c.format !== 'multi' && c.options.length > 2 ? `<ul class="qa-opts">${c.options.map((o, i) => `<li${i === c.answer ? ' class="ok"' : ''}>${esc(o)}</li>`).join('')}</ul>` : ''}
        ${c.format === 'multi' ? `<ul class="qa-opts">${c.options.map((o, i) => `<li${c.answers.includes(i) ? ' class="ok"' : ''}>${esc(o)}</li>`).join('')}</ul>` : ''}
        <p class="qa-answer"><b>Answer:</b> ${esc(answerText(c))}</p>
        <div class="qa-detail">${fmt(c.detail)}</div>
        ${c.hint ? `<p class="qa-hint">Memory hook: ${fmt(c.hint)}</p>` : ''}
        ${calls.length ? `<dl class="qa-calls">${calls.map(([t, d]) => `<dt>${esc(t)}</dt><dd>${fmt(d)}</dd>`).join('')}</dl>` : ''}
        <p class="qa-refs">${(c.refs || []).map((r) => `<span class="ref">${esc(r)}</span>`).join(' ')}${c.basedOn ? ` <span class="small">Reworded from a sample umpire exam paper (${esc(c.basedOn.replace('Sample exam ', ''))}).</span>` : ''}</p>
      </article>`;
}

const faqLD = (cards) => ({
  '@type': 'FAQPage',
  mainEntity: cards.slice(0, 10).map((c) => ({
    '@type': 'Question',
    name: questionText(c),
    acceptedAnswer: { '@type': 'Answer', text: `${answerText(c)}. ${plain(c.detail)}${c.refs?.length ? ` (${c.refs.join(', ')})` : ''}` }
  }))
});

const levelCounts = (cards) => LEVEL_ORDER.map((l) => [l, cards.filter((c) => c.level === l).length]).filter(([, n]) => n);
const countPhrase = (cards) => levelCounts(cards).map(([l, n]) => `${n} ${LEVEL_NAME[l]}`).join(', ');
const sortCards = (cards) => cards.slice().sort((a, b) => LEVEL_ORDER.indexOf(a.level) - LEVEL_ORDER.indexOf(b.level) || a.id.localeCompare(b.id, 'en', { numeric: true }));

// ---- Pages -----------------------------------------------------------------------------------

// Each topic page answers one search intent (see docs/seo-audit.md, "Clusters").
// title/h1/desc use {n}: the number of cards, worked out from the data.
const TOPIC_PAGES = [
  { slug: 'service', topic: 'service', nav: 'Serve rules', title: 'Table Tennis Serve Rules: {n} Questions Answered', h1: 'Table tennis serve rules', desc: 'The table tennis service rules in {n} questions and answers: the toss, the open palm, hiding the ball, lets and faults, each with its ITTF Laws clause.', covers: 'legal and illegal serves: the open palm, the toss, hiding the ball, where the ball must bounce, lets on service and when the umpire faults a serve' },
  { slug: 'let-net-and-edge', topic: 'rally', nav: 'Let, net and edge', title: 'Let, Net and Edge Ball Rules in Table Tennis ({n} Q&As)', h1: 'Let, net and edge ball rules', desc: 'When is it a let, when is it a point? {n} questions on net balls, edge balls, double bounces, volleys and touching the table, with ITTF clauses.', covers: 'good returns, lets, and how a point is won or lost: the net, edges, double bounces, volleys, the free hand and touching the table' },
  { slug: 'doubles', filter: (c) => /\bdoubles\b/i.test(c.q), nav: 'Doubles rules', title: 'Table Tennis Doubles Rules and Serving Order ({n} Q&As)', h1: 'Table tennis doubles rules and serving order', desc: 'Doubles serving and receiving order, the diagonal serve and changing ends in {n} questions and answers, each with its ITTF Laws clause.', covers: 'doubles: the diagonal serve, the order of serving, receiving and striking, and what changes between games and at 5 points in the last game' },
  { slug: 'scoring', topic: 'game', nav: 'Scoring', title: 'Table Tennis Scoring Rules: Games and Matches ({n} Q&As)', h1: 'Table tennis scoring, games and matches', desc: 'How table tennis scoring works: games to 11, the 2-point lead, serve changes, changing ends and the order of play, in {n} questions and answers.', covers: 'games, matches and the order of play: winning a game, deuce, who serves and when, changing ends and the choice of ends and service' },
  { slug: 'equipment', topic: 'equipment', nav: 'Racket and equipment', title: 'Table Tennis Racket, Rubber and Ball Rules ({n} Q&As)', h1: 'Table tennis racket, rubber and equipment rules', desc: 'Racket, rubber, ball, net and table rules in {n} questions and answers: colours, authorised coverings, racket tests and damage, with ITTF clauses.', covers: 'equipment: the table, net, ball and racket, rubber colours and authorised coverings (LARC), racket control and damaged rackets' },
  { slug: 'time-outs-and-intervals', topic: 'continuity', nav: 'Time-outs and intervals', title: 'Table Tennis Time-Out and Interval Rules ({n} Q&As)', h1: 'Table tennis time-outs, intervals and breaks', desc: 'Time-outs, practice, intervals between games, towelling and injury breaks in table tennis, in {n} questions and answers with ITTF clauses.', covers: 'continuity of play: the warm-up, time-outs, intervals between games, towelling breaks and breaks for injury' },
  { slug: 'expedite-system', topic: 'expedite', nav: 'Expedite system', title: 'Table Tennis Expedite System Explained ({n} Q&As)', h1: 'The table tennis expedite system', desc: 'When the expedite system starts, how it changes serving and how 13 strokes win the receiver the point: {n} questions and answers with ITTF clauses.', covers: 'the expedite system: when it comes in, how serving changes and how the stroke count works' },
  { slug: 'yellow-and-red-cards', topic: 'behaviour', nav: 'Yellow and red cards', title: 'Yellow and Red Cards in Table Tennis ({n} Q&As)', h1: 'Yellow and red cards, advice and behaviour', desc: 'Yellow and red cards, penalty points, coaching advice between rallies and bad behaviour in table tennis, in {n} questions and answers.', covers: 'advice to players, misbehaviour, warnings, yellow and red cards and penalty points' },
  { slug: 'umpire-signals', topic: 'signals', nav: 'Umpire signals', title: 'Table Tennis Umpire Hand Signals and Calls ({n} Q&As)', h1: 'Table tennis umpire hand signals and calls', desc: 'The umpire’s hand signals and calls for points, lets, faults and the score, in {n} questions and answers from the Handbook for Match Officials.', covers: 'calls and signals: how the umpire announces points, lets, faults, the score and the server, and the assistant umpire’s signals' },
  { slug: 'umpires-and-referees', topic: 'officials', nav: 'Umpires and referees', title: 'Table Tennis Umpire and Referee Duties ({n} Q&As)', h1: 'Umpire and referee duties, and appeals', desc: 'What the umpire, assistant umpire and referee decide in table tennis, and how appeals work, in {n} questions and answers with ITTF clauses.', covers: 'match officials: the umpire, assistant umpire and referee, who decides what, and appeals' },
  { slug: 'clothing-and-conditions', topic: 'clothing', nav: 'Clothing and conditions', title: 'Table Tennis Clothing and Playing Conditions Rules', h1: 'Table tennis clothing and playing conditions', desc: 'Shirt and shorts colours, numbers and advertising, lighting and the playing area in table tennis: {n} questions and answers with ITTF clauses.', covers: 'clothing and playing conditions: colours, numbers and advertising on clothing, lighting, flooring and the playing area' },
  { slug: 'definitions', topic: 'definitions', nav: 'Definitions', title: 'Table Tennis Definitions: Rally, Let, Point ({n} Q&As)', h1: 'Table tennis definitions', desc: 'What a rally, let, point, racket hand, free hand and the court mean in the Laws of Table Tennis: {n} questions and answers with clauses.', covers: 'the definitions in the Laws: rally, in play, let, point, racket hand, free hand, strike, obstruct and the court' },
  { slug: 'para-table-tennis', topic: 'para', nav: 'Para table tennis', title: 'Para Table Tennis Rules: {n} Questions and Answers', h1: 'Para table tennis rules', desc: 'Para table tennis rules for wheelchair and standing players: serves, lets and the wheelchair in {n} questions and answers with ITTF clauses.', covers: 'para table tennis: service and lets for wheelchair players, the wheelchair and feet, and standing classes' }
];

const FOOT_LINKS = () => [
  ['rules/', 'All rules'], ...TOPIC_PAGES.map((p) => [`rules/${p.slug}/`, p.nav]),
  ['rules/in-numbers/', 'Rules in numbers'], ['guides/', 'Guides'], ['table-tennis-rules-quiz/', 'Rules quiz'], ['become-a-table-tennis-umpire/', 'Become an umpire']
];

function page({ path, title, desc, h1, crumbs, body, ld, noindex, image, modified }) {
  const url = SITE + path;
  const fullTitle = `${title} | ${BRAND}`.length <= 60 ? `${title} | ${BRAND}` : title;
  const img = image ? SITE + image : SITE + 'img/og.png';
  const trail = [['', 'Home'], ...crumbs];
  const breadcrumb = { '@type': 'BreadcrumbList', itemListElement: trail.map(([p, n], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item: SITE + p })) };
  const graph = [
    { '@type': 'WebPage', '@id': url + '#webpage', url, name: title, description: desc, inLanguage: 'en-GB', isPartOf: { '@id': SITE + '#website' }, publisher: { '@id': SITE + '#organization' }, breadcrumb: { '@id': url + '#breadcrumb' }, primaryImageOfPage: img, ...(modified ? { dateModified: modified } : {}) , ...(ld?.webpage || {}) },
    { ...breadcrumb, '@id': url + '#breadcrumb' },
    { '@type': 'WebSite', '@id': SITE + '#website', name: BRAND, url: SITE },
    { '@type': 'Organization', '@id': SITE + '#organization', name: BRAND, url: SITE, logo: SITE + 'icons/icon-512.png' },
    ...(ld?.extra || [])
  ];
  return `<!doctype html>
<html lang="en-GB">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(fullTitle)}</title>
<meta name="description" content="${esc(desc)}">
${noindex ? '<meta name="robots" content="noindex, follow">\n' : ''}<link rel="canonical" href="${url}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="${BRAND}">
<meta property="og:url" content="${url}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${img}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:locale" content="en_GB">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(desc)}">
<meta name="twitter:image" content="${img}">
<meta name="theme-color" content="#1C4E8F">
<link rel="icon" href="/icons/icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/icons/icon-192.png">
<link rel="manifest" href="/manifest.webmanifest">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700&family=Source+Sans+3:wght@400;600;700&display=optional">
<link rel="stylesheet" href="/css/styles.css">
<link rel="stylesheet" href="/css/pages.css">
<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph })}</script>
${UMAMI}

<header class="page-head">
  <a class="page-brand" href="/">TT Umpire <span>Study</span></a>
  <a class="btn slim-btn" href="/#study">Open app</a>
</header>

<main class="shell page">
  <nav class="crumbs" aria-label="Breadcrumb"><ol>${trail.map(([p, n], i) => i === trail.length - 1 ? `<li aria-current="page">${esc(n)}</li>` : `<li><a href="/${p}">${esc(n)}</a></li>`).join('')}</ol></nav>
  <h1 class="page-h1">${esc(h1)}</h1>
${body}
</main>

<footer class="site-foot page-foot">
  <nav aria-label="Rules by topic">
    ${FOOT_LINKS().map(([p, n]) => `<a href="/${p}">${esc(n)}</a>`).join('\n    ')}
  </nav>
  <p>${BRAND} · free and ad-free · based on the ITTF <i>Laws of Table Tennis</i> (2023-24) and <i>Handbook for Match Officials</i> (17th edition)${modified ? ` · updated ${fmtDate(modified)}` : ''}</p>
</footer>
`;
}

const fill = (s, n) => s.replace('{n}', n);
const appCTA = (text = 'Practise these questions in the app') => `
  <div class="page-cta panel">
    <p><b>Learn them for good.</b> TT Umpire Study turns these questions into short daily practice with spaced repetition, tests and a doubles serving-order trainer. Free, no account, works offline.</p>
    <a class="btn" href="/#study">${esc(text)}</a>
  </div>`;

function topicPage(def, cards, modified, guides = []) {
  const mine = guides.filter((g) => g.topics.includes(def.slug));
  const list = sortCards(cards);
  const n = list.length;
  const path = `rules/${def.slug}/`;
  const others = TOPIC_PAGES.filter((p) => p !== def);
  const sections = levelCounts(list).map(([lvl, k]) => `
  <section class="panel" id="${lvl}">
    <h2 class="h">${esc(LEVEL_NAME[lvl])} <span class="small">(${k} question${k === 1 ? '' : 's'})</span></h2>
    ${list.filter((c) => c.level === lvl).map(cardHTML).join('')}
  </section>`).join('');
  const body = `
  <p class="page-lead">${n} questions and answers on ${esc(def.covers)}. They come from the ITTF <i>Laws of Table Tennis</i> (2023-24) and the <i>Handbook for Match Officials</i> (17th edition), and each answer cites its clause. By level: ${countPhrase(list)}.</p>
  <p class="page-jump">${levelCounts(list).map(([l]) => `<a href="#${l}">${esc(LEVEL_NAME[l])}</a>`).join(' · ')}</p>
${appCTA()}
${sections}
  <section class="panel related">
    ${mine.length ? `<h2 class="h">Guides</h2>
    <ul class="rel-list">${mine.map((g) => `<li><a href="/guides/${g.slug}/">${esc(g.title)}</a></li>`).join('')}</ul>` : ''}
    <h2 class="h">More table tennis rules</h2>
    <ul class="rel-list">${others.map((p) => `<li><a href="/rules/${p.slug}/">${esc(p.nav)}</a></li>`).join('')}<li><a href="/table-tennis-rules-quiz/">Rules quiz: true or false and umpire decisions</a></li><li><a href="/become-a-table-tennis-umpire/">How to become a table tennis umpire</a></li></ul>
    <p><a href="/rules/">All table tennis rules by topic</a></p>
  </section>`;
  return {
    path, n, noindex: n < MIN_CARDS,
    html: page({
      path, title: fill(def.title, n), desc: fill(def.desc, n), h1: def.h1, modified,
      crumbs: [['rules/', 'Rules'], [path, def.nav]], body, image: `img/og/${def.slug}.png`,
      ld: { webpage: { '@type': ['WebPage', 'CollectionPage'], about: { '@type': 'Thing', name: def.h1 } }, extra: [faqLD(list)] }
    })
  };
}

function hubPage(topicData, quizN, modified) {
  const total = topicData.reduce((s, t) => s + t.n, 0);
  const path = 'rules/';
  const itemList = { '@type': 'ItemList', itemListElement: topicData.map((t, i) => ({ '@type': 'ListItem', position: i + 1, url: SITE + `rules/${t.def.slug}/`, name: t.def.nav })) };
  const body = `
  <p class="page-lead">The Laws of Table Tennis, explained through ${total} questions and answers in ${topicData.length} topics, plus a ${quizN}-question rules quiz. Every answer comes from the ITTF <i>Laws of Table Tennis</i> (2023-24) or the <i>Handbook for Match Officials</i> (17th edition) and cites its clause. For club, league and casual players, and for umpires working towards a qualification.</p>
  <p>New to the rules? Each topic starts with its <b>Basic</b> questions: the ones every player should know.</p>
  <section class="panel">
    <h2 class="h">Rules by topic</h2>
    <div class="topic-grid">
      ${topicData.map((t) => `<a class="topic-card" href="/rules/${t.def.slug}/"><b>${esc(t.def.nav)}</b><span class="small">${t.n} questions · ${esc(countPhrase(t.cards))}</span></a>`).join('\n      ')}
    </div>
  </section>
  <section class="panel">
    <h2 class="h">Test yourself</h2>
    <p><a href="/rules/in-numbers/">Table tennis rules in numbers</a>: net height, ball size, toss height, time limits and the other key figures, each with its clause.</p>
    <p><a href="/table-tennis-rules-quiz/">Table tennis rules quiz</a>: ${quizN} true-or-false and “what is your decision?” questions in the style of an umpire exam.</p>
    <p><a href="/become-a-table-tennis-umpire/">How to become a table tennis umpire</a>: the five umpire levels and the steps to qualify.</p>
  </section>
${appCTA('Start practising in the app')}
  <p class="small">The official documents, including the Handbook for Match Officials, are on the <a href="https://www.ittf.com/committees/umpires-referees/documents" rel="noopener">ITTF Umpires and Referees documents page</a>.</p>`;
  return {
    path, n: total,
    html: page({
      path, title: `Table Tennis Rules: ${total} Questions and Answers`, modified,
      desc: `Learn the table tennis rules by topic: serves, lets, scoring, doubles, equipment, time-outs and signals. ${total} questions and answers with ITTF clauses.`,
      h1: 'Table tennis rules, explained by topic', crumbs: [[path, 'Rules']], body, image: 'img/og/rules.png',
      ld: { webpage: { '@type': ['WebPage', 'CollectionPage'], mainEntity: itemList } }
    })
  };
}

function quizPage(cards, modified) {
  const list = cards.slice().sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }));
  const n = list.length;
  const tf = list.filter((c) => c.format === 'tf');
  const calls = list.filter((c) => c.format === 'call');
  const path = 'table-tennis-rules-quiz/';
  const body = `
  <p class="page-lead">${n} table tennis rules questions in the style of an umpire exam: ${tf.length} true-or-false statements and ${calls.length} “what is your decision?” situations. They are reworded from a sample Level 1 umpire exam paper, and each answer was checked against the ITTF Laws and the Handbook for Match Officials and cites its clause.</p>
  <p class="page-jump"><a href="#true-or-false">True or false</a> · <a href="#your-decision">Your decision</a></p>
${appCTA('Take a timed test in the app')}
  <section class="panel" id="true-or-false">
    <h2 class="h">True or false <span class="small">(${tf.length} questions)</span></h2>
    ${tf.map(cardHTML).join('')}
  </section>
  <section class="panel" id="your-decision">
    <h2 class="h">What is your decision? <span class="small">(${calls.length} questions)</span></h2>
    <p class="small">A and X are the players in singles; A/B and X/Y are the pairs in doubles.</p>
    ${calls.map(cardHTML).join('')}
  </section>
  <section class="panel related">
    <h2 class="h">Learn the rules by topic</h2>
    <ul class="rel-list">${TOPIC_PAGES.map((p) => `<li><a href="/rules/${p.slug}/">${esc(p.nav)}</a></li>`).join('')}</ul>
  </section>`;
  return {
    path, n, noindex: n < MIN_CARDS,
    html: page({
      path, title: `Table Tennis Rules Quiz: ${n} Umpire Exam Questions`, modified,
      desc: `${n} table tennis rules quiz questions with answers: ${tf.length} true or false and ${calls.length} umpire decisions, in the style of a Level 1 umpire exam.`,
      h1: 'Table tennis rules quiz', crumbs: [[path, 'Rules quiz']], body, image: 'img/og/quiz.png',
      ld: { webpage: { about: { '@type': 'Thing', name: 'Laws of Table Tennis' } }, extra: [faqLD(list)] }
    })
  };
}

const host = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };

function umpirePage(modified) {
  const path = 'become-a-table-tennis-umpire/';
  const body = `
  <p class="page-lead">Table Tennis England and the ITTF use the same <b>five umpire levels</b>. Each country runs Levels 1 and 2, and the ITTF runs the three international badges (White, Blue and Gold). Here is what each level involves and how to get started.</p>
  <section class="panel">
    <h2 class="h">The five umpire levels</h2>
    ${LEVELS.map((l) => `
    <article class="qa">
      <h3>Level ${l.n}: ${esc(l.name)}${l.badgeName ? ` (${esc(l.badgeName)})` : ''}</h3>
      <p><b>Where:</b> ${esc(l.where)}</p>
      <p><b>Qualifying:</b> ${esc(l.exam)}</p>
      <p class="small"><b>TT Umpire Study:</b> ${esc(COVER_LABEL[l.cover].replace(/^[^A-Za-z]+/, ''))}. ${esc(l.coverText.replace(/^(Strong|Good[^:]*|Partly): /, ''))}</p>
    </article>`).join('')}
  </section>
  <section class="panel">
    <h2 class="h">How to become a table tennis umpire, step by step</h2>
    <ol class="ump-steps">
      ${STEPS.map((s) => `<li><b>${esc(s.t)}</b><p>${s.d}</p>${s.link ? `<a class="ext" href="${esc(s.link[0])}" rel="noopener">${esc(s.link[1])} ↗</a>` : ''}</li>`).join('\n      ')}
    </ol>
    <p class="small">Want to run competitions? Refereeing is a separate pathway that starts from the Level 1 umpire qualification.</p>
  </section>
${appCTA('Start revising for Level 1')}
  <section class="panel">
    <h2 class="h">Official links</h2>
    ${LINKS.map((g) => `<h3 class="h3">${esc(g.group)}</h3>
    <ul class="rel-list">${g.items.map(([t, d, u]) => `<li><a href="${esc(u)}" rel="noopener">${esc(t)}</a> <span class="small">${esc(d)} (${esc(host(u))})</span></li>`).join('')}</ul>`).join('\n    ')}
  </section>
  <section class="panel related">
    <h2 class="h">Revise the rules</h2>
    <ul class="rel-list"><li><a href="/rules/">All table tennis rules by topic</a></li><li><a href="/table-tennis-rules-quiz/">Rules quiz in the style of a Level 1 exam</a></li><li><a href="/rules/umpire-signals/">Umpire hand signals and calls</a></li><li><a href="/rules/umpires-and-referees/">Umpire and referee duties</a></li></ul>
  </section>
  <p class="small">Requirements, prices and course formats change. This page was checked in ${esc(CHECKED)} against Table Tennis England and the ITTF's <i>Umpire Career Development</i> document (January 2025). Always confirm with Table Tennis England or your national association before booking.</p>`;
  const faq = { '@type': 'FAQPage', mainEntity: LEVELS.map((l) => ({ '@type': 'Question', name: `What is a Level ${l.n} table tennis umpire${l.badgeName ? ` (${l.badgeName})` : ''}?`, acceptedAnswer: { '@type': 'Answer', text: `${l.name}. Where: ${l.where}. Qualifying: ${l.exam}` } })) };
  return {
    path, n: LEVELS.length,
    html: page({
      path, title: 'How to Become a Table Tennis Umpire: Levels 1 to 5', modified,
      desc: 'The five table tennis umpire levels, from Level 1 Basic Umpire to the ITTF Gold Badge: what each involves, how to qualify and official course links.',
      h1: 'How to become a table tennis umpire', crumbs: [[path, 'Become an umpire']], body, image: 'img/og/umpire.png',
      ld: { extra: [faq] }
    })
  };
}

// The linkable asset: every number-answer card as a table, with a CSV download and Dataset markup.
export const NUMBERS_CSV = 'rules/in-numbers/table-tennis-rules-in-numbers.csv';
const csvCell = (v) => (/[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v));

function numbersData(cards) {
  const topicPath = (c) => {
    const def = TOPIC_PAGES.find((p) => p.topic === c.topic);
    return def ? `rules/${def.slug}/#${c.id.toLowerCase()}` : '';
  };
  return cards.filter((c) => c.format === 'number').sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }))
    .map((c) => ({ id: c.id, topic: (manifest.topics.find((t) => t.id === c.topic) || {}).name || c.topic, q: c.q, value: c.value, unit: c.unit || '', refs: c.refs || [], detail: c.detail, link: topicPath(c) }));
}

export function numbersCsv(rows) {
  const head = ['id', 'topic', 'question', 'value', 'unit', 'clauses', 'url'];
  return [head, ...rows.map((r) => [r.id, r.topic, r.q, r.value, r.unit, r.refs.join('; '), r.link ? SITE + r.link : ''])].map((r) => r.map(csvCell).join(',')).join('\n') + '\n';
}

function numbersPage(rows, modified) {
  const n = rows.length;
  const path = 'rules/in-numbers/';
  const body = `
  <p class="page-lead">The ${n} numbers in the Laws of Table Tennis and the Handbook for Match Officials that TT Umpire Study asks about: the height of the net, the size and weight of the ball, how high the toss must go, how long breaks last and when the expedite system starts. Each figure links to its clause and to the full explanation.</p>
  <section class="panel">
    <h2 class="h">The numbers</h2>
    <div class="num-table-wrap"><table class="num-table">
      <thead><tr><th scope="col">Question</th><th scope="col">Answer</th><th scope="col">Clause</th></tr></thead>
      <tbody>
        ${rows.map((r) => `<tr id="${esc(r.id.toLowerCase())}"><td>${r.link ? `<a href="/${r.link}">${esc(r.q)}</a>` : esc(r.q)}</td><td class="num">${esc(String(r.value))}&nbsp;${esc(r.unit)}</td><td>${r.refs.map((x) => `<span class="ref">${esc(x)}</span>`).join(' ')}</td></tr>`).join('\n        ')}
      </tbody>
    </table></div>
    <p><a class="btn ghost slim-btn" href="/${NUMBERS_CSV}" download>Download as CSV</a></p>
  </section>
  <section class="panel">
    <h2 class="h">How this table is made</h2>
    <p>Every row is a question card in TT Umpire Study whose answer is a number. Each answer was taken from the ITTF <i>Laws of Table Tennis</i> (2023-24, issue of 22 July 2024) or the ITTF <i>Handbook for Match Officials</i> (17th edition, July 2023), and the clause is shown next to it. The table is rebuilt from the cards whenever they change${modified ? `; it was last updated on ${fmtDate(modified)}` : ''}.</p>
    <h3 class="h3">Using or citing it</h3>
    <p>You're welcome to link to this page or use the figures, for example in a club handbook, a coaching session or an article. Please link to <a href="${SITE}${path}">${SITE}${path}</a>. For anything official, check the current ITTF documents, which are on the <a href="https://www.ittf.com/committees/umpires-referees/documents" rel="noopener">ITTF Umpires and Referees documents page</a>.</p>
    <h3 class="h3">A badge for your club website</h3>
    <p><img src="/img/badge.svg" width="220" height="44" alt="Table tennis rules explained: TT Umpire Study"></p>
    <p class="small">Copy this HTML to show the badge, linking your members to the rules:</p>
    <pre class="snippet"><code>${esc(BADGE_SNIPPET)}</code></pre>
  </section>
${appCTA('Learn them with flashcards')}`;
  const dataset = {
    '@type': 'Dataset', '@id': SITE + path + '#dataset', name: 'Table tennis rules in numbers', url: SITE + path,
    description: `${n} numerical values from the ITTF Laws of Table Tennis (2023-24) and the ITTF Handbook for Match Officials (17th edition): net height, ball size, toss height, time limits and more, each with its clause.`,
    inLanguage: 'en-GB', isAccessibleForFree: true, creator: { '@id': SITE + '#organization' }, publisher: { '@id': SITE + '#organization' },
    keywords: ['table tennis rules', 'table tennis measurements', 'ITTF Laws of Table Tennis', 'umpire'],
    isBasedOn: [{ '@type': 'CreativeWork', name: manifest.sources.Law }, { '@type': 'CreativeWork', name: manifest.sources.HMO }],
    variableMeasured: rows.map((r) => r.q),
    distribution: [{ '@type': 'DataDownload', encodingFormat: 'text/csv', contentUrl: SITE + NUMBERS_CSV }],
    ...(modified ? { dateModified: modified } : {})
  };
  return {
    path, n, noindex: n < MIN_CARDS, csv: numbersCsv(rows),
    html: page({
      path, title: `Table Tennis Rules in Numbers: ${n} Key Measurements`, modified,
      desc: `Net height, ball size and weight, toss height, time-outs and the expedite count: ${n} numbers from the table tennis rules, with ITTF clauses and a CSV.`,
      h1: 'Table tennis rules in numbers', crumbs: [['rules/', 'Rules'], [path, 'In numbers']], body, image: 'img/og/in-numbers.png',
      ld: { extra: [dataset] }
    })
  };
}

// ---- Guides: content/guides/*.md with front matter. Only status: published is built. ---------

export const GUIDE_DIR = 'content/guides';

function parseGuide(file) {
  const raw = read(`${GUIDE_DIR}/${file}`);
  const [, fm, body] = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  const meta = {};
  for (const line of fm.split('\n')) {
    const m = line.match(/^([a-z_]+):\s*(.*)$/);
    if (m && m[2]) meta[m[1]] = m[2].trim();
  }
  const title = (body.match(/^# (.+)$/m) || [])[1];
  const cited = [...new Set([...body.matchAll(/\[([A-Z]{3}-\d+(?:, [A-Z]{3}-\d+)*)\]/g)].flatMap((m) => m[1].split(', ')))];
  return { file, ...meta, title, body, cited, topics: (meta.topics || '').split(',').map((t) => t.trim()).filter(Boolean) };
}

export function loadGuides() {
  if (!existsSync(join(ROOT, GUIDE_DIR))) return [];
  return readdirSync(join(ROOT, GUIDE_DIR)).filter((f) => f.endsWith('.md')).sort().map(parseGuide).filter((g) => g.status === 'published');
}

// A small Markdown subset: ## and ### headings, paragraphs, - and 1. lists, **bold**, *italic*, [links](url).
// Card IDs in [brackets] are dropped from the text; those cards are listed under the guide instead.
function inline(t) {
  return esc(t.replace(/ ?\[[A-Z]{3}-\d+(?:, [A-Z]{3}-\d+)*\]/g, ''))
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, txt, url) => `<a href="${url}">${txt}</a>`)
    .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
    .replace(/\*(.+?)\*/g, '<i>$1</i>');
}

export function markdown(md) {
  const out = [];
  let list = null;
  let para = [];
  const flush = () => {
    if (para.length) out.push(`<p>${inline(para.join(' '))}</p>`);
    para = [];
    if (list) out.push(`</${list}>`);
    list = null;
  };
  for (const line of md.split('\n')) {
    let m;
    if (!line.trim()) { flush(); continue; }
    if (/^# /.test(line)) { flush(); continue; } // the H1 comes from the page template
    if ((m = line.match(/^(#{2,3}) (.+)$/))) { flush(); out.push(m[1] === '##' ? `<h2 class="h">${inline(m[2])}</h2>` : `<h3 class="h3">${inline(m[2])}</h3>`); continue; }
    const li = line.match(/^(\d+\.|-) (.+)$/);
    if (li) {
      if (para.length) { out.push(`<p>${inline(para.join(' '))}</p>`); para = []; }
      const tag = li[1] === '-' ? 'ul' : 'ol';
      if (list !== tag) { if (list) out.push(`</${list}>`); out.push(`<${tag} class="guide-list">`); list = tag; }
      out.push(`<li>${inline(li[2])}</li>`);
      continue;
    }
    if (list && /^\s+/.test(line)) { out[out.length - 1] = out[out.length - 1].replace(/<\/li>$/, ` ${inline(line.trim())}</li>`); continue; }
    if (list) { out.push(`</${list}>`); list = null; }
    para.push(line.trim());
  }
  flush();
  return out.join('\n    ');
}

function guidePage(g, byId, modified) {
  const path = `guides/${g.slug}/`;
  const cards = g.cited.map((id) => byId.get(id)).filter(Boolean);
  const sources = [...g.body.matchAll(/\(((?:Law|HMO) [^)]+)\)/g)].length;
  const body = `
  <p class="small guide-meta">Published ${esc(fmtDate(g.published))}${modified && modified !== g.published ? ` · updated ${esc(fmtDate(modified))}` : ''} · based on the ITTF <i>Laws of Table Tennis</i> (2023-24) and <i>Handbook for Match Officials</i> (17th edition)</p>
  <article class="panel guide">
    ${markdown(g.body)}
  </article>
  <section class="panel">
    <h2 class="h">The questions behind this guide <span class="small">(${cards.length})</span></h2>
    <p class="small">Every point above comes from these question cards, with the full explanation and clause.</p>
    ${cards.map(cardHTML).join('')}
  </section>
${appCTA()}
  <section class="panel related">
    <h2 class="h">Related</h2>
    <ul class="rel-list">${g.topics.map((t) => TOPIC_PAGES.find((p) => p.slug === t)).filter(Boolean).map((p) => `<li><a href="/rules/${p.slug}/">${esc(p.nav)}</a></li>`).join('')}<li><a href="/guides/">All guides</a></li><li><a href="/rules/">All table tennis rules by topic</a></li></ul>
  </section>`;
  const article = {
    '@type': 'Article', '@id': SITE + path + '#article', headline: g.title, description: g.description, inLanguage: g.language || 'en-GB',
    datePublished: g.published, ...(modified ? { dateModified: modified } : {}), url: SITE + path, image: SITE + `img/og/guide-${g.slug}.png`,
    author: { '@id': SITE + '#organization' }, publisher: { '@id': SITE + '#organization' }, mainEntityOfPage: { '@id': SITE + path + '#webpage' },
    isBasedOn: [{ '@type': 'CreativeWork', name: manifest.sources.Law }, { '@type': 'CreativeWork', name: manifest.sources.HMO }]
  };
  return {
    path, n: cards.length, sources,
    html: page({ path, title: g.title, desc: g.description, h1: g.title, modified: modified || g.published, crumbs: [['guides/', 'Guides'], [path, g.crumb || g.title]], body, image: `img/og/guide-${g.slug}.png`, ld: { extra: [article] } })
  };
}

function guidesIndexPage(guides, modified) {
  const path = 'guides/';
  const body = `
  <p class="page-lead">Short, plain-English guides to the table tennis rules. Every point comes from a question card in TT Umpire Study and cites its clause in the ITTF <i>Laws of Table Tennis</i> or the <i>Handbook for Match Officials</i>.</p>
  <section class="panel">
    <ul class="guide-index">
      ${guides.map((g) => `<li><a href="/guides/${g.slug}/"><b>${esc(g.title)}</b></a><span class="small">${esc(g.description)}</span></li>`).join('\n      ')}
    </ul>
  </section>
  <section class="panel related">
    <h2 class="h">More</h2>
    <ul class="rel-list"><li><a href="/rules/">All table tennis rules by topic</a></li><li><a href="/rules/in-numbers/">Table tennis rules in numbers</a></li><li><a href="/table-tennis-rules-quiz/">Rules quiz</a></li></ul>
  </section>`;
  return {
    path, n: guides.length, noindex: guides.length < 1,
    html: page({
      path, title: `Table Tennis Rules Guides (${guides.length})`, modified,
      desc: `${guides.length} plain-English guides to the table tennis rules: ${guides.map((g) => g.title.split(':')[0].toLowerCase()).join('; ')}.`.slice(0, 155),
      h1: 'Table tennis rules guides', crumbs: [[path, 'Guides']], body, image: 'img/og/guides.png',
      ld: { webpage: { '@type': ['WebPage', 'CollectionPage'], mainEntity: { '@type': 'ItemList', itemListElement: guides.map((g, i) => ({ '@type': 'ListItem', position: i + 1, url: SITE + `guides/${g.slug}/`, name: g.title })) } } }
    })
  };
}

// ---- Build -----------------------------------------------------------------------------------

const CARD_SOURCES = ['data/cards', 'data/manifest.json'];
export const BADGE_SNIPPET = `<a href="${SITE}rules/"><img src="${SITE}img/badge.svg" width="220" height="44" alt="Table tennis rules explained: TT Umpire Study"></a>`;

// llms.txt (llmstxt.org): a plain summary and page list for AI assistants, built from the same data.
export function llmsTxt(built) {
  const get = (b, re) => ((b.html.match(re) || [])[1] || '').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"');
  const line = (b) => `- [${get(b, /<h1 class="page-h1">([^<]*)</)}](${SITE}${b.path}): ${get(b, /<meta name="description" content="([^"]*)"/)}`;
  const idx = built.filter((b) => !b.noindex);
  const topics = idx.filter((b) => /^rules\/[^/]+\/$/.test(b.path) && b.path !== 'rules/in-numbers/');
  const rest = idx.filter((b) => !topics.includes(b));
  return `# ${BRAND}

> A free study app for the table tennis rules: spaced-repetition flashcards, practice tests and a doubles serving-order trainer, based on the ITTF Laws of Table Tennis (2023-24) and the ITTF Handbook for Match Officials (17th edition). For umpires working towards a qualification and for club, league and casual players. No account, no adverts, works offline.

Every answer on these pages cites its clause in the ITTF Laws of Table Tennis ("Law") or the Handbook for Match Officials ("HMO"). For anything official, check the current ITTF documents: https://www.ittf.com/committees/umpires-referees/documents

## Rules by topic

${topics.map(line).join('\n')}

## Overview, quiz and data

${rest.map(line).join('\n')}
- [Rules in numbers as CSV](${SITE}${NUMBERS_CSV}): the same figures as a CSV file.

## The app

- [TT Umpire Study app](${SITE}): daily practice, tests, the doubles serving-order trainer and progress stats (runs in the browser).
`;
}

export function buildAll() {
  const cards = loadCards();
  const topicCards = cards.filter((c) => c.deck !== EXAM_DECK);
  const quizCards = cards.filter((c) => c.deck === EXAM_DECK);
  const topicData = TOPIC_PAGES.map((def) => {
    const list = topicCards.filter(def.filter || ((c) => c.topic === def.topic));
    return { def, cards: list, n: list.length };
  });
  const cardsMod = lastChanged(CARD_SOURCES);
  const guides = loadGuides();
  const byId = new Map(cards.map((c) => [c.id, c]));
  const built = [
    ...topicData.map((t) => topicPage(t.def, t.cards, cardsMod, guides)),
    ...guides.map((g) => guidePage(g, byId, lastChanged([`${GUIDE_DIR}/${g.file}`]))),
    ...(guides.length ? [guidesIndexPage(guides, lastChanged([GUIDE_DIR]))] : []),
    quizPage(quizCards, cardsMod),
    umpirePage(lastChanged(['js/umpire.js'])),
    numbersPage(numbersData(cards), cardsMod),
    hubPage(topicData, quizCards.length, cardsMod)
  ];
  const sources = (b) => (b.path.startsWith('become') ? ['js/umpire.js'] : b.path.startsWith('guides/') ? [GUIDE_DIR, ...CARD_SOURCES] : CARD_SOURCES);
  const list = [
    { path: '', sources: ['index.html', 'data', 'js'] },
    ...built.filter((b) => !b.noindex).map((b) => ({ path: b.path, sources: sources(b) }))
  ];
  return { built, list, images: [['rules', 'Table tennis rules, explained by topic'], ['in-numbers', 'Table tennis rules in numbers'], ...(guides.length ? [['guides', 'Table tennis rules guides']] : []), ...guides.map((g) => [`guide-${g.slug}`, g.title]), ['quiz', 'Table tennis rules quiz'], ['umpire', 'How to become a table tennis umpire'], ...TOPIC_PAGES.map((p) => [p.slug, p.h1])] };
}

// Every indexable page: path relative to the site root, and the source files it is built from.
export function pages() {
  return buildAll().list;
}

export function sitemapXml(list) {
  const urls = list.map((p) => {
    const mod = lastChanged(p.sources);
    return `  <url>\n    <loc>${SITE}${p.path}</loc>${mod ? `\n    <lastmod>${mod}</lastmod>` : ''}\n  </url>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`;
}

async function images(list) {
  const { chromium } = createRequire(import.meta.url)('playwright');
  const tpl = read('scripts/og-image.html');
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
  mkdirSync(join(ROOT, 'img/og'), { recursive: true });
  for (const [slug, h1] of list) {
    const html = tpl.replace(/<h1>[\s\S]*?<\/h1>/, `<h1>${esc(h1)}</h1>`).replace(/<p>[\s\S]*?<\/p>/, '<p>Questions and answers with clauses from the ITTF Laws of Table Tennis.</p>');
    await p.setContent(html, { waitUntil: 'networkidle' });
    await p.screenshot({ path: join(ROOT, `img/og/${slug}.png`) });
  }
  await b.close();
}

export async function build({ withImages = false } = {}) {
  const { built, list, images: imgs } = buildAll();
  for (const b of built) {
    mkdirSync(join(ROOT, b.path), { recursive: true });
    writeFileSync(join(ROOT, b.path, 'index.html'), b.html);
  }
  for (const b of built) if (b.csv) writeFileSync(join(ROOT, NUMBERS_CSV), b.csv);
  writeFileSync(join(ROOT, 'llms.txt'), llmsTxt(built));
  writeFileSync(join(ROOT, 'sitemap.xml'), sitemapXml(list));
  if (withImages) await images(imgs);
  return { pages: built.length, indexable: list.length, missingImages: imgs.filter(([s]) => !existsSync(join(ROOT, `img/og/${s}.png`))).map(([s]) => s) };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const r = await build({ withImages: process.argv.includes('--images') });
  console.log(`${r.pages} generated page(s); sitemap.xml: ${r.indexable} URL(s)${r.missingImages.length ? `; missing share images: ${r.missingImages.join(', ')} (run with --images)` : ''}`);
}
