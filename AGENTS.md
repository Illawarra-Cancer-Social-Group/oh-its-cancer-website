# AGENTS.md: Oh It's Cancer website

Instructions for any AI coding tool working on this site (Claude Code, Copilot, Codex, Gemini, Cursor). Read this whole file before making changes. If a request conflicts with these rules, stop and explain the conflict instead of working around it.

`CLAUDE.md` contains one line, `@AGENTS.md`, so every tool follows the same rules.

---

## 1. What this site is

- **Name:** Oh It's Cancer (full title: "Oh Shit! It's Cancer. Now What?")
- **Owner:** Erin, Illawarra Cancer Social Group (not-for-profit, NSW). Erin runs it on her own. There's no wider team.
- **Built by:** Abby Schmidt, Clever Little Schmidt (pro bono), then handed to Erin to run
- **Purpose:** a directory of services, products, people and connection points for people living through and after cancer, with a lighthearted, personal tone. Long-term inspiration: wegotthis.org, adapted for Australia.
- **Style:** 1950s rockabilly / drive-in / theatre. Theatre metaphors run through the copy ("the troupe", "Chookas!").

### Who uses it

Many visitors are in treatment or recovering. Assume some have:
- trouble concentrating, poor short-term memory and fatigue ("chemo brain")
- numb fingers or tremor (peripheral neuropathy), making small targets hard to hit
- blurred or changed vision
- hearing loss
- nausea or sensitivity to motion and flashing light
- high emotional load

Every decision should make the site easier for these people. When in doubt, choose the simpler, calmer, clearer option.

### Who maintains it

Erin, who is not a developer. She edits content through a CMS and may use AI tools to make code changes. The code must stay simple, well commented in plain English, and hard to break.

Anything written for Erin (handover notes, CMS help text, pull request summaries) must be short and step by step: one task at a time, no walls of detail.

---

## 2. Non-negotiable rules

1. **WCAG 2.2 AA is the minimum.** No change ships if it fails. See section 5.
2. **Never weaken, skip or delete a test to make it pass.** Fix the code instead. If a test seems wrong, stop and explain why.
3. **No backend, database or user accounts.** The site is static. Anything dynamic uses an approved third-party embed or a small Cloudflare Worker, only with approval. The form handler in section 7 is the one approved Worker.
4. **No secrets in the code.** API keys and tokens go in Cloudflare secrets (the Worker's settings) only. The repo is public.
5. **No new dependencies without asking.** Explain what it does, why it's needed and its size. Prefer no dependency.
6. **No tracking, analytics or third-party scripts** without approval. No cookie banners needed means no cookies set.
7. **Never invent content.** No made-up organisations, listings, quotes, statistics, testimonials or medical information. Use clearly marked placeholders (`[PLACEHOLDER: ...]`) instead.
8. **No medical advice.** The site points to services. It does not tell people how to treat anything.
9. **Australian English** (Macquarie Dictionary) in all copy, comments and alt text.
10. **Don't push to `main`.** Work on a branch and open a pull request. Cloudflare builds a preview link for every pull request and posts it on the pull request.
11. **Never collect health information.** No form asks about diagnosis, treatment or health. See "Forms and privacy" in section 7.

---

## 3. Tech stack

| Part | Choice | Notes |
|---|---|---|
| Framework | Astro (current stable) | Static output only (`output: 'static'`) |
| Styling | Plain CSS with custom properties | No CSS framework. Tokens live in `src/styles/tokens.css` |
| Content | Astro content collections | Schemas in `src/content.config.ts`, validated with Zod |
| CMS | Pages CMS (git-based, hosted app at app.pagescms.org) | Config in `.pages.yml`. Content is stored as files in this repo, so nothing is lost if the CMS changes. Plan B if Pages CMS disappears: Sveltia CMS. Keep `.pages.yml` simple so switching stays easy. Email invites work (tested Nov 2026), so editors don't need a GitHub login |
| Directory search and filters | Vanilla JavaScript, no library | Progressive enhancement: the full list works with JavaScript off |
| Site-wide search (later) | Pagefind | Static, free, runs at build time |
| Hosting | Cloudflare Workers with static assets (free plan) | Cloudflare recommends this over Cloudflare Pages for new sites; same free terms. Static file requests are free and unlimited, so bot traffic costs nothing. Builds run through Workers Builds, connected to the GitHub organisation. Chosen over Netlify (Nov 2026) because Netlify's free plan caps publishes and pauses the site when credits run out |
| Domain and DNS | Domain registered at VentraIP (Erin owns it). DNS hosted on Cloudflare | Nameservers at VentraIP point to Cloudflare. Registration stays at VentraIP |
| Repo | GitHub organisation, public repo | Created and owned by Abby during the build. Erin joins as an owner at handover (see "Accounts and access" in section 11). Rulesets protect `main`; bypass list is the Pages CMS GitHub App only |
| Forms (stage 2) | Small Cloudflare Worker + Cloudflare Turnstile, emailing Erin | No form service, no database. See "Forms and privacy" in section 7 |
| Email | Cloudflare Email Routing (free) | A free address on Erin's domain (for example hello@) forwards to her existing Outlook inbox. No mailbox to pay for |
| Donations (later stage) | GiveNow first, Zeffy as backup | Linked or embedded, never built. See section 8 |
| Fonts | Self-hosted `.woff2` files in `public/fonts/` | Atkinson Hyperlegible Next, Lobster Two, Yellowtail. See "Typography" in section 6 |
| Tests | Playwright + `@axe-core/playwright` | Run on every page, every pull request |

Keep the dependency list short. Every package is something Erin may one day have to update.

---

## 4. Project structure

```
src/
  components/      Small reusable pieces (Button, ListingCard, SkipLink)
  sections/        Page sections Erin can stack in the CMS (Hero, CardGrid, TextBlock, CallToAction)
  layouts/         BaseLayout.astro: head, skip link, header, main, footer
  pages/           Routes
  content/
    listings/      One file per directory listing
    categories/    One file per category
    pages/         Page content built from sections
.pages.yml         Pages CMS configuration (fields Erin sees)
  styles/
    tokens.css     Colours, type, spacing. The only place colours and fonts are defined
    global.css     Base styles, focus styles, reduced motion
  assets/          Images processed by astro:assets
public/            Files served as-is (favicon, robots.txt)
  fonts/           Self-hosted .woff2 font files and their licence files
worker/            The form handler (Cloudflare Worker). Only runs for /api/ routes; every other request is a static file
wrangler.jsonc     Cloudflare settings: static assets folder, Worker entry, routes, compatibility date
tests/             Playwright accessibility and smoke tests
```

Rules:
- One component per file. Name files for what they are, not how they look.
- Comment the top of every component in plain English: what it's for and what props it takes.
- New page layouts are built from sections. If a new section is needed, add it to `src/sections/` and register it with the CMS so Erin can use it.

---

## 5. Accessibility rules

### Structure
- One `<h1>` per page. Headings in order, no skipped levels.
- Use landmarks: `<header>`, `<nav>`, `<main id="main">`, `<footer>`.
- A "Skip to content" link is the first focusable element on every page.
- `lang="en-AU"` on `<html>`.
- Every page has a unique, descriptive `<title>`.

### Text and logo
- The site title ("Oh Shit! It's Cancer. Now What?") must be real text, styled to match the marquee design. **One exception (V2, Dec 2026):** the home page hero uses the marquee sign artwork as the `<h1>`, as a logo image with the full title as its alt text (WCAG 1.4.5 allows logos). The header and footer use the "It's Cancer! Now what?" logo artwork (its-cancer-logo-sm.png) as an image with that text as its alt text (Dec 2026).
- Body text at least 18px (1.125rem), line height at least 1.5.
- Line length no more than about 70 characters (`max-width: 70ch`).
- Text must stay readable at 200% zoom and reflow at 320px wide with no sideways scrolling.
- Script and display fonts only for large headings and decorative words. Never for body text, links, buttons or form labels. **Exception (V2):** the header and footer menus use Lobster Two at 20px or larger, as in the mock-ups.
- Avoid long runs of all-caps text. Short labels are fine.

### Colour and contrast
- Normal text: 4.5:1 minimum. Large text (24px+, or 18.66px+ bold): 3:1.
- Buttons, inputs, focus outlines and meaningful icons: 3:1 against what's next to them.
- Only use the approved pairs in section 6. Any new pair must be checked and added there first.
- Never use colour alone to show meaning.
- No text over patterns (polka dots, gingham, starbursts) or busy illustrations. Put a solid panel behind it.

### Interaction
- Links go somewhere, buttons do something. Never use a clickable `<div>` or `<span>`.
- Tap targets at least 44 × 44px.
- A clear, high-contrast focus outline on everything focusable. Never remove outlines without a visible replacement.
- Everything works with a keyboard alone, in a logical order. No keyboard traps.
- Card links: the whole card is one link, with the card title as its accessible name. No nested links in cards.
- Link text makes sense out of context. No "click here" or "read more" on its own.
- External links open in the same tab. Mark them with an icon plus visually hidden text "(external site)".
- Phone numbers are `tel:` links. Emails are `mailto:` links.

### Motion and media
- Respect `prefers-reduced-motion: reduce`. With it on, all animation stops.
- Marquee bulb lights: still by default. If animated at all, slow and gentle, never more than 3 flashes per second, and off under reduced motion.
- No autoplaying video or audio. No carousels or sliders.
- Video has captions. Audio has a transcript.

### Images
- Every meaningful image has alt text describing what matters, in plain language.
- Decorative images (starbursts, cars, popcorn, icons next to a text label) use `alt=""`.
- Alt text is a required CMS field. The build warns when it's empty.

### Forms (stage 2)
- Every input has a visible `<label>`. Placeholders are not labels.
- Required fields marked in text, not just with an asterisk or colour.
- Errors explained in words next to the field and announced to screen readers.
- Don't ask for anything you don't need. Don't time out.

### Cognitive load
- Plain language. Short sentences and paragraphs.
- Navigation is the same on every page, with the same names.
- **Plain labels come first, theatre names second.** Example: "About us" large, "The Program" small. The menu and the cards must use the same plain labels.
- Explain jargon and slang the first time it appears (for example, "Chookas!" = theatre slang for "good luck").

---

## 6. Design tokens

All colours and fonts are defined once in `src/styles/tokens.css`. Do not hard-code hex values or font names anywhere else.

### Palette

| Token | Hex | Use |
|---|---|---|
| `--colour-red` | `#cc2d30` | Buttons, accents, large headings |
| `--colour-mint` | `#9bdbc1` | Card and banner backgrounds |
| `--colour-butter` | `#efe8ad` | Card backgrounds |
| `--colour-green` | `#aadd96` | Card backgrounds |
| `--colour-pink` | `#e8a5af` | Card backgrounds |
| `--colour-maroon` | `#4f0000` | Page background (sections) |
| `--colour-mustard` | `#ebb649` | Text on maroon |
| `--colour-warm-white` | `#f8f4ed` | Light neutral, default light background, text on dark |
| `--colour-black` | `#0a0505` | Dark neutral, default body text |
| `--colour-night` | `#0d1b4a` | Hero sky, header, dark sections |

Use warm white instead of pure white everywhere, including button text.

### Approved text and background pairs

| Text | Background | Ratio | OK for |
|---|---|---|---|
| Black | Warm white | 18.47:1 | All text (default) |
| Black | Butter | 16.22:1 | All text |
| Black | Green | 13.01:1 | All text |
| Black | Mint | 12.82:1 | All text |
| Black | Mustard | 10.92:1 | All text |
| Black | Pink | 10.06:1 | All text |
| Warm white | Night | 15.05:1 | All text |
| Warm white | Maroon | 14.38:1 | All text |
| Butter, green or mint | Night | 10.45–13.21:1 | All text |
| Butter, green or mint | Maroon | 9.98–12.62:1 | All text |
| Mustard | Night | 8.89:1 | All text |
| Mustard | Maroon | 8.50:1 | All text |
| Pink | Night | 8.20:1 | All text |
| Pink | Maroon | 7.83:1 | All text |
| Warm white | Red | 4.81:1 | All text and buttons. Only just passes: never lighten the red or darken the warm white |
| Black | Red | 3.84:1 | Large text and icons only |
| Red | Butter | 4.22:1 | Large text and icons only |
| Red | Night | 3.13:1 | Large text and icons only |

### Banned pairs (fail even for large text)
- Warm white on mint, butter, green, pink or mustard (1.14–1.84:1). This includes the current white "Chookas!" on mint banner, which must change.
- Any pastel on another pastel, or mustard on a pastel (1.01–1.61:1).
- Red on maroon (2.99:1), red on pink (2.62:1), red on mustard (2.84:1).
- Black on night (1.23:1), black on maroon (1.29:1), night on maroon (1.05:1).

### Focus outline
Must reach 3:1 against the background it sits on:
- Light backgrounds (warm white, pastels, mustard): black outline
- Night or maroon: warm white or mustard outline
- Red: warm white outline (mustard fails at 2.84:1)

### Typography

All three fonts are free for web use under the SIL Open Font License. Self-host them: put the `.woff2` files and each font's licence file in `public/fonts/`. No Google Fonts link, no external font calls and no font npm packages.

| Token | Font | Use |
|---|---|---|
| `--font-body` | Atkinson Hyperlegible Next | Body text, links, buttons, form labels, listing cards. Designed for low-vision readers |
| `--font-display` | Lobster Two | Big headings (page banners, section headings) and the menus (V2 mock-ups) |
| `--font-script` | Yellowtail | Short decorative words only: "Chookas!" and "Synopsis" |

Rules:
- **Lobster Two**: only the regular weight is loaded. Never set `font-weight: bold` on it (the browser fakes a smudgy bold). Headings smaller than 24px use Atkinson Hyperlegible Next bold instead.
- **Yellowtail** only for short phrases of a few words, at 32px or larger. If a Yellowtail word carries meaning, the same meaning must also appear in plain text nearby ("Chookas!" has "Theatre slang for 'good luck!'" right under it).
- Gold script on a pastel needs a thick black outline (`text-shadow`) so it has contrast against the outline, not the pastel.
- Fallback stacks: body falls back to `system-ui, sans-serif`; display and script fall back to `cursive`.
- Use `font-display: swap`. Preload only Atkinson regular and Lobster Two.
- Only use fonts under the SIL Open Font License. The repo is public, so any font file in it can be downloaded by anyone.
- Erin's original Canva fonts (Robolt Vintage, Vintage Rotter, Vintage Edge, Curve Retro, Harlow Solid, Bright) are not licensed for web use. Don't add them. Details in the project's `claude/fonts.md`.

### V2 building blocks (use these for new pages)
- `PageLayout` (src/layouts): banner + framed panel. Pick the banner colour, panel colour (`warm-white`, `butter`, `maroon`), `narrow`, `curtain`.
- `PageBanner` / `SlantedPanel` (src/components): the tilted pastel sign with a cream outline and black shadow.
- `TiltedPhoto`: a photo in a butter frame with a tilt. `ImagePlaceholder`: yellow box marking a missing image (never ship it).
- CSS classes in global.css: `.display-heading`, `.eyebrow`, `.caps-label`, `.box-card` (set `--card-colour`), `.pill-button`, `.text-input`.
- Shadows, tilts and frame colours are tokens in tokens.css (`--shadow-s`, `--shadow-m`, `--tilt-*`, `--banner-frame`, `--photo-frame`).

---

## 7. Content model

Edited by Erin in Pages CMS. Works like a WordPress custom post type with a custom taxonomy. The same rules are defined twice on purpose: in `.pages.yml` (so the CMS guides Erin) and in `src/content.config.ts` (so the build rejects anything that slips through). Keep the two in sync.

### Categories (`src/content/categories/`)

Erin can add, rename and reorder categories herself. Each category belongs to one site section, which decides where its listings appear.

| Field | Type | Required | Notes |
|---|---|---|---|
| `name` | text | yes | Shown as the filter label and group heading |
| `section` | select: products, people, connect | yes | Where this category's listings display |
| `description` | text, max 25 words | no | Shown under the group heading |
| `order` | number | yes | Sort order within the section |

### Listings (`src/content/listings/`)

| Field | Type | Required | Notes |
|---|---|---|---|
| `name` | text | yes | |
| `summary` | text, max 40 words | yes | The "info" field. Plain language |
| `url` | text, must start with `https://` | yes | External link |
| `category` | reference to a category | yes | Pages CMS reference field (dropdown with search) |
| `region` | select: Illawarra, NSW, national, online | yes | |
| `cost` | select: free, paid, varies | yes | |
| `phone` | text | no | Rendered as a `tel:` link |
| `email` | text | no | |
| `logo` | image | no | |
| `logoAlt` | text | yes if logo | Usually the organisation's name |
| `published` | true/false | yes | Unpublished listings never build |
| `lastChecked` | date | yes | When the link and details were last confirmed |

Region and cost options are fixed in code. Ask Abby before changing them.

The build must fail with a clear, plain-English message if a required field is missing, a URL is malformed or a listing points to a category that doesn't exist. Cloudflare then keeps the last working version live.

### Directory page behaviour

Each section page (Products, People, Connect) shows its listings grouped by category.

**Without JavaScript:** every published listing is in the HTML, grouped under category headings. Nothing is hidden. This is the baseline.

**With JavaScript, a filter bar above the list:**
- A search box (labelled "Search listings") matching name, summary and category as you type, with a short debounce.
- Category filter as a group of checkboxes inside a `<fieldset>` with a `<legend>`.
- Region and cost filters as labelled `<select>` elements.
- A results count in an `aria-live="polite"` region, for example "Showing 12 of 48 listings".
- A "Clear filters" button.
- A friendly no-results message that suggests clearing filters.
- Filter state is saved in the URL query string, so results can be shared and the back button works.
- Hiding listings uses the `hidden` attribute. Never move focus when filters change.
- Category headings with no visible listings are hidden too.
- Under about 500 listings per section, filter in the browser. Above that, revisit (pagination or Pagefind).

**Listing card:** name as the heading and link, then summary, category, region and cost as text (not colour alone), then phone and email if present. The external link follows the rules in section 5.

### Forms and privacy (stage 2)

Erin is likely exempt from the Privacy Act (small not-for-profit), but the site follows the Australian Privacy Principles anyway. Visitors are people living with cancer.

**How a form works**
- A plain HTML form posts to `/api/<form-name>`. It works with JavaScript off: the Worker redirects to a thank-you page.
- The Worker in `worker/` checks the Turnstile token and a hidden honeypot field, validates the fields, then emails the submission to Erin.
- **Delivery:** Cloudflare's email binding, sending to Erin's verified Outlook address. This is free on every plan. Set reply-to as the visitor's email so Erin can just hit reply.
- **Nothing is stored.** No database, no file, no logging of what people typed. Log only success or failure.
- Turnstile is the one approved third-party script, and only on pages with a form. Use invisible or managed mode with no puzzles. Check it with keyboard only and a screen reader.

**What forms may collect**
- Only what the form needs: usually name, email and message. The organisation registration form also collects organisation details.
- Never ask about diagnosis, treatment, medication or health.
- Every free-text box has a hint: "Please don't include medical or health details."
- A plain-English privacy page goes live with the first form. It covers what is collected, why, where it goes (Erin's inbox), and how to ask for it to be deleted.
- Erin deletes form emails once she has dealt with them.

**Upgrade path (only if a funder requires data stored in Australia):** send to an Australian-hosted mailbox instead of Outlook, over SMTP (for example Serversaurus, about A$24 a year). This adds a dependency (`worker-mailer`) and a paid service, so ask Abby first.

---

## 8. Site structure (stage 1)

| Plain label | Theatre name | Contents |
|---|---|---|
| Home | | Hero, section cards, Synopsis intro |
| About us | The Program | Who the group is, Erin's story |
| Products | Costuming | Directory listings |
| People | Props | Directory listings |
| Connect | Rehearsals | Contact: email and Instagram (V2) |
| Blog | | Posts (Markdown in src/content/blog/), with search |

Later stages (not now):
- **Stage 2:** contact form, "share your find" form (replacing the itscancer@outlook.com request in LINKS.odt), and the privacy page. Built as described in "Forms and privacy" (section 7).
- **After stage 2:** register your organisation form with listing fee, donations, map (with a text list alongside), events, registry.

### Donations (later stage)
- **First choice: GiveNow.** Australian, data stored in Australia, run by Our Community (the SmartyGrants group). Platform fee from 1.5% plus transaction fees, and donors can choose to cover the fee. Requires an incorporated not-for-profit.
- **Backup: Zeffy.** No fees (funded by optional donor tips), but Canadian-owned with data stored overseas. Only live in Australia since May 2026.
- Link to or embed the platform's donation page. Never build payment handling.
- **DGR status is unconfirmed.** Tax-deductible receipts need Deductible Gift Recipient status. A .org.au domain only proves not-for-profit status. Check the group's ABN on ABN Lookup before the site says donations are tax-deductible.

### Design source
- **Abby's V2 mock-ups (Dec 2026)** are the design: `_Cancer Website/V2` in Abby's Google Drive (Home, About, Listing, Connect, Blog archive, Blog post). The People page uses the Listing layout in pink with the masks.
- Agreed differences from the mock-ups, for accessibility: body text stays Atkinson Hyperlegible Next (not Barlow); home page cards show the plain label large and the theatre name small.

### Content sources
- **Copy:** DRAFT WORDING.odt (Home, About us, Connect intro). Note the Connect copy sits under a "PRODUCTS" heading in that file by mistake.
- **Listings:** LINKS.odt, already grouped into categories:
  - Products: Clothing and Accessories; Skincare and Beauty; Comforts, Aids and Accessories
  - People: Additional Support; Unique End of Life Planning; Australia Wide Support; Emotional and Grief Support Phone Numbers
  - Connect: state-by-state community groups (NSW, NT, QLD, TAS, VIC, WA headings only, no links yet). From DRAFT WORDING.odt
- Products and People pages each have intro copy at the top of LINKS.odt.
- **Gaps in LINKS.odt (open questions for Abby, don't fill them in):**
  - No region or cost for any listing, but the schema requires both.
  - Some listings have no website: the phone lines (Lifeline, Beyond Blue and others) and Instagram-only entries (Breasties, Suncecare, The Simple Gift of A Bag). The schema requires `url`.
  - Typos to confirm with Erin, not silently fix in names: "Widly Ready", "@hesimplegiftofabag", "Our Mob and Cancer (" (unclosed bracket).

### Content notes
- "REHERSALS" is misspelt in the old mock-up. Use "Rehearsals".
- **Synopsis quote:** Erin's text is a mash-up of Merriam-Webster definitions, not a direct quote. Don't put it in quotation marks. Credit it as "Adapted from Merriam-Webster" (not "Miriam Webster"). Because it isn't a direct quote, use Australian spelling inside it ("realises").
- **Chookas! footnote:** the asterisk after "Chookas!" needs a real footnote in the footer. No explanation exists in Erin's supplied files. Use `[PLACEHOLDER: Chookas footnote]` until Abby approves wording. Suggested: "Chookas! is Australian theatre slang for 'good luck', said to performers before a show."

---

## 9. Testing and checks

`npm run check` must pass before any pull request is opened. It runs:
1. `astro check`: types and content schemas
2. `astro build`: the site builds
3. Playwright + axe on every built page: no WCAG 2.2 AA violations
4. Smoke tests: every page loads, the skip link works, every internal link resolves

Rules:
- Add new pages to the test list automatically. Don't maintain the list by hand.
- Automated tools miss most issues. After any visual or interactive change, also check:
  - keyboard only: can you reach and use everything, and see where focus is?
  - 200% zoom and a 320px-wide window
  - reduced motion turned on
  - the Cloudflare preview link on a real phone
- A scheduled GitHub Action checks external listing links weekly and opens an issue listing broken ones.

---

## 10. Working rules for AI tools

- Before changing anything, say what you plan to change and which files are affected.
- Make the smallest change that does the job. Don't refactor unrelated code.
- Don't change design tokens, the content schema or this file unless asked.
- After changes, run `npm run check` and report the result honestly, including failures.
- Explain changes in plain English. Erin is not a developer.
- If you're unsure what Erin or Abby wants, ask. Don't guess.

---

## 11. Build safety

The live site rarely breaks. The risk is the build: over time, tools change and Erin's edits stop publishing. These rules keep the build working for as long as possible with no maintenance.

### Pin everything
- **Node version:** pinned to **26.13.1** (Active LTS "Lithium" at setup, November 2026). Set it in `.nvmrc` and `"engines"` in `package.json` so they match. During setup, confirm Workers Builds reads `.nvmrc`. If it doesn't, set the `NODE_VERSION` build variable to the same value and note it in the README.
- **Exact dependency versions:** add `save-exact=true` to `.npmrc`. No `^` or `~` ranges.
- **Lockfile:** `package-lock.json` is always committed. Workers Builds runs `npm ci && npm run build`, never `npm install`.
- **Cloudflare settings live in `wrangler.jsonc`** (assets folder, Worker entry, routes, compatibility date, headers). The build and deploy commands are set in the Workers Builds dashboard; record them in the README so the repo still explains everything.

### Updates: security only
- Turn on **Dependabot security updates** in the repo settings. Do **not** add version updates. Routine upgrades create pull requests Erin can't judge.
- A Dependabot pull request only gets merged if every check passes. If checks fail, leave it open and get help.
- Never upgrade Astro to a new major version just because one exists. Only upgrade when something stops working or a security fix needs it.

### Protect the `main` branch (GitHub ruleset)
- Require a pull request before merging.
- Require `npm run check` to pass.
- Block force pushes and branch deletion.
- **Bypass list: the Pages CMS GitHub App only.** This lets CMS content edits commit straight to `main`. Cloudflare still validates them at build, and a failed build never goes live. No people on the bypass list, including owners.
- If GitHub's rulesets can't add the Pages CMS app to the bypass list, stop and tell Abby. Don't loosen the rules to make it work.
- The repo is public so rulesets apply on GitHub's free plan.

### Red flags in a pull request
Stop and get help if a pull request:
- changes anything in `tests/`
- changes `AGENTS.md`, `CLAUDE.md`, `.pages.yml`, `wrangler.jsonc`, `package.json`, anything in `worker/`, or the ruleset
- changes colour tokens without updating the approved pairs table

### Accounts and access
- **GitHub organisation (build phase):** Abby created and owns the organisation. Erin is not added during the build, to keep setup detail off her plate.
- **At handover:** add Erin as an organisation owner, change the billing/contact email to Erin's, and confirm Erin can log in with 2FA. Abby stays on as the second owner (backup) until Erin chooses someone else.
- **Backup owner:** Abby, for now. The handover notes must show Erin, in a few short steps, how to add another person as an owner and how to remove Abby once they're set up.
- **Cloudflare account:** Abby sets it up during the build and adds the domain (nameservers changed at VentraIP). At handover, Abby invites Erin as a Super Administrator and stays on as the backup, the same pattern as GitHub. Cloudflare allows multiple members on the free plan.
- **Connect Cloudflare to GitHub through the organisation.** The Cloudflare GitHub App and Pages CMS GitHub App are installed on the organisation, so they survive any one person leaving.
- **Form email:** Erin verifies her Outlook address in Cloudflare Email Routing (one click in a verification email). That address receives form submissions and anything sent to the domain address.
- **2FA on** for GitHub, Cloudflare, VentraIP, Pages CMS (via GitHub) and Erin's Outlook.
- **Recovery codes** for every account saved in a password manager, with a printed copy kept somewhere safe.
- **Domain:** owned by Erin at VentraIP. Abby has access to the registrar and DNS records. Nameservers point to Cloudflare. Auto-renew on, with a card that won't expire soon.

### Yearly check-up (about an hour, with an AI tool or a developer)
1. Does the site still build? Run `npm ci && npm run check`.
2. Is the pinned Node version close to end of life? If so, move to the current LTS and re-test.
3. Run `npm audit` and fix anything high or critical.
4. Log in to Pages CMS and make a test edit.
5. Check the domain renewal date and the card on file.
6. Review the broken-link issues from the weekly checker.
7. Confirm 2FA, recovery codes and the backup owner are still current.
8. Send a test through every form and check it arrives.

---

## 12. Owner notes (for Erin)

- **Content changes** (listings, text, images): use the CMS. No AI tool needed.
- **Code changes** (new sections, features, design): use an AI tool on a branch, check the preview link on your phone, then merge.
- **Something broke?** In Cloudflare, open your site, go to Deployments, pick the last version that worked and choose "Rollback". The old version is back in seconds.
- **Form messages** arrive in your Outlook inbox. Reply straight from there. Delete them once you've dealt with them.
- **The domain must auto-renew.** If it lapses, the site disappears. Keep the card on file at VentraIP current.
- **Keep 2FA on** for GitHub and Cloudflare. These two logins control the site. Keep your recovery codes somewhere safe.
- **Have a backup person.** Abby is your backup owner for now. If you want someone else, add them as an owner in GitHub first, then remove Abby.
- **A pull request that changes tests or settings files is a red flag.** See "Red flags in a pull request" in section 11.
- **Once a year**, do the check-up in section 11, or ask someone to.
