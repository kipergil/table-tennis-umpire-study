# Search engines and outreach: owner's to-do list

Everything here needs your own accounts or your own voice, so I haven't done it.

## 1. Google Search Console (do first)

1. Go to https://search.google.com/search-console and **Add property → URL prefix**: `https://table-tennis-umpire-study.vercel.app/`. (A "Domain" property needs DNS access, which a `vercel.app` address doesn't give you.)
2. Verify with **HTML tag**. Send me the `content="…"` value and I'll add the meta tag to `index.html`. Verification tokens aren't secret, but the repo doesn't read them from environment variables, so the tag is the simplest route.
3. **Sitemaps → add** `sitemap.xml`.
4. **URL inspection → Request indexing** for these, one a day is plenty:
   - `/rules/`
   - `/rules/service/`
   - `/rules/let-net-and-edge/`
   - `/rules/doubles/`
   - `/rules/scoring/`
   - `/table-tennis-rules-quiz/`
   - `/rules/in-numbers/`
   - `/become-a-table-tennis-umpire/`
5. **After four weeks**, export the real baseline and add it to `docs/seo-audit.md`:
   - Performance → Search results → last 28 days → Queries and Pages (Export → CSV)
   - Indexing → Pages (how many are indexed, and why any aren't)

## 2. Bing Webmaster Tools

Bing also feeds ChatGPT search, Copilot and DuckDuckGo.

1. https://www.bing.com/webmasters → **Import from Google Search Console** once step 1 is verified. It copies the site and sitemap.
2. IndexNow is already set up. After a content change has deployed, run:
   ```
   node scripts/indexnow.mjs            # pages whose lastmod is in the last 7 days
   node scripts/indexnow.mjs --all      # everything (use once, after this first launch)
   ```

## 3. Checklist after changing cards

1. `node tools/validate-cards.mjs`
2. `node scripts/build-seo.mjs` (add `--images` if you add or rename a rules page)
3. `node --test tests/*.test.mjs`. The SEO tests fail if a page is out of date, too long, missing its H1 or not linked.
4. Merge, wait for the deploy, then `python3 scripts/seo_crawl.py https://table-tennis-umpire-study.vercel.app` (expect 0 problems) and `node scripts/indexnow.mjs`.
5. Never delete a rules page once it has been public. If a topic shrinks below 3 cards, the generator marks it `noindex` and drops it from the sitemap, but keeps it online.

## 4. Who might link to the site, and why

Links from relevant sites are the strongest signal left. Ask people, don't buy links. Check each site's current pages and contact route before writing. This list is a starting point, not verified contacts.

| Where | Why they might link | What to send |
|---|---|---|
| Your own sites: Table Tennis Tools hub, kipergil.github.io/tools, TT Scoreboard, Awesome Table Tennis, Masa Tenisi Türkiye | You control them; related audience | A link to `/rules/` and the app from each |
| Table Tennis England Technical Officials Academies, and county or regional umpire secretaries | New umpires need revision material for the Level 1 exam | `/become-a-table-tennis-umpire/` and `/table-tennis-rules-quiz/` |
| Local leagues and clubs (league handbooks, club websites, "rules" pages) | Settles disputes about serves, lets and doubles order | `/rules/in-numbers/` and the badge snippet below |
| School and university table tennis clubs | Beginners need a plain-English rules page | `/rules/` and the beginners guide (once published) |
| Other national associations' officials pages (USA Table Tennis, Table Tennis Ireland, Table Tennis Scotland, Table Tennis Wales, Table Tennis Australia, Table Tennis Canada) | English-speaking markets from the audit; their umpire candidates study the same ITTF Laws | `/become-a-table-tennis-umpire/` |
| Table tennis forums and communities (for example r/tabletennis, the OOAK Table Tennis forum, TableTennisDaily) | Rules questions come up constantly | Answer a real question and link the specific rules page only where it genuinely answers it |
| Coaching blogs and YouTube channels that explain rules | A source with clauses to cite | `/rules/in-numbers/` (linkable data with a CSV) |

## 5. The badge

For clubs and leagues. It's also shown on `/rules/in-numbers/`:

```html
<a href="https://table-tennis-umpire-study.vercel.app/rules/"><img src="https://table-tennis-umpire-study.vercel.app/img/badge.svg" width="220" height="44" alt="Table tennis rules explained: TT Umpire Study"></a>
```

## 6. Guides

The three guides are published under `/guides/`: `/guides/table-tennis-rules-for-beginners/`, `/guides/doubles-serving-order/` and `/guides/legal-serve-checklist/`. Their source is `content/guides/*.md`. To add a guide, copy one, set `status: published`, tie every claim to a card ID in [brackets], then run `node scripts/build-seo.mjs --images`. A guide with any other `status` isn't built.
