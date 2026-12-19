// "How to use" page: who TT Umpire Study is for, why it helps, how studying works, the menu, question types, shortcuts.

import { supportHTML } from './ui.js';
import { installCardHTML, wireInstall } from './install.js';

let ctx = null;
export function initHelp(c) { ctx = c; }

const SECTIONS = [
  ['who', 'Who it’s for'],
  ['why', 'Why players use it'],
  ['start', 'Quick start'],
  ['install', 'Install on your phone'],
  ['learning', 'How learning works'],
  ['menu', 'The menu'],
  ['types', 'Question types'],
  ['keys', 'Keyboard shortcuts'],
  ['data', 'Your progress and offline use']
];

export function renderHelp() {
  const total = ctx.enabledCards().length;
  ctx.app.innerHTML = `
  <div class="topbar"><h1 class="brand">How to use</h1></div>

  <div class="panel help-intro">
    <p class="help-lead">Know the rules. Play fair. Call it right.</p>
    <p><b>TT Umpire Study</b> is for anyone who wants to know the rules of table tennis properly: <b>umpires</b> preparing for a qualification, and <b>club, league and casual players</b> who want to stop losing points to faults, settle arguments quickly and feel confident in matches and tournaments.</p>
    <p>Every question comes from the ITTF <i>Laws of Table Tennis</i> or the <i>Handbook for Match Officials</i>, and every answer tells you <b>why</b> and cites its clause, so you learn the real rules, not club folklore.</p>
    <p class="small">${total} cards are switched on now, in three levels: <span class="tag b">Basic</span> <span class="tag i">Intermediate</span> <span class="tag a">Advanced</span>. Players get most of what they need from <b>Basic</b>.</p>
    <nav class="help-toc" aria-label="On this page">
      ${SECTIONS.map(([id, t]) => `<button class="chip-link" data-jump="${id}">${t}</button>`).join('')}
    </nav>
  </div>

  <section class="panel help" id="h-who">
    <h2 class="h">Who it’s for</h2>
    <div class="who-grid">
      ${whoCard('🏓', 'Club and league players', 'Learn what makes a serve legal, when a point is a let, how scoring and serve changes work, and who serves next in doubles. Stop giving away points you didn’t know you were losing.', '<button class="btn small" data-act="player-start">Start with the basics</button>')}
      ${whoCard('🌱', 'Beginners and returning players', 'Plain-English questions that start with the essentials: the score, the serve, the edge of the table. Five minutes a day is enough, and nothing assumes you already know the rulebook.', '<button class="btn small ghost" data-act="player-start">Try 10 Basic questions</button>')}
      ${whoCard('🧑‍⚖️', 'Umpires and officials', 'Structured study with spaced repetition, timed tests and real match decisions. Strongest for <b>umpire Levels 1 and 2</b> and a good base for the International Umpire exam.', '<a class="btn small ghost" href="#umpire">Become an umpire →</a>')}
      ${whoCard('📣', 'Coaches, captains and organisers', 'Settle a dispute in seconds: search the <a href="#library">Library</a> for “edge”, “let” or “time-out” and show the answer with its clause. Use the cards to teach juniors the rules as they learn to play.', '<a class="btn small ghost" href="#library">Open the Library</a>')}
    </div>
  </section>

  <section class="panel help" id="h-why">
    <h2 class="h">Why players use it</h2>
    <p class="small">You don’t need to want to be an umpire. Knowing the rules wins you points, saves arguments and makes every match calmer.</p>
    <ul class="why-list">
      ${whyItem('Stop losing points to faults', 'Throwing the ball up less than <b>16 cm</b>, serving from a closed hand, hiding the ball with your body, putting your free hand on the table, or touching the net during a rally: each one is a point to your opponent. Learn them once and they stop happening.')}
      ${whyItem('Settle club arguments for good', 'Edge or side? Is a serve that clips the net a let? What if the ball hits your finger? Who should have served? Every answer comes with the clause, so the discussion ends there.')}
      ${whyItem('Feel confident in matches', 'Games to 11 with a 2-point lead, serve changing every 2 points (every point from 10–10), changing ends, the doubles serving order, time-outs and the expedite system. No more pausing to argue about the score.')}
      ${whyItem('Learn by doing, not reading', 'Short questions on real match situations, with umpire signal pictures and table diagrams. You remember far more this way than by reading the rulebook, and the app brings back what you got wrong.')}
      ${whyItem('Free, private and offline', 'No account, no adverts, no sign-up. It works without a connection once opened, so you can check a rule at the venue. Install it on your phone in two taps.')}
    </ul>
    <div class="row">
      <button class="btn" data-act="player-start">Start with the basics</button>
      <a class="btn ghost" href="#home">Today’s practice</a>
    </div>
  </section>

  <section class="panel help" id="h-start">
    <h2 class="h">Quick start</h2>
    <ol class="help-steps">
      <li><b>Practise a little every day.</b> On <a href="#home">Today</a>, press <b>Start today's practice</b>. You get the cards due today plus up to 10 new ones. It usually takes 5–10 minutes. When you finish, choose <b>Keep going</b> for more cards or <b>Finish for today</b>. You can always start another round from Today.</li>
      <li><b>Answer, then read why.</b> After each answer you see whether you were right, the explanation, the umpire's signal and call where relevant, and the source clause.</li>
      <li><b>Come back tomorrow.</b> The app decides when you see each card again. Cards you know come back less often; cards you miss come back soon.</li>
      <li><b>Practise anything, any time.</b> On <a href="#study">Practice</a>, choose your mistakes, a level, a topic or everything. Switch on <b>Test mode</b> for a timed test with your score at the end.</li>
    </ol>
  </section>

  <section class="panel help install-guide" id="h-install">
    <h2 class="h">Install on your phone</h2>
    ${installCardHTML('help')}
  </section>

  <section class="panel help" id="h-learning">
    <h2 class="h">How learning works</h2>
    <dl class="help-dl">
      <dt>Spaced repetition</dt>
      <dd>Each card is scheduled on its own. A right answer pushes it further into the future (3 days, then a week, then weeks); a wrong answer brings it back in about 10 minutes and resets it. You remember far more this way than by rereading the rules.</dd>
      <dt>Levels</dt>
      <dd>New cards are introduced <b>Basic first</b>, then Intermediate, then Advanced. The level to focus on is marked <span class="tag rec">Recommended next</span> on Home. Nothing is locked, so you can practise any level whenever you like.</dd>
      <dt>Learned</dt>
      <dd>A card counts as <b>learned</b> once you still remember it a week or more after studying it. The level bars on Home show learned cards out of the total.</dd>
      <dt>“I guessed”</dt>
      <dd>If you got a card right by luck, tick <b>I guessed</b> before continuing. The card comes back sooner, as if you had found it hard.</dd>
      <dt>Mixed topics</dt>
      <dd>Reviews mix all topics on purpose. At the table you never know which rule comes next, so practising that way trains you to recall the right one.</dd>
      <dt>Auto-next</dt>
      <dd>Don't want to press Continue every time? On <a href="#study">Practice</a>, set <b>Next question</b> to “Automatically after…”, or while practising tap the <b>⏱ Auto-next</b> button at the top right (it then shows the seconds left) to go to the next question by itself after 3, 5, 8 or 12 seconds. Tap it again to change the time or switch it off. Wrong answers get twice as long so you can read why. Tap <b>Pause</b> (or tick “I guessed”) to stay on a question.</dd>
      <dt>Every answer counts</dt>
      <dd>Whether you answer in Today's practice, on the Practice page or in a test, the app uses that answer to decide when the card comes back. Cards you get wrong also collect under <b>My mistakes</b> until you get them right.</dd>
    </dl>
  </section>

  <section class="panel help" id="h-menu">
    <h2 class="h">The menu</h2>
    <p class="small">The menu sits at the top of every page. It hides while you are practising or taking a test, so you can concentrate. Press ✕ at the top left to stop. When you finish you get a results page with what to do next, including a button back to where you started.</p>
    <div class="menu-guide">
      ${menuItem('home', 'Today', 'Your daily practice in one button: the cards due today plus a few new ones. Also your streak, progress per level, shortcuts to a test and the doubles trainer, and your three weakest topics (tap one to practise it).')}
      ${menuItem('study', 'Practice', 'Practise whatever you want: <b>My mistakes</b>, <b>a level</b>, <b>a topic</b> or <b>everything</b>, and choose how many questions. Switch on <b>Test mode</b> for a timed test with no answers until the end, then your score by level and topic and every mistake explained. The <b>doubles serving-order trainer</b> is here too.')}
      ${menuItem('library', 'Library', 'Browse and search every card with its answer and explanation. Search by words (“time-out”), numbers (“16 cm”), clauses (“2.9.1”) or sample exam questions (“Q45”), and filter by level, topic, question type or status.')}
      ${menuItem('stats', 'Stats', 'Answers per day, reviews coming up, progress per level, accuracy by topic (tap a topic to practise it), test history and your trainer score.')}
      ${menuItem('more', 'More', 'Study options (new cards per day, the Para table tennis pack), backup and restore of your progress, offline use, reset, and the sources.')}
      ${menuItem('help', '☰', 'The menu button at the right opens the information pages: <b>How to use</b> (this page), <a href="#umpire">Become an umpire</a> (umpire levels, steps to qualify and official links), <b>Install on your phone</b> and <b>Support on Ko-fi</b>.')}
    </div>
  </section>

  <section class="panel help" id="h-types">
    <h2 class="h">Question types</h2>
    <div class="type-guide">
      ${typeItem('Multiple choice', 'Pick the one correct answer from four.', '<span class="mini-opt">A</span><span class="mini-opt on">B</span><span class="mini-opt">C</span><span class="mini-opt">D</span>')}
      ${typeItem('Select all', 'Tick <b>every</b> correct answer, then press <b>Check answer</b>. It only counts if you pick exactly the right ones. Afterwards, any correct answer you missed is outlined with a dashed line.', '<span class="mini-opt on">✓</span><span class="mini-opt">&nbsp;</span><span class="mini-opt on">✓</span>')}
      ${typeItem('Number', 'Type the number, or use <b>−</b> and <b>+</b> (press and hold to go faster), then <b>Check answer</b>. The unit is shown next to the box.', '<span class="mini-opt">−</span><span class="mini-num">15.25</span><span class="mini-opt">+</span>')}
      ${typeItem('Umpire’s Call', 'A match situation, sometimes with a diagram of the table. Choose the right decision. The feedback includes the umpire’s and assistant umpire’s signals and calls.', '<span class="mini-tag">Scenario</span>')}
      ${typeItem('True or false', 'Decide whether the statement is correct.', '<span class="mini-opt on">True</span><span class="mini-opt">False</span>')}
      ${typeItem('Your decision', 'Decide what the umpire does: a point to one side, a let, or no action (play on). Singles players are <b>A</b> and <b>X</b>; doubles pairs are <b>A/B</b> and <b>X/Y</b>.', '<span class="mini-opt">A</span><span class="mini-opt on">X</span><span class="mini-opt">Let</span><span class="mini-opt">No action</span>')}
    </div>
    <h3 class="h3">Doubles serving-order trainer</h3>
    <p>Open it from Practice or Today. Each situation tells you who served first in game 1, which game you are in and the score. Tap the <b>server</b>, then the <b>receiver</b>, and check. If you're wrong, the trainer shows the rotation and every change of service in that game. The three rules you need are summarised under the question.</p>
  </section>

  <section class="panel help" id="h-keys">
    <h2 class="h">Keyboard shortcuts</h2>
    <p class="small">On a computer you can study without the mouse.</p>
    <div class="tbl"><table>
      <thead><tr><th>Key</th><th>What it does</th></tr></thead>
      <tbody>
        <tr><td><kbd>1</kbd>–<kbd>6</kbd> or <kbd>A</kbd>–<kbd>F</kbd></td><td>Choose an option (in “Select all”, tick or untick it)</td></tr>
        <tr><td><kbd>Enter</kbd></td><td>Check your answer, then continue to the next card</td></tr>
        <tr><td><kbd>Space</kbd></td><td>Tick or untick the highlighted option</td></tr>
        <tr><td><kbd>↑</kbd> <kbd>↓</kbd></td><td>Change a number answer</td></tr>
        <tr><td><kbd>←</kbd> <kbd>→</kbd></td><td>Previous or next question in a test</td></tr>
      </tbody>
    </table></div>
  </section>

  <section class="panel help" id="h-data">
    <h2 class="h">Your progress and offline use</h2>
    <dl class="help-dl">
      <dt>Saved in this browser</dt>
      <dd>Your progress, test results and trainer score are kept in this browser on this device. There is no account. They are not shared with anyone and don't follow you to another device automatically.</dd>
      <dt>Back up or move</dt>
      <dd>In <a href="#more">More</a>, download a backup file (or copy it as text) and restore it on another device or browser. Do this now and then, so clearing your browser data doesn't wipe your progress.</dd>
      <dt>Offline and on your phone</dt>
      <dd>After the first visit, TT Umpire Study works without a connection, which helps at venues with poor signal. To open it like an app, install it on your home screen: see <a href="#help" data-jump="install">Install on your phone</a>.</dd>
      <dt>Para table tennis</dt>
      <dd>Rules for wheelchair and standing Para players are in an optional pack. Switch it on in <a href="#more">More</a>.</dd>
    </dl>
    <p class="feedback-line" data-feedback-line>Spotted a wrong answer, a typo or a rule that has changed? Have an idea? <a href="#feedback" data-feedback>Send feedback</a>. Your message, the page you were on and your browser type are sent; add your email only if you'd like a reply.</p>
    <p class="small">TT Umpire Study is a study aid. Before officiating, always check the current ITTF Handbook and follow your referee's briefing.</p>
  </section>

  <div class="row"><a class="btn" href="#home">Start studying</a><button class="btn ghost" data-act="player-start">I’m a player: start with the basics</button></div>
  ${supportHTML('help')}`;

  wireInstall(ctx.app);
  ctx.app.querySelectorAll('[data-act="player-start"]').forEach((b) => b.addEventListener('click', startBasics));
  if (ctx.helpJump) { const id = ctx.helpJump; ctx.helpJump = null; requestAnimationFrame(() => jumpTo(id)); }
  ctx.app.querySelectorAll('[data-jump]').forEach((b) => b.addEventListener('click', (e) => {
    e.preventDefault();
    const el = document.getElementById(`h-${b.dataset.jump}`);
    const navH = document.getElementById('nav')?.offsetHeight || 0;
    window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - navH - 8, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    el.setAttribute('tabindex', '-1'); el.focus({ preventScroll: true });
  }));
}

function jumpTo(id) {
  const el = document.getElementById(`h-${id}`);
  if (!el) return;
  const navH = document.getElementById('nav')?.offsetHeight || 0;
  window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - navH - 8 });
}

// For players: start 10 Basic questions straight away, answers shown as you go.
// The Practice page is left set to the same choice, so "Practise again" is one tap.
function startBasics() {
  const P = ctx.P;
  const filter = { what: 'level', level: 'basic', count: 10 };
  P.settings.practice = { ...(P.settings.practice || {}), ...filter, test: false };
  ctx.save();
  ctx.startSession('drill', filter, 'help');
}

function whoCard(icon, title, text, action) {
  return `<div class="who-card"><div class="who-icon" aria-hidden="true">${icon}</div><h3>${title}</h3><p>${text}</p><div class="who-act">${action}</div></div>`;
}

function whyItem(title, text) {
  return `<li><b>${title}</b><p>${text}</p></li>`;
}

function menuItem(route, label, text) {
  return `<div class="menu-item"><a class="menu-pill" href="#${route}">${label}</a><p>${text}</p></div>`;
}

function typeItem(name, text, sample) {
  return `<div class="type-item"><div class="type-sample" aria-hidden="true">${sample}</div><div><b>${name}</b><p>${text}</p></div></div>`;
}
