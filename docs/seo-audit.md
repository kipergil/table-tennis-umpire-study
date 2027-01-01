# SEO audit: TT Umpire Study

## Confirmed values

| Variable | Value |
|---|---|
| `LIVE_URL` | https://table-tennis-umpire-study.vercel.app (the only domain; no custom domain) |
| `WHAT_THE_SITE_IS` | A free study app for the table tennis rules: spaced-repetition flashcards, practice tests and a doubles serving-order trainer, based on the ITTF Laws of Table Tennis and the Handbook for Match Officials, for umpires and players. |
| `AUDIENCE_AND_MARKETS` | Umpires and club/league players. UK (England) first, then other English-speaking countries (US, Ireland, Australia, Canada, India). English only. |
| `CONTENT_SOURCE` | JSON files in the repo (`data/cards/*.json`) and page text in `js/*.js`. Editable through PRs. Draft guides go to `docs/drafts/` and are not published until the owner says so. |
| `OWNER_RULES` | Follow `CLAUDE.md`: push, open and merge PRs and deploy without asking. Never delete anything on Vercel or GitHub, never force-push, never delete a public page. |

## Phase 0 baseline (measured 1 January 2027)

### How the site is built

- Static HTML, CSS and ES modules, no build step, hosted on Vercel from `main`.
- One HTML document (`index.html`). Every screen (Today, Practice, Library, How to use, Become an umpire...) is a hash route (`#library`, `#help`) rendered by JavaScript. Search engines treat `/#anything` as the same URL as `/`, so **the site has exactly one indexable URL**.
- The 372 question cards, each with an answer, an explanation and a clause reference, are only fetched as JSON by the browser. None of that text is in server-side HTML.

### Crawl (`scripts/seo_crawl.py`, live site)

| Check | Result |
|---|---|
| Indexable URLs | 1 (`/`) |
| `sitemap.xml` | missing (404) |
| `robots.txt` | missing (404) |
| Title | "TT Umpire Study" (15 chars, no keyword) |
| Meta description | 209 chars (limit 155) |
| H1 in server HTML | 0 (the H1 is added by JavaScript) |
| Canonical | missing |
| Open Graph / Twitter tags | missing |
| JSON-LD | none |
| Words in server HTML | 103 |
| HTML size | 3.2 KB |
| Broken internal links | 0 |

### Speed (Moto G4 profile, 4× CPU slowdown, 1.6 Mbps, 150 ms latency, live site)

| Page | LCP | CLS | TBT | Transfer |
|---|---|---|---|---|
| `/` (Today) | 2.2 s | 0.243 | 17 ms | 143 KB |
| `/#library` (listing) | 2.2 s | 0.245 | 52 ms | 143 KB |
| `/#help` (detail) | 2.1 s | 0.245 | 0 ms | 143 KB |

LCP and TBT are good. **CLS is poor** (Google's "good" threshold is 0.1): the page paints an empty shell, then the web fonts swap and the JavaScript fills `<main>`. INP wasn't measured in the lab; TBT stands in for it.

### Structured data gaps

| Page type | Should have | Has |
|---|---|---|
| Home | `WebSite` (name, alternateName, url), `Organization` or `Person` publisher (name, url, logo, sameAs), `WebApplication` (name, applicationCategory, operatingSystem, offers price 0, isAccessibleForFree) | nothing |
| Topic pages (to build) | `CollectionPage` + `ItemList`, `BreadcrumbList`, `FAQPage` answered from the cards | don't exist |
| Quiz page (to build) | `Quiz` (educational), `BreadcrumbList` | doesn't exist |
| Become an umpire / How to use | `WebPage` + `BreadcrumbList` | hash routes, not indexable |

### Search Console and Bing: what the owner has to export

The site isn't verified in either tool yet (no verification file or meta tag in the repo). After Phase 1 is live:

1. Google Search Console: add a **URL-prefix property** for `https://table-tennis-umpire-study.vercel.app/` (a Domain property isn't possible on a `vercel.app` subdomain), verify with the HTML-tag method, then submit `sitemap.xml`.
2. After four weeks, export **Performance → Queries** and **Pages** (last 28 days) and **Indexing → Pages** (indexed count), and add them to this file as the real baseline.
3. Bing Webmaster Tools: **Import from Google Search Console**.

## Keyword research

Source: Google autocomplete (`suggestqueries.google.com`, English) for 36 seed queries in six markets: GB, US, IE, AU, CA, IN. 274 distinct suggestions came back; about 240 of them are about table tennis. Almost all were the same in all six markets, which supports one English site without country variants. `table tennis rules uk` and `table tennis rules australia` are the only country-specific suggestions.

**Autocomplete gives no search volumes.** The order of clusters below is a judgement from how many variations each seed produced, not data. Replace it with Search Console data after four weeks.

I couldn't check who ranks now: Bing and DuckDuckGo result pages didn't return usable results from this environment, so no competitor analysis is recorded rather than guessed.

### Clusters and the page that should answer each

| # | Cluster (example suggestions) | Intent | Cards that match | Page |
|---|---|---|---|---|
| 1 | table tennis rules, rules and regulations, basic rules, rules for beginners, 10 rules of table tennis, simple rules, ping pong rules | learn the rules | all 372; 86 Basic | `/rules/` hub; `/` home |
| 2 | serve rules, service rules, ittf service rules, serve rules 30 degrees / angle, toss height, throw height, illegal serve, serve rules doubles, let serve | service | 43 service | `/rules/service/` |
| 3 | table tennis let, let rules, net rules, hitting the net, ball touch net, edge ball, edge rules, double bounce, is it legal to volley / touch the table / switch hands | rally, let and point | 62 rally | `/rules/let-net-and-edge/` |
| 4 | doubles rules, doubles serving order, doubles serving rules, ping pong doubles serving order | doubles order | 41 mention doubles | `/rules/doubles/` + the serving-order trainer |
| 5 | scoring, scoring rules, scoring system, scoring to 21, rules and scoring | game and match | 34 game | `/rules/scoring/` |
| 6 | racket rules, bat rules, rubber rules, rubber colour rules, blade rules, racket size, is boosting legal, net regulation height | equipment | 41 equipment | `/rules/equipment/` |
| 7 | time out rules, time limit, expedite rule, expedite system | continuity and expedite | 30 + 16 | `/rules/time-outs/`, `/rules/expedite/` |
| 8 | yellow card, yellow and red card, yellow card rules, free hand | behaviour | 28 behaviour | `/rules/yellow-and-red-cards/` |
| 9 | umpire signals, umpire hand signals, officials hand signals, referee signals | calls and signals | 36 signals | `/rules/umpire-signals/` |
| 10 | para table tennis rules, paralympic table tennis rules, ittf para rules | para | 19 para | `/rules/para-table-tennis/` |
| 11 | how to become a table tennis umpire / referee, umpire course, umpire course online, umpire training, table tennis england umpire course, international umpire | become an official | — | `/become-a-table-tennis-umpire/` |
| 12 | umpire exam, umpire exam questions, international umpire test paper, rules quiz, quiz questions, quiz true or false, questions and answers | test yourself | 372 | `/table-tennis-rules-quiz/` |
| 13 | ittf handbook for match officials (pdf, 2025, 2026), ittf rules pdf, laws of table tennis | find the official document | — | not targeted as a page (users want the ITTF PDF). The hub links to the official ITTF source. |

Left out as off-topic: `table tennis scoring app / board / website` (the owner's TT Scoreboard app serves that, linked from the tools page), `umpire salary`, `umpire uniform / kit`, `referee chair`, place names (`letchworth`, `letterkenny`), `rules in hindi` (not an English-language market here).

## Plan

- **Phase 1**: title, description, canonical, Open Graph and Twitter tags, `WebSite`, `WebApplication` and publisher JSON-LD, a server-side H1 and intro text, `robots.txt`, `sitemap.xml`, and a CLS fix.
- **Phase 2**: static, crawlable pages generated from the card data for clusters 1–12 (topic pages with real questions, answers and clause references, an FAQ built from the cards, `ItemList`, `BreadcrumbList` and `FAQPage` markup, and links into the app). Thin pages get `noindex`.
- **Phase 3**: guide drafts in `docs/drafts/` and one linkable asset built from the data.
- **Phase 4**: `docs/seo-outreach.md`, a badge, IndexNow and `llms.txt`.

## Phase 1: technical and on-page fixes

What changed:

- **Title:** "Table Tennis Rules Quiz & Flashcards | TT Umpire Study" (54 chars, keyword first).
- **Description:** 154 chars (was 209).
- **Canonical**, Open Graph and Twitter card tags, and a 1200×630 share image (`img/og.png`, source in `scripts/og-image.html`).
- **JSON-LD:** `WebSite` (with `alternateName`), `Organization` (logo, `sameAs` GitHub and Ko-fi) and `WebApplication` (free, educational, audiences), so results show "TT Umpire Study" rather than "Vercel" as the site name.
- **Server-side H1 and intro text** in `index.html`, so crawlers that don't run JavaScript see what the page is about. The app replaces it when it starts, so there's still one H1.
- **`robots.txt`** and **`sitemap.xml`**. `scripts/build-seo.mjs` builds the sitemap, with `lastmod` from git history. `tests/seo.test.mjs` checks the metadata limits, JSON-LD and that the sitemap matches the pages.
- **CLS fix:** `<main>` reserves the screen height, so the footer no longer jumps, and the web fonts use `font-display: optional`, so headings don't change size after painting.
- **`.vercelignore`** keeps `docs/`, `scripts/`, `tests/` and `tools/` off the live site. `mockups/plan-and-mockups.html` stays online but is now `noindex`.
- **Primary domain:** `table-tennis-umpire-study.vercel.app` is the only production domain. Vercel already sends `X-Robots-Tag: noindex` on preview and branch deployment URLs.

| Check | Before | After (local build) |
|---|---|---|
| Crawl problems | 4 | 0 |
| Server-side H1 | 0 | 1 |
| Words in server HTML | 103 | 176 |
| JSON-LD types | none | WebSite, Organization, WebApplication |
| CLS (throttled phone) | 0.243 | 0 |

## Phase 2: pages generated from the card data

`scripts/build-seo.mjs` builds 16 static pages from `data/cards/*.json` and `js/umpire.js`. Every question, answer, explanation and clause reference on them comes from the cards; every count is computed. `tests/seo.test.mjs` fails if a page is out of date, over the title or description limit, has more or fewer than one H1, has invalid JSON-LD, or is linked from fewer than two other pages.

| Page | Cluster | Cards |
|---|---|---|
| `/rules/` | 1. table tennis rules (hub, links to every topic) | all topic cards |
| `/rules/service/` | 2. serve rules | service topic |
| `/rules/let-net-and-edge/` | 3. let, net, edge | rally topic |
| `/rules/doubles/` | 4. doubles and serving order | questions that mention doubles |
| `/rules/scoring/` | 5. scoring | game topic |
| `/rules/equipment/` | 6. racket, rubber | equipment topic |
| `/rules/time-outs-and-intervals/` | 7. time-outs | continuity topic |
| `/rules/expedite-system/` | 7. expedite | expedite topic |
| `/rules/yellow-and-red-cards/` | 8. cards and behaviour | behaviour topic |
| `/rules/umpire-signals/` | 9. signals | signals topic |
| `/rules/umpires-and-referees/` | officials | officials topic |
| `/rules/clothing-and-conditions/` | clothing | clothing topic |
| `/rules/definitions/` | definitions | definitions topic |
| `/rules/para-table-tennis/` | 10. para | para topic |
| `/become-a-table-tennis-umpire/` | 11. become an umpire | umpire levels, steps and links |
| `/table-tennis-rules-quiz/` | 12. quiz, exam questions | the exam-style deck |

- Exam-style cards appear only on the quiz page, so it doesn't repeat the topic pages. Doubles questions also appear on their own topic page; the doubles page answers a different search.
- Each page has a visible breadcrumb, `BreadcrumbList`, `WebPage`/`CollectionPage`, `FAQPage` (the first 10 questions, all visible on the page), its own share image in `img/og/`, and links to every other topic in the footer.
- A page with fewer than 3 cards (`MIN_CARDS`) would be published with `noindex` and left out of the sitemap. None is below it today.
- The app links to `/rules/` and the quiz from its footer, and to four topic pages from its server-side intro.
- No `hreflang` or other languages: the audience searches in English (see the confirmed values).

| Check | After Phase 1 | After Phase 2 (local build) |
|---|---|---|
| Indexable URLs | 1 | 17 |
| Words in server HTML (all pages) | 176 | about 42,500 |
| Crawl problems | 0 | 0 |
| Largest page | 7 KB | 56 KB (the quiz) |
| Accessibility (axe, 5 pages × phone/desktop × light/dark) | — | 0 violations |

## Phases 3 and 4: content, linkable asset and search engine setup

- **Linkable asset:** `/rules/in-numbers/` lists every card whose answer is a number: net height, ball size and weight, toss height, time limits, the expedite count and more. Each links to its clause and explanation. There's a CSV download and `Dataset` markup. The page explains how it's made and invites links, and it rebuilds itself from the cards.
- **Guides:** three drafts in `docs/drafts/` (rules for beginners, doubles serving order, a legal-serve checklist). Every statement is tied to a card ID and its ITTF clause; a script checked that each cited clause is in the cited card's references. Not published.
- **`docs/seo-outreach.md`:** Search Console and Bing steps, a checklist for after changing cards, who might link and why, and the badge snippet.
- **Badge:** `img/badge.svg` plus a copy-paste snippet, also shown on `/rules/in-numbers/`.
- **IndexNow:** a key file at the site root and `scripts/indexnow.mjs`, which submits sitemap URLs whose `lastmod` is in the last N days.
- **`llms.txt`:** built from the same data as the pages, so it stays current.
- **Trailing slashes:** `vercel.json` sets `trailingSlash: true`, so `/rules/service` redirects to the canonical `/rules/service/` and no longer serves a duplicate.
- **Keeping it running:** the site has no scheduled publishing routine. The checklist in `docs/seo-outreach.md` (validate → build → test → crawl → IndexNow) is the routine, and the tests enforce the build step.

| Check | Start | Now (local build) |
|---|---|---|
| Indexable URLs | 1 | 18 |
| Crawl problems | 4 | 0 |
| Words in server HTML (all pages) | 103 | 43,383 |
| Largest page | 3 KB | 55 KB |

## Live verification (1 January 2027, after all phases deployed)

| Check | Before (Phase 0) | After (live) |
|---|---|---|
| Indexable URLs in the sitemap | 0 (no sitemap; 1 URL) | 18 |
| Crawl problems (`scripts/seo_crawl.py`) | 4 | 0 |
| Title or description over the limit | 1 | 0 |
| Pages without exactly one H1 in server HTML | 1 | 0 |
| JSON-LD blocks that don't parse | — | 0 |
| LCP, home (throttled phone) | 2.2 s | 0.5 s |
| CLS, home | 0.243 | 0 |
| LCP / CLS, `/rules/` | — | 0.6 s / 0 |
| LCP / CLS / TBT, `/rules/service/` | — | 0.6 s / 0 / 145 ms |
| Transfer, home / topic page | 143 KB / — | 144 KB / 22 KB |
| IndexNow submission | — | 18 URLs accepted (HTTP 202) |

Also checked on the live site:
- `/rules/service` redirects with a 308 to `/rules/service/`.
- `llms.txt`, the IndexNow key, the CSV and the badge are served.
- `docs/`, `scripts/` and `tests/` return 404.
- The app still starts a session, and "Open app" on a rules page opens Practice.

Not verified here:
- **Google Rich Results Test and the Schema.org validator:** they need a browser session with Google. JSON-LD parses in the crawl and follows the documented types; test one topic page, the quiz, the numbers page and the home page there.
- **Who ranks now:** search result pages weren't readable from this environment.
- **Real search volumes:** use Search Console after four weeks.

## Guides published

The three drafts moved from `docs/drafts/` to `content/guides/` and are built as `/guides/…` pages plus a `/guides/` index. I reworded three sentences that made claims without data ("most lost points at club level…", "settle most arguments…", "catches almost everyone out").

Each guide page has:
- `Article` markup with `datePublished`, `dateModified` and `inLanguage`;
- a visible breadcrumb;
- the cited question cards listed underneath, so the guide updates when they change.

Topic pages link to their guides. Sitemap: 22 URLs. Crawl: 0 problems.
