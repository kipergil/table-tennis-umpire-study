// "More table tennis tools" page: the author's other free table-tennis apps and sites.
// The list mirrors https://kipergil.github.io/tools/ (tools-data.js, line "tabletennis"); pictures are in img/tools/.

let ctx = null;
export function initTools(c) { ctx = c; }

const HUB = {
  name: 'Table Tennis Tools', url: 'https://table-tennis-tools.vercel.app', img: 'table-tennis-tools',
  desc: 'The home for all my table-tennis apps: open source, free forever and ad-free, from scorecards to umpiring to gear.'
};

const GROUPS = [
  { title: 'Matches and scoring', items: [
    { name: 'TT Scoreboard', url: 'https://table-tennis-scoreboard-zeta.vercel.app', img: 'tt-scoreboard', tag: 'For umpires',
      desc: 'An offline digital scoreboard for umpires: scores, service order, timers, cards and full match history. The perfect partner to what you learn here.' },
    { name: 'SnapScoreCard', url: 'https://www.snapscorecard.xyz/', img: 'snapscorecard', tag: 'For leagues',
      desc: 'Snap a photo of a table tennis, padel or pickleball scorecard to get a clean PDF, a shareable link and an Instagram-ready result card.' }
  ] },
  { title: 'Train and improve', items: [
    { name: 'RallyTrack', url: 'https://table-tennis-rally-track.vercel.app/', img: 'rallytrack', tag: 'For players',
      desc: 'Table tennis analysis from one phone camera: shots, speeds, landing spots, score and technique tips, all worked out on your phone.' },
    { name: 'Table Tennis Camps', url: 'https://www.tabletenniscamps.com/', img: 'table-tennis-camps', tag: 'Worldwide',
      desc: 'A weekly-refreshed feed of table-tennis camps worldwide: holiday, adult, high-performance and residential.' }
  ] },
  { title: 'Equipment', items: [
    { name: 'TT Bench', url: 'https://table-tennis-bench.vercel.app', img: 'table-tennis-bench', tag: 'Compare gear',
      desc: 'Search, filter and compare 90+ rubbers, blades, bats, tables, balls and robots side by side on a normalised 10-point scale.' }
  ] },
  { title: 'Places to play', items: [
    { name: 'TT Venues (UK)', url: 'https://maps.app.goo.gl/BXR7gQ7UMRn5Qdc67', img: 'map-ttvenues', tag: 'Google Maps',
      desc: '36 table-tennis clubs, centres and ping-pong bars around the UK, mostly in and around London, on a shared Google Maps list.' },
    { name: 'Masa Tenisi Türkiye', url: 'https://masatenisi-turkiye.vercel.app/', img: 'masa-tenisi-turkiye', tag: 'In Turkish',
      desc: 'Where to play table tennis in Türkiye: clubs, halls, municipal venues, cafés and coaches across 81 provinces, with a map.' }
  ] }
];

const EXTRAS = [
  { name: 'Awesome Table Tennis', url: 'https://awesome-table-tennis.vercel.app',
    desc: 'A curated directory of table-tennis creators, pro players, courses, gear reviews, communities and places to play.' }
];

const host = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return ''; } };
const ext = 'target="_blank" rel="noopener noreferrer"';

function toolCard(t) {
  return `<a class="tt-card" href="${t.url}" ${ext}>
    <img src="img/tools/${t.img}.jpg" alt="" width="640" height="430" loading="lazy" decoding="async">
    <span class="tt-card-body">
      <span class="tt-card-head"><b>${t.name}</b>${t.tag ? `<span class="tag">${t.tag}</span>` : ''}</span>
      <span class="tt-desc">${t.desc}</span>
      <span class="link-host">${host(t.url)} ↗</span>
    </span>
  </a>`;
}

export function renderTools() {
  ctx.app.innerHTML = `
  <div class="topbar"><button class="icon" data-act="back" aria-label="Back">←</button><h1 class="brand">More table tennis tools</h1><span class="icon-spacer"></span></div>

  <div class="panel tt-intro">
    <p>TT Umpire Study is one of a family of <b>free, ad-free table tennis apps</b> I build as a league player. No sign-up, no paywall: pick the one that helps you next.</p>
  </div>

  <a class="tt-hub" href="${HUB.url}" ${ext}>
    <img src="img/tools/${HUB.img}.jpg" alt="" width="640" height="430" loading="lazy" decoding="async">
    <span class="tt-hub-body">
      <span class="tag rec">All apps in one place</span>
      <b>${HUB.name}</b>
      <span class="tt-desc">${HUB.desc}</span>
      <span class="tt-hub-cta">Open Table Tennis Tools ↗</span>
    </span>
  </a>

  ${GROUPS.map((g) => `
  <section class="tt-group" aria-labelledby="tt-${g.title.replace(/\W+/g, '-').toLowerCase()}">
    <h2 class="h" id="tt-${g.title.replace(/\W+/g, '-').toLowerCase()}">${g.title}</h2>
    <div class="tt-grid">${g.items.map(toolCard).join('')}</div>
  </section>`).join('')}

  <section class="panel">
    <h2 class="h">Also worth a look</h2>
    <div class="link-grid">
      ${EXTRAS.map((t) => `<a class="link-card" href="${t.url}" ${ext}><b>${t.name} ↗</b><span class="small">${t.desc}</span><span class="link-host">${host(t.url)}</span></a>`).join('')}
    </div>
  </section>

  <p class="small tt-note">These sites open in a new tab and need a connection. Have an idea for another table tennis tool? <a href="#feedback" data-feedback>Send feedback</a>.</p>`;

  ctx.app.querySelector('[data-act="back"]').addEventListener('click', () => {
    ctx.go(ctx.prevRoute && ctx.prevRoute !== 'tools' ? ctx.prevRoute : 'home');
  });
  // Offline, a picture may be missing: hide it instead of showing a broken image.
  ctx.app.querySelectorAll('.tt-card img, .tt-hub img').forEach((img) => img.addEventListener('error', () => { img.hidden = true; }));
}
