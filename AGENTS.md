# AGENTS.md: Oh It's Cancer website

Instructions for any AI coding tool working on this site (Claude Code, Copilot, Codex, Gemini, Cursor). Read this whole file before making changes. If a request conflicts with these rules, stop and explain the conflict instead of working around it.

`CLAUDE.md` contains one line, `@AGENTS.md`, so every tool follows the same rules.

---

## 1. What this site is

- **Name:** Oh It's Cancer (full title: "Oh Shit! It's Cancer. Now What?")
- **Owner:** Erin, Illawarra Cancer Social Group (not-for-profit, NSW). Erin runs it on her own. There's no wider team.
- **Built by:** Abby Schmidt, Clever Little Schmidt (pro bono). **One final build, then handed to Erin to run.** There are no later stages from Abby (decided 1 Dec 2026). Anything added after handover is Erin's to add herself.
- **Purpose:** a directory of services, products, people and connection points for people living through and after cancer, with a lighthearted, personal tone. Long-term inspiration: wegotthis.org, adapted for Australia.
- **Style:** 1950s rockabilly / drive-in / theatre. Theatre metaphors run through the copy ("the troupe", "Chookas!").

### Who uses it

Many visitors are in treatment or recovering, and many are carers or family looking on someone's behalf. Assume some have:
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

### Scope is locked

The design and features are set by Erin. Don't suggest design, UX or feature improvements. Only raise:
- major accessibility failures (WCAG 2.2 AA)
- blatant errors (broken links, wrong content, build failures)
- legal issues (licensing, privacy, misleading claims)

---

## 2. Non-negotiable rules

1. **WCAG 2.2 AA is the minimum.** No change ships if it fails. See section 5.
2. **Never weaken, skip or delete a test to make it pass.** Fix the code instead. If a test seems wrong, stop and explain why.
3. **No backend, database, user accounts or Worker code.** The site is static files only: `wrangler.jsonc` has no `main` field. There are no forms. The only JavaScript is the directory search and the blog search (see section 7). Anything dynamic needs approval.
4. **No secrets in the code.** The repo is public.
5. **No new dependencies without asking.** Explain what it does, why it's needed and its size. Prefer no dependency.
6. **No tracking, analytics or third-party scripts** without approval. No cookie banners needed means no cookies set.
7. **Never invent content.** No made-up organisations, listings, quotes, statistics, testimonials or medical information. Use clearly marked placeholders (`[PLACEHOLDER: ...]`) instead.
8. **No medical advice.** The site points to services. It does not tell people how to treat anything.
9. **Australian English** (Macquarie Dictionary) in all copy, comments and alt text.
10. **Don't push to `main`.** Work on a branch and open a pull request. Cloudflare builds a preview link for every pull request and posts it on the pull request.
11. **Never collect health information.** If anyone later adds a form, it must not ask about diagnosis, treatment or health. Search terms count: they never leave the visitor's browser.

---

## 3. Tech stack

| Part | Choice | Notes |
|---|---|---|
| Framework | Astro (current stable) | Static output only (`output: 'static'`) |
| Styling | Plain CSS with custom properties | No CSS framework. Tokens live in `src/styles/tokens.css`. Shared classes in `src/styles/global.css` (see "V2 building blocks" in section 6) |
| Content | Astro content collections | Schemas in `src/content.config.ts`, validated with Zod |
| CMS | Pages CMS (git-based, hosted app at app.pagescms.org) | Config in `.pages.yml`. Content is stored as files in this repo, so nothing is lost if the CMS changes. Plan B if Pages CMS disappears: Sveltia CMS. Keep `.pages.yml` simple so switching stays easy. Email invites work (tested Nov 2026), so editors don't need a GitHub login. Media uploads save to `src/assets/` (see "Images" in section 5). Reviewed against CloudCannon and TinaCMS in Dec 2026 and kept: CloudCannon costs about US$49–55 a month, TinaCMS visual editing on Astro is experimental and adds React dependencies, and Erin's expected design changes (editing content, reordering sections, new pages from existing sections) are covered by Pages CMS |
| Images | Astro's built-in image handling (`astro:assets`, `<Image>` and `<Picture>`) | Turns one large master file into WebP/AVIF at several widths. See "Images" in section 5 |
| Directory | Grouped lists plus a simple search box in plain JavaScript | No filters (Erin's decision, Dec 2026). Listings sit under category headings. Search is written by hand, no search libraries. It runs in the browser and sends nothing anywhere. See "Directory search" in section 7 |
| Hosting | Cloudflare Workers with static assets (free plan) | Cloudflare recommends this over Cloudflare Pages for new sites; same free terms. Static file requests are free and unlimited, so bot traffic costs nothing. Builds run through Workers Builds, connected to the GitHub organisation. Chosen over Netlify (Nov 2026) because Netlify's free plan caps publishes and pauses the site when credits run out |
| Domain and DNS | Domain registered at VentraIP (Erin owns it). DNS hosted on Cloudflare | Nameservers at VentraIP point to Cloudflare. Registration stays at VentraIP |
| Repo | GitHub organisation, public repo | Created and owned by Abby during the build. Erin joins as an owner at handover (see "Accounts and access" in section 11). Rulesets protect `main`; bypass list is the Pages CMS GitHub App only |
| Contact | `mailto:` link ("Email us") and Facebook group link | No Instagram. No forms. Email: its_cancer@outlook.com |
| Fonts | Self-hosted `.woff2` files in `public/fonts/` | Atkinson Hyperlegible Next (body), Lobster Two (big headings and the menus), Yellowtail (short script words). See "Typography" in section 6 |
| Tests | Playwright + `@axe-core/playwright` | Run on every page, every pull request |

Keep the dependency list short. Every package is something Erin may one day have to update.

---

## 4. Project structure

```
src/
  components/      Small reusable pieces (SiteLogo, SiteNav, ListingCard, PageBanner, SlantedPanel, TiltedPhoto, Starburst, DirectorySearch).
                   PageSections shows the sections Erin stacked on a page
  sections/        Page sections Erin can stack in the CMS (see "Design system" in section 6)
  layouts/         BaseLayout.astro: head, skip link, header, main, footer. PageLayout: banner + framed panel
  pages/           Routes. [...slug].astro builds every page in content/pages. stories/[slug].astro builds each blog post
  site-pages.ts    Reads the pages and menu, and checks them against each other
  colours.ts       The colours Erin can pick, and which are dark or light
  scripts/
    directory-search.js   The directory search. With the blog search, the site's only JavaScript
  content/
    listings/      One file per directory listing
    categories/    One file per category
    pages/         One file per page, built from sections (see "Pages" in section 7)
    settings/
      navigation.yml   The nav links, edited in the CMS (see "Navigation" in section 7)
    blog/          One file per blog post
  data/site.json   Organisation name, edited in the CMS
.pages.yml         Pages CMS configuration (fields Erin sees)
  styles/
    tokens.css     Colours, type, spacing, layout widths, shadows, tilts. The only place colours and fonts are defined
    fonts.css      @font-face rules for the self-hosted fonts
    global.css     Base styles, focus styles, reduced motion, shared classes
  assets/          Master image files (PNG/JPEG) and SVGs. Processed by astro:assets. Pages CMS uploads land here too
public/            Files served as-is (favicon, robots.txt). No content images
  fonts/           Self-hosted .woff2 font files and their licence files
wrangler.jsonc     Cloudflare settings: static assets folder, 404 page handling, compatibility date
tests/             Playwright accessibility and smoke tests
```

Rules:
- One component per file. Name files for what they are, not how they look.
- Comment the top of every component in plain English: what it's for and what props it takes.
- Erin builds new pages herself in the CMS from the existing sections. No code change needed.
- If a new section type is needed, follow the steps in `src/sections/README.md`.

---

## 5. Accessibility rules

### Structure
- One `<h1>` per page. Headings in order, no skipped levels.
- Use landmarks: `<header>`, `<nav>`, `<main id="main">`, `<footer>`.
- A "Skip to content" link is the first focusable element on every page.
- `lang="en-AU"` on `<html>`.
- Every page has a unique, descriptive `<title>`.

### Text and logo
- **Home page:** the marquee sign artwork (`src/assets/home/marquee-sign.png`) is the site logo, used as an image inside the `<h1>` with alt text "Oh Shit! It's Cancer! Now what?" (matches the words on the sign). Logos are exempt from WCAG's images-of-text rule. Always spell the alt text out in full, never "Sh!t".
- **All other pages:** the "It's Cancer! Now what?" logo artwork (`src/assets/site/its-cancer-logo-sm.png`, rendered by `SiteLogo`) is the site title, in the header and footer, inside a link to Home. The link's accessible name is "It's Cancer! Now what? Home".
- **"Chookas!"** in the Home intro banner is real text in Yellowtail, gold with a thick black outline. Its explanation sits right under it as real text (see section 8).
- Body text at least 18px (1.125rem), line height at least 1.5.
- Line length no more than about 70 characters (`max-width: 70ch`).
- Text must stay readable at 200% zoom and reflow at 320px wide with no sideways scrolling.
- Script and display fonts only for headings, decorative words and the menus. Never for body text, buttons, form labels or small labels such as category tags. Headings in a display font are 24px or larger. **The header and footer menus use Lobster Two at 20px or larger** (V2 mock-ups, Dec 2026).
- Avoid long runs of all-caps text. Short labels are fine.

### Colour and contrast
- Normal text: 4.5:1 minimum. Large text (24px+, or 18.66px+ bold): 3:1.
- Buttons, inputs, focus outlines and meaningful icons: 3:1 against what's next to them.
- Only use the approved pairs in section 6. Any new pair must be checked and added there first.
- Never use colour alone to show meaning.
- No text over patterns (polka dots, gingham, starbursts) or busy illustrations. Put a solid panel behind it. Text over the black curtain texture needs a dark overlay (55% black) so it passes contrast everywhere on the texture.

### Interaction
- Links go somewhere, buttons do something. Never use a clickable `<div>` or `<span>`.
- Tap targets at least 44 × 44px.
- A clear, high-contrast focus outline on everything focusable. Never remove outlines without a visible replacement.
- Everything works with a keyboard alone, in a logical order. No keyboard traps.
- **Section cards (Home):** the whole card is one link. Its accessible name includes both labels, for example "Products Costuming". No "Explore" text (Erin's decision, Dec 2026).
- **Listing cards (directory pages):** the card is not a link. The listing name is the link. Phone and email, if present, are separate normal links. A listing with no web address (phone only) shows its name as a plain heading, with no link and no external-site icon, and its phone number as a clear `tel:` link.
- **Directory search:** follows the accessibility rules in "Directory search" in section 7 (visible label, results announced, works without JavaScript).
- Link text makes sense out of context. No "click here" or "read more" on its own.
- External links open in the same tab. Mark them with an icon plus visually hidden text "(external site)".
- Phone numbers are `tel:` links. Emails are `mailto:` links.

### Motion and media
- Respect `prefers-reduced-motion: reduce`. With it on, all animation stops.
- Marquee bulb lights: still by default. If animated at all, slow and gentle, never more than 3 flashes per second, and off under reduced motion.
- No autoplaying video or audio. No carousels or sliders.
- Video has captions. Audio has a transcript.

### Images

**Alt text**
- Every meaningful image has alt text describing what matters, in plain language.
- Decorative images (starbursts, cars, popcorn, icons next to a text label, section illustrations next to their label) use `alt=""`.
- Alt text is a required CMS field. The build warns when it's empty.
- No meaningful words baked into artwork (apart from the two logos above). Lettering inside an illustration (signs, posters) is decorative only. If it carries meaning, put the same words in real text nearby.

**Format: images do NOT need to be SVG**
- **Raster (PNG or JPEG master files)** for photos, illustrations, logo artwork and all generative/AI artwork, including the hero scene and section illustrations. Never trace or vectorise these: it destroys detail and often makes the file bigger.
- **SVG only** for icons (external link, chevron) and simple flat shapes (starbursts, bulbs).
- **CSS, not images,** for repeating patterns like polka dots and gingham where possible.
- Use PNG when an image needs a transparent background (for example an illustration breaking out of a frame). WebP and AVIF keep the transparency.

**How images are processed**
- Master files go in `src/assets/` and are rendered with Astro's `<Image>` or `<Picture>` component, which outputs WebP/AVIF at several widths with `srcset` and `sizes`. Don't hand-export WebP.
- Never put content images in `public/`. Files there are served untouched, at full size.
- Pages CMS media uploads must save to `src/assets/` (set in `.pages.yml`) so Erin's uploads are processed the same way.
- Always set `width` and `height` (or let Astro read them) so the page doesn't jump while images load. Lazy-load everything except the hero.
- Largest generated width: 2560px. Don't generate bigger sizes.

**Master file sizes (about 2× the largest width it's shown at)**

| Use | Master width | Served weight target (after processing) |
|---|---|---|
| Full-width hero or full-bleed background | 2560px | under about 250KB |
| Images inside the 75rem container | 2× their largest displayed width, up to 2560px | under about 200KB |
| Section and banner illustrations | 2× their largest displayed width (usually 1000–1600px) | under about 150KB |
| Card images | 800–1000px | under about 100KB |

Master files can be any file size. Visitors only download the processed versions.

To find a display width from the mock-ups: artboards are 1336px wide, so an image's width on the artboard is close to its real display width. Double it for the master.

**Replacing the hero and stage art**

These pictures stay in the code, not in CMS fields. Put the new file in the same place with the same name, at the same size and shape:

| Picture | Size | What the new art must do |
|---|---|---|
| Sign: `src/assets/home/marquee-sign.png` | 2626 × 2396, transparent PNG | Stand on the bottom edge of the picture. Leave the same empty edges (5% on the left, 6% on the right): on phones this puts the sign about 8% in from the left of the screen. Stay inside the current outline, so it never covers the explosion screen. The lettering is the page's `<h1>`, so new words also need new alt text in `src/sections/Hero.astro` |
| Woman: `src/assets/home/hero-woman.webp` | 2450 × 2568, transparent | Both shoulders in the picture, cut off at the bottom edge. Clear of the sign's lettering once it's on the page |
| Rigging: `src/assets/stage/stage-ceiling.webp` | 1881 × 729, transparent | Nothing below 59% of the height between 15.5% and 88% across. The search box sits there |

The hero backgrounds (`hero-bg-desktop.jpg` and `hero-bg-mobile.jpg`) are finished pictures with the explosion screen in a fixed spot. Changing them means measuring the screen again and updating the numbers in `src/sections/Hero.astro`, so that's a code change.

### Cognitive load
- Plain language. Short sentences and paragraphs.
- Navigation is the same on every page, with the same names. Erin edits it in the CMS (see "Navigation" in section 7). Labels are plain words only, never theatre names. At launch: About us, Products, People, Connect, and Stories (the blog) once there's a published post. The blog's menu label is "Stories" and its theatre name is "The Green Room" (confirmed by Erin, Dec 2026; she can rename it in the CMS). "The Green Room" is a theatre name, so it never goes in the menu. On small screens the links are centred and wrap onto more rows, never hidden behind a menu button.
- **Theatre names and plain labels:** on the Home section cards the plain label is large and the theatre name small (for example "Products" large, "Costuming" small), so the card names match the menu (V2, Dec 2026). Both are always visible, and both are in the card's link name ("Products Costuming"). On the pages themselves, the theatre name is a small line above the `<h1>`, not part of it.
- Explain jargon and slang the first time it appears (for example, "Chookas!" = theatre slang for "good luck").

---

## 6. Design tokens

All colours, fonts and layout widths are defined once in `src/styles/tokens.css`. Do not hard-code hex values, font names or max widths anywhere else.

### Layout widths

| Token | Value | Use |
|---|---|---|
| `--page-max-width` | `75rem` (1200px) | Max width of the content container: card grids, directory panel, banners, split text/image sections, header and footer content |
| `--measure` | `70ch` | Max width of running text inside the container |
| `--page-gutter` | `clamp(1rem, 4vw, 2rem)` (16px on phones, up to 32px) | Space between the container and the screen edge |

- Abby's mock-up artboards are **1336px** wide. The built layout is a little narrower.
- **Full-bleed backgrounds** (the hero picture, the black curtain texture behind every page, maroon and black sections, footer texture) run edge to edge at any screen width. Only their content sits inside `--page-max-width`.
- Don't widen the container past 75rem. Wider directory cards are harder to scan.
- Breakpoints: 640px (one column, flat tilts) and 960px (two columns, stacked split sections).

### Palette

Abby's mock-ups use exactly this palette (confirmed 29 Nov 2026).

| Token | Hex | Use |
|---|---|---|
| `--colour-red` | `#cc2d30` | Solid buttons, accents, large headings |
| `--colour-mint` | `#9bdbc1` | Intro banner, section card frames, About page colour, active nav |
| `--colour-butter` | `#efe8ad` | Products page colour: banner, listing cards, card art |
| `--colour-pink` | `#e8a5af` | People page colour: banner, listing cards, card art |
| `--colour-green` | `#aadd96` | Connect page colour: banner, card art |
| `--colour-maroon` | `#4f0000` | "Who's behind the curtain" section background |
| `--colour-mustard` | `#ebb649` | Headings on black, maroon and night |
| `--colour-warm-white` | `#f8f4ed` | Light neutral, default light background, text on dark |
| `--colour-black` | `#0a0505` | Default body text. Also dark section backgrounds, card borders and hard shadows |
| `--colour-night` | `#0d1b4a` | Hero sky, dark sections |
| `--colour-ink-muted` | `#4a4040` | Secondary text on warm white or butter only (dates, footnotes) |

Use warm white instead of pure white everywhere, including button text.

### Approved text and background pairs

| Text | Background | Ratio | OK for |
|---|---|---|---|
| Black | Warm white | 18.47:1 | All text (default) |
| Warm white | Black | 18.47:1 | All text |
| Black | Butter | 16.22:1 | All text |
| Black | Green | 13.01:1 | All text |
| Black | Mint | 12.82:1 | All text |
| Mint | Black | 12.82:1 | All text (active nav) |
| Black | Mustard | 10.92:1 | All text |
| Mustard | Black | 10.92:1 | All text |
| Black | Pink | 10.06:1 | All text |
| Ink muted | Warm white | 9.13:1 | All text |
| Ink muted | Butter | 8.01:1 | All text |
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
- Warm white on mint, butter, green, pink or mustard (1.14–1.84:1).
- Any pastel on another pastel, or mustard on a pastel (1.01–1.61:1). The mustard "Chookas!" on the mint banner only works because of its thick black outline: never remove the outline.
- Red on maroon (2.99:1), red on pink (2.62:1), red on mustard (2.84:1).
- Black on night (1.23:1), black on maroon (1.29:1), night on maroon (1.05:1).

### Focus outline
3px, offset 3px. Must reach 3:1 against the background it sits on:
- Light backgrounds (warm white, pastels, mustard): black outline
- Night, maroon or black: warm white or mustard outline
- Red: warm white outline (mustard fails at 2.84:1)

The surface classes (`.surface-dark` and `.surface-light` in `global.css`) set text, heading, link and focus colours together.

### Typography

All three fonts are free for web use under the SIL Open Font License. Self-host them: put the `.woff2` files and each font's licence file in `public/fonts/`, with `@font-face` rules in `src/styles/fonts.css`. No Google Fonts link, no external font calls and no font npm packages.

| Token | Font | Use |
|---|---|---|
| `--font-body` | Atkinson Hyperlegible Next | Body text, links, buttons, form labels, listing card text, category tags (small caps). Designed for low-vision readers |
| `--font-display` | Lobster Two | Big headings (page banners, section headings), theatre names, listing names and the menus (V2 mock-ups) |
| `--font-script` | Yellowtail | Short decorative words only, for example "Chookas!" and "Synopsis" |

Confirmed by Abby, Dec 2026. Maximum three font families on the site.

Rules:
- **Lobster Two:** only the regular weight is loaded. Never set `font-weight: bold` on it (the browser fakes a smudgy bold). Headings smaller than 24px use Atkinson Hyperlegible Next bold instead. The menus are the one place it's used below 24px (20px minimum, see section 5).
- **Yellowtail:** only for short phrases of a few words, at 32px or larger. Never for body text, links, buttons, form labels or anything someone must read to use the site. If a Yellowtail word carries meaning, the same meaning must also appear in plain text nearby ("Chookas!" has "Theatre slang for 'good luck!'" right under it).
- Gold script on a pastel needs a thick black outline (`text-shadow`) so its contrast is against the outline, not the pastel.
- Fallback stacks: body falls back to `system-ui, sans-serif`; display and script fall back to `cursive`.
- Use `font-display: swap`. Preload only Atkinson Hyperlegible Next regular and Lobster Two.
- Only use fonts under the SIL Open Font License. The repo is public, so any font file in it can be downloaded by anyone.
- Erin's Canva fonts (Robolt Vintage, Vintage Rotter, Vintage Edge, Curve Retro, Harlow Solid, Bright) are not licensed for web use. Don't add them.

### Design system

**Design source: Abby's V2 mock-ups (Dec 2026)** in Abby's Google Drive at `_Cancer Website/V2`: Home, About, Listing, Connect, Blog archive, Blog post. The People page uses the Listing layout in pink with the masks. **The V3 mock-up (Dec 2026, `_Cancer Website/V3`) is the source for the stage background and the directory panel; V2 is the source for everything else.** They replace Erin's "Now Showing Mock Up 08.11" and Abby's earlier Illustrator mock-ups. There are no mobile mock-ups: responsive layouts are extrapolated from the desktop designs.

Agreed differences from the V2 mock-ups, for accessibility:
- Body text stays Atkinson Hyperlegible Next (not Barlow).
- Home section cards show the plain label large and the theatre name small.

Older reference: the "Oh It's Cancer design system" artifact (https://claude.ai/artifact/59d8STccwFY1PB82cpxRU1), built from the 29 Nov mock-ups. Use it only where the V2 mock-ups and this file are silent. If they disagree, this file wins, then the V2 mock-ups. Tell Abby about any disagreement so it gets fixed.

**V2 building blocks** (use these for new sections and pages):
- `PageLayout` (`src/layouts`): banner + framed panel. Pick the banner colour, panel colour (`warm-white`, `butter`, `maroon`), `narrow`, `stage` (the stage rigging, see below).
- `PageBanner` / `SlantedPanel` (`src/components`): the tilted pastel sign with a cream outline and black shadow.
- `TiltedPhoto`: a photo in a butter frame with a tilt. `ImagePlaceholder`: yellow box marking a missing image (never ship it).
- CSS classes in `global.css`: `.display-heading`, `.eyebrow`, `.caps-label`, `.box-card` (set `--card-colour`), `.pill-button`, `.text-input`.
- Shadows, tilts and frame colours are tokens in `tokens.css` (`--shadow-s`, `--shadow-m`, `--tilt-*`, `--banner-frame`, `--photo-frame`).

**Reusable sections** (`src/sections/`, all available to Erin in the CMS unless marked). Build them from the V2 building blocks. If a section's file name differs from the name below, update this list to match the code.
- `Hero`: drive-in scene, marquee sign, shocked woman. Home only, not in the CMS. The background is two finished composite pictures (stars, trees, cars and the movie screen with the explosion): a wide one for tablets and computers and one for phones, where the screen sits further left. The browser picks one at the same width where the hero switches to its phone layout (48rem). The pictures run edge to edge and up behind the menu, so the sign sits right under the menu with no blank space. **Tablets and computers:** sign on the left, woman on the right. Both sit inside `--page-max-width` and never cover the explosion screen. **Phones (Abby's mock-up, 10 Dec 2026):** the sign fills most of the hero, the woman stands in front of its bottom right corner without covering its words, three stars sit beside the top of the sign, and the explosion screen peeks out from behind the sign on the left. The pictures are decoration (`alt=""`), not lazy-loaded.
- `IntroBanner`: tilted panel (mint unless Erin picks another colour) with a big script word such as "Chookas!" and its explanation, heading, short intro and optional illustration.
- `SectionCards`: tilted section cards (illustration panel, plain label, theatre name). Home shows four: About, Products, People, Connect. In the CMS each card is a page picked from a dropdown. The card's menu name, theatre name, colour and illustration come from that page.
- `SplitTextImage`: heading and text beside a tilted framed image, on maroon unless Erin picks another colour.
- `PageBanner`: tilted panel in the page's colour, `<h1>`, intro text and the page illustration breaking out of the frame. **Not a stackable block.** Every page except Home renders it first, from the page's own fields, so every page has exactly one `<h1>`.
- `Directory` (`src/components/DirectoryList.astro`): choose which directory to show (Products or People), then a search box inside the stage rigging at the top, then listings grouped by category, inside a warm white panel (see "Stage rigging" below). No filter bar.
- `TextBlock`: text on any surface. Two looks: `plain` (a small heading and text) and `theatre` (a big script heading with popcorn, like the Synopsis).
- `LinkCards`: cards with a heading and a button to a website or an email address. Connect uses it.
- Footer: black curtain texture (the same texture sits behind every page), site logo, footer nav, copyright bar.

**Stage rigging (V3, changed in V4 after Erin's feedback, Dec 2026):** the Products and People panels have theatre lights and rigging across the top. There is nothing at the bottom, and nothing stays still or sticks while the page scrolls. It's one reusable component (`StageBackdrop`), switched on with the `stage` option on `PageLayout`. It has an optional `base` picture for the bottom of the panel, which isn't used. Erin supplies all images. The black curtain texture is the full-bleed page background behind the panel.
- The rigging picture is at the top of the panel, at full panel width, and scrolls with the page at every size.
- **The search box sits in the empty space inside the rigging picture**, between the sandbags and the pulley, with no background of its own. It never touches the artwork. The measurements are in `PageLayout.astro`. If the picture changes, measure it again.
- Phones: the picture is shown larger and centred, which crops off the sandbags and the pulley, so the empty space is at least 7rem tall and as wide as the content.
- The picture is decoration: `alt=""`, inside an `aria-hidden` wrapper, lazy-loaded.
- The panel is always at least one screen tall, so it doesn't collapse when a search hides most listings.
- **No sticky search band** (directory pages and the blog index): the search scrolls away with the page. Without JavaScript the search box stays hidden, as before.

Only the panel frames tilt. Text inside them sits level. Tilts flatten under 640px.

**Section colours (CMS option, decided Dec 2026):** Erin can choose the background colour of some sections in the CMS, from a dropdown of colours already used on the site. Each choice sets the background, text, heading and focus colours together, so every option passes contrast. There's no free colour picker and no hex field.

| CMS label | Background | Body text | Headings | Focus outline |
|---|---|---|---|---|
| Warm white | Warm white | Black | Black | Black |
| Mint | Mint | Black | Black | Black |
| Butter | Butter | Black | Black | Black |
| Pink | Pink | Black | Black | Black |
| Green | Green | Black | Black | Black |
| Black | Black | Warm white | Mustard | Warm white |
| Maroon | Maroon | Warm white | Mustard | Warm white |
| Night | Night | Warm white | Mustard | Warm white |

- Field name `surface`, a select in `.pages.yml` and an enum in `src/content.config.ts`. Black, maroon and night use the `.surface-dark` class. The others use `.surface-light`. The list is in `src/colours.ts`.
- Sections with the option: `IntroBanner`, `TextBlock`, `SplitTextImage`. Each defaults to its designed colour (`IntroBanner` mint, `TextBlock` warm white, `SplitTextImage` maroon).
- `PageBanner` takes its colour from the page's `colour` field, using the same list.
- Sections without it: `Hero`, `SectionCards` (always on black), `Directory` and `LinkCards` (always on warm white) and the footer.
- Red is not an option: mustard headings fail on it.
- Anything inside a section that sets its own colours (buttons, cards, framed images) must still pass on every surface it can sit on. Tests render each section on each allowed surface.
- Adding a colour to the list means checking it against the approved pairs first and adding it to this table.

**Pages and their colours:**

| Plain label | Theatre name | Page type | Illustration | Colour |
|---|---|---|---|---|
| About us | The Program | Content | Speaker box | Mint |
| Products | Costuming | Directory | Monster hand | Butter |
| People | Props | Directory | Masks | Pink |
| Connect | Rehearsals | Contact | Notepad | Green |
| Stories (the blog) | The Green Room | Blog index and posts | Red Cadillac | Pink |

---

## 7. Content model

Edited by Erin in Pages CMS. Works like a WordPress custom post type with a custom taxonomy. The same rules are defined twice on purpose: in `.pages.yml` (so the CMS guides Erin) and in `src/content.config.ts` (so the build rejects anything that slips through). Keep the two in sync.

### Categories (`src/content/categories/`)

Erin can add, rename and reorder categories herself. Each category belongs to one directory page, which decides where its listings appear.

| Field | Type | Required | Notes |
|---|---|---|---|
| `name` | text | yes | Shown as the group heading and card tag |
| `section` | select: products, people | yes | Where this category's listings display |
| `description` | text, max 25 words | no | Shown under the group heading |
| `order` | number | yes | Sort order within the section |

### Listings (`src/content/listings/`)

| Field | Type | Required | Notes |
|---|---|---|---|
| `name` | text | yes | |
| `summary` | text, max 40 words | no | The "info" field. Plain language. A listing without one shows no summary line and no gap |
| `url` | text, must start with `https://` | no | Website, or social page if there's no website. Leave blank only if the service has no website. Every listing must have a `url` or a `phone`, or both: the build fails with a plain-English message naming the file if it has neither |
| `category` | reference to a category | yes | Pages CMS reference field (dropdown with search) |
| `phone` | text | no | Rendered as a `tel:` link |
| `email` | text | no | |
| `published` | true/false | yes | Unpublished listings never build |
| `lastChecked` | date | yes | When the link and details were last confirmed |

No logos on listings. No location/region field: the site is a national resource and location-specific listings say so in their name or summary (Erin, Dec 2026). No "free" field.

The build must fail with a clear, plain-English message if a required field is missing, a URL is malformed or a listing points to a category that doesn't exist. Cloudflare then keeps the last working version live.

### Directory page behaviour

The two directory pages (Products, People) show every published listing, grouped under category headings in category order. A simple search box sits at the top of each page. No filters. Visitors scroll or search.

**Listing card:** category tag (Atkinson small caps on a warm white chip), then the name as the heading and link with the external-site icon, then summary, phone and email if present. The card itself is not a link (see section 5). If there is no `url`, the name is a plain heading (no link, no icon) and the phone number is a large, clear `tel:` link (digits only in the link). Search still finds these listings.

### Directory search

Decided Dec 2026: simple search on the two directory pages only. No filters, no site-wide search.

**What it does**
- Searches the listings on the current page only (Products searches Products, People searches People).
- Matches against listing name, summary and category name. Case-insensitive. Every word typed must appear somewhere in the listing (so "wig nsw" finds listings containing both words).
- Results update as the visitor types, after a short pause (about 300ms). No search button needed. Pressing Enter does nothing harmful and never reloads the page.
- Hides listings that don't match. Hides a category heading (and its description) when none of its listings match. Everything else stays in place, in the same order.
- Clearing the box shows every listing again.

**Privacy**
- Runs entirely in the visitor's browser. Search terms are never sent anywhere, saved, logged or added to the page address (URL). People may search for their diagnosis.

**Accessibility**
- A visible label above the box, for example "Search products" or "Search people". Placeholder text is not a label.
- `<input type="search">` inside an element with `role="search"`. No `<form>` element, so nothing can be submitted.
- Body font, at least 18px, 44px minimum height, 3:1 border contrast, the standard focus outline.
- A polite live region (`aria-live="polite"`) announces the result, for example "6 listings found". Update it after typing pauses, not on every keystroke.
- No matches: show a plain message ("No listings match that search.") with a "Clear search" button that empties the box, shows everything and puts focus back in the box.
- Never move focus while the visitor is typing.
- **Works without JavaScript.** The full grouped list is in the HTML. The search box is hidden in the HTML and shown by the script, so visitors without JavaScript just see the full list and never see a box that does nothing.

**Code**
- One small, plain JavaScript file (`src/scripts/directory-search.js`), commented in plain English. No libraries.
- It reads the listings already on the page. No separate search index file, nothing fetched.
- Adding or editing a listing in the CMS needs no change to the search.

### Pages (`src/content/pages/`)

Erin builds pages herself in the CMS by stacking sections. Every launch page is built this way too. One file per page, built by `src/pages/[...slug].astro`.

| Field | Type | Required | Notes |
|---|---|---|---|
| `title` | text, max 40 characters | yes | Plain name. The browser tab title, and the page's `<h1>` unless `bannerTitle` is set |
| `slug` | text | yes | The page address, for example `about` makes `/about`. Lowercase letters, numbers and hyphens only |
| `description` | text, max 160 characters | yes | Search engine description |
| `colour` | select (section colours list, section 6) | yes | Colour of the banner and of the page's card on Home |
| `theatreName` | text, max 30 characters | no | Small line above the banner heading, and on the page's card |
| `bannerTitle` | text, max 40 characters | no | The `<h1>`, when it should differ from `title` (for example "Connect with us" on the page called Connect) |
| `bannerEyebrow` | text, max 30 characters | no | The small line above the heading, when it should differ from `theatreName` |
| `intro` | text, max 60 words | no | Banner text |
| `illustration` | image | no | Banner and card picture. Saves to `src/assets/illustrations/` |
| `illustrationAlt` | text | yes if `illustration` is set | Type `decorative` for a picture that's only decoration |
| `bannerSide` | select: right, left | no | Which side the banner picture sits. Default right |
| `panel` | select: warm-white, butter, maroon | no | Colour of the big box under the banner. Default warm white. A page with a directory is always warm white |
| `sections` | list of sections | no | See the next table |
| `published` | true/false | yes | Unpublished pages never build. New pages start unpublished |

**The six sections.** Each also has a "Hide this section" tick (`hidden`).

| Section | Name in the CMS | Options |
|---|---|---|
| `TextBlock` | Text | `heading`, `text`, `surface`, `style` (plain or theatre). Theatre only: `subheading`, `signOff`, `image`, `imageAlt` |
| `SplitTextImage` | Text and picture | `heading`, `text`, `image`, `imageAlt`, `imageSide`, `surface` |
| `SectionCards` | Cards to other pages | `cards`: the pages to show |
| `LinkCards` | Cards with buttons | `cards`, each with `heading`, `button` and `link` (`https://` or `mailto:`) |
| `Directory` | Directory of listings | `directory`: products or people |
| `IntroBanner` | Welcome banner | `word`, `wordMeaning`, `heading`, `text`, `illustration`, `illustrationAlt`, `surface` |

- **Picture descriptions:** a picture with a blank description stops the build, so one is never forgotten by accident. Typing `decorative` gives it an empty `alt`.
- **Section text** can't have headings or pictures inside it: the build stops and says so. Use the section's own heading and picture fields.
- **Home** (`index.yml`) has its own form in the CMS, so it can't be deleted, hidden or moved by accident. Its hero is fixed; everything after the hero comes from its `sections`. Home has no banner.
- **Blog index** (`blog.yml`): the post list shows after its sections. The blog's name lives in the CMS: the page's `title` and its label in the menu. If this page is unpublished, no posts build either. Its slug must stay `stories`: changing it means moving `src/pages/stories/` and the check in `src/site-pages.ts`.
- **Reserved slugs:** `admin`, `fonts`, `404`, `index` (Home), `stories` (the Blog page, whose file is still `blog.yml`) and any slug already in use.
- **The build stops with a plain-English message naming the file** if a required field is missing, a slug is wrong, reserved or used twice, a card points to a missing page, or the same directory is on a page twice. Cloudflare keeps the last working version live. Rules for one file are in `src/content.config.ts`; rules that compare files are in `src/site-pages.ts`.
- **Files can't be renamed in the CMS**, because the menu and cards find a page by its file name. Changing a page's title or slug is fine. Before deleting a page, delete its menu link and any card to it.
- CMS help text on `slug`: "Changing this after the page is live breaks any links to it from other sites."
- A third directory needs a code change (the category `section` select and the content schema).
- Pages sit at the top level (`/about`, `/new-page`). No sub-pages or nested addresses.

### Navigation (`src/content/settings/navigation.yml`)

Erin edits this in the CMS, under "Menu". One list is used for both the header nav and the footer nav. Home is reached through the site logo, so it isn't in the list.

| Field | Type | Required | Notes |
|---|---|---|---|
| `links` | list, max 7 | yes | Drag to reorder. The order here is the order on the site |
| `links[].label` | text, max 20 characters | yes | Plain words. Shown in the nav |
| `links[].page` | reference to a page | yes | Dropdown of pages, so Erin never types an address |

- CMS help text: "Keep labels short and plain (one or two words). Use the page's plain name, not its theatre name. Seven links at most."
- A link to an unpublished page is left out of the nav, and the build log says so. The build doesn't fail, so Erin can add the link while she drafts the page. The Blog link is left out until there's a published post.
- The build fails with a plain-English message if a link points to a page that doesn't exist.
- The nav must work at the maximum (7 links × 20 characters) on every screen size. Links wrap onto more rows when they don't fit. A long menu (more than 5 links, or more than 45 characters in all) drops the sparkles between links. See "Testing and checks" in section 9.
- The current page's link is marked with `aria-current="page"` and the mint-on-black active style.

### Blog posts (`src/content/blog/`)

Mostly text articles with some images.

| Field | Type | Required | Notes |
|---|---|---|---|
| `title` | text | yes | The post's `<h1>` |
| `date` | date | yes | Shown on the post and the index. Newest first |
| `summary` | text, max 40 words | yes | Shown on the blog index |
| `image` | image | yes | Main image, shown on the card and the post. Saves to `src/assets/`. Required since Dec 2026: without it the yellow "image needed" box showed |
| `imageAlt` | text | yes | |
| `body` | rich text (Markdown) | yes | Headings inside posts start at `<h2>` |
| `published` | true/false | yes | Unpublished posts never build |

- **Blog index** (`/stories/`, moved from `/blog/` by Abby in Dec 2026; `public/_redirects` sends old `/blog/` links there): list of published posts, newest first, each with title (link), date and summary. If there are more than 20 posts, add simple numbered pages.
- **Blog search** (kept by Abby, Dec 2026): a search box at the top of the blog index that searches post titles and summaries. Same privacy and accessibility rules as "Directory search" above: runs in the browser only, nothing sent, saved or added to the URL, visible label, results announced, works without JavaScript.
- **Post page** (`/stories/<slug>`): title, date, optional image, body, and a "Back to all posts" link.
- **Hidden from the menus until a post exists** (Dec 2026): Blog shows in the header and footer menus only when there's at least one published post, so it comes back by itself. `/stories/` builds whenever the Blog page is published in the CMS (it was unpublished in Dec 2026). Erin can rename it in the CMS (see "Pages" above).

### Contact (Connect page)

- An "Email us" button: a normal `mailto:` link to Erin's site email its_cancer@outlook.com (Erin may change it later).
- A link to the Facebook group, "Join our Facebook group": https://www.facebook.com/groups/454271693984348. No Instagram anywhere on the site (Erin, Dec 2026).
- Both are in the Connect page's `LinkCards` section, so Erin edits them on that page in the CMS.
- No phone numbers. No forms.
- No privacy page needed: the site collects no personal information and sets no cookies.

---

## 8. Site structure (final build)

| Plain label | Theatre name | Contents |
|---|---|---|
| Home | | Hero, IntroBanner ("Chookas!"), section cards (About, Products, People, Connect), Synopsis |
| About us | The Program | Erin's story (`src/content/pages/about.yml`) beside a tilted theatre photo |
| Products | Costuming | Directory listings with search |
| People | Props | Directory listings with search |
| Connect | Rehearsals | "Email us" mailto link and Facebook group link |
| Stories (the blog) | The Green Room | Blog index and posts |

### Not included (Erin may add these herself after handover)
Forms, organisation registration and listing fees, donations, map, events, registry, site-wide search, directory filters.

If donations are added later:
- GiveNow was the preferred option (Australian, data stored in Australia), with Zeffy as a backup.
- Link to or embed the platform's donation page. Never build payment handling.
- **DGR status is unconfirmed.** Don't say donations are tax-deductible until the group's ABN shows Deductible Gift Recipient status on ABN Lookup. A .org.au domain only proves not-for-profit status.

### Content sources
- **Copy:** DRAFT WORDING.odt (Home, Connect intro). Note the Connect copy sits under a "PRODUCTS" heading in that file by mistake.
- **Listings:** LINKS.odt, already grouped into categories:
  - Products: Clothing and Accessories; Skincare and Beauty; Comforts, Aids and Accessories
  - People: Additional Support; Unique End of Life Planning; Australia Wide Support; Emotional and Grief Support Phone Numbers
- Products and People pages each have intro copy at the top of LINKS.odt.
- **Images:** Erin may swap images during review. Treat these as content changes: new master files in `src/assets/`, processed as in section 5.
- **Still needed from Erin:** see `CONTENT-TODO.md` in the repo root. Don't fill these in.
- **Domain:** live at https://itscancer.org.au and www (connected 12 Dec 2026). Erin's other domains (itscancer.au, itscancer.com.au, itscancer.online) redirect to it. `site` in `astro.config.mjs` is set to `https://itscancer.org.au`.
- **Images:** Erin supplies all images, including any new stage art. Abby doesn't create them (decided 6 Dec 2026).
- **Resolved (Dec 2026):** About page copy and illustration (speaker box, plus theatre photo); Blog uses pink and the red Cadillac; "@hesimplegiftofabag" and the unclosed bracket in "Our Mob and Cancer" are fixed.

### Content notes
- Spell check before go-live, but company names often have unusual spelling on purpose: check each against the company's own site before changing it.
- "REHERSALS" is misspelt in the old mock-up. Use "Rehearsals".
- **Merriam-Webster text:** Erin's text is a mash-up of Merriam-Webster definitions, not a direct quote. Don't put it in quotation marks. Because it isn't a direct quote, use Australian spelling inside it ("realises").
- **Chookas! explanation:** "*Theatre slang for 'good luck!'" sits inside the Chookas banner, under the word, level (not rotated), in the body font.

---

## 9. Testing and checks

`npm run check` must pass before any pull request is opened. It runs:
1. `astro check`: types and content schemas
2. `astro build`: the site builds
3. Playwright + axe on every built page: no WCAG 2.2 AA violations
4. Smoke tests: every page loads, the skip link works, every internal link resolves
5. Section colour tests: every section that has the `surface` option is rendered on every allowed surface and passes axe
6. Navigation tests: the header and footer nav are rendered with the maximum 7 links, each with a 20-character label, at 1280px, 960px, 640px and 320px wide and at 200% zoom. No overlap, no sideways scrolling, every link at least 44 × 44px
7. Directory search tests on both directory pages: a known word finds the right listing, empty categories hide, a nonsense word shows the no-results message, "Clear search" restores everything, and with JavaScript turned off the full list shows and the search box doesn't

Rules:
- Add new pages (including blog posts) to the test list automatically. Don't maintain the list by hand.
- Search tests must use listings that exist in the content, read at test time. Don't hard-code listing names that Erin might later delete.
- Automated tools miss most issues. After any visual or interactive change, also check:
  - keyboard only: can you reach and use everything, and see where focus is?
  - 200% zoom and a 320px-wide window
  - reduced motion turned on
  - the Cloudflare preview link on a real phone
  - after a change to the search: a screen reader (VoiceOver on iPhone is fine) announces the results count

### Monthly link check

`.github/workflows/link-check.yml` runs `.github/scripts/check-links.mjs` on the 1st of each month (about 8am on the 2nd, Sydney time), and on demand from the Actions tab. Built Dec 2026. **The monthly run is on** (turned on at handover, Dec 2026). To turn it off without a code change: Actions > Monthly link check > "..." > Disable workflow. Erin's handover guide has these steps. Monthly, not weekly (Abby's decision: weekly emails get ignored).

- Checks the `url` of every published listing. Plain Node.js, no packages.
- Broken links go into **one** issue, labelled `broken-links` and assigned to the usernames in `LINK_CHECK_ASSIGNEES` in the workflow file. Assigning sends GitHub's email. Later months update that issue and add a comment (another email), never a second issue. When everything works again, the check closes the issue itself. No broken links and no open issue means no email.
- To avoid false alarms: sites that block robots (401, 403, 429, 999) are not reported. "Page not found" (404, 410) and "address no longer exists" are reported straight away. Timeouts, server errors and certificate problems are checked again 15 minutes later and only reported if they still fail, under a softer "check these yourself" heading.
- The issue text is written for Erin: which listing, what's wrong and how to fix it in Pages CMS.
- `LINK_CHECK_ASSIGNEES` is Erin (`Its-Cancer`) only, since handover in Dec 2026 (Abby asked to be taken off). She must be a member of the organisation, or GitHub can't assign the issue to her.
- GitHub pauses scheduled workflows in a public repo after 60 days with no commits. Erin's CMS edits count as commits. If it gets paused, GitHub emails a warning: turn it back on under Actions > Monthly link check > Enable workflow.
- Test without touching GitHub: `node .github/scripts/check-links.mjs --dry-run`.

---

## 10. Working rules for AI tools

- Before changing anything, say what you plan to change and which files are affected.
- Make the smallest change that does the job. Don't refactor unrelated code.
- Don't change design tokens, the content schema or this file unless asked.
- Don't suggest design or feature improvements (see "Scope is locked" in section 1).
- After changes, run `npm run check` and report the result honestly, including failures.
- Explain changes in plain English. Erin is not a developer.
- If you're unsure what Erin or Abby wants, ask. Don't guess.
- Never ask for illustrations or photos to be converted to SVG. Ask for a large PNG or JPEG instead. See "Images" in section 5.

---

## 11. Build safety

The live site rarely breaks. The risk is the build: over time, tools change and Erin's edits stop publishing. These rules keep the build working for as long as possible with no maintenance.

### Pin everything
- **Node version:** pinned to **26.13.1** (Active LTS "Lithium" at setup, November 2026). Set it in `.nvmrc` and `"engines"` in `package.json` so they match. During setup, confirm Workers Builds reads `.nvmrc`. If it doesn't, set the `NODE_VERSION` build variable to the same value and note it in the README.
- **Exact dependency versions:** add `save-exact=true` to `.npmrc`. No `^` or `~` ranges.
- **Lockfile:** `package-lock.json` is always committed. Workers Builds runs `npm ci && npm run build`, never `npm install`.
- **Cloudflare settings live in `wrangler.jsonc`** (assets folder, `"not_found_handling": "404-page"`, compatibility date). The build and deploy commands are set in the Workers Builds dashboard; record them in the README so the repo still explains everything.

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
- changes `AGENTS.md`, `CLAUDE.md`, `.pages.yml`, `wrangler.jsonc`, `package.json` or the ruleset
- changes colour tokens without updating the approved pairs table
- makes the directory search send, save or log what people type

### Accounts and access
- **GitHub organisation (build phase):** Abby created and owns the organisation. Erin is not added during the build, to keep setup detail off her plate.
- **At handover:** add Erin as an organisation owner, change the billing/contact email to Erin's, and confirm Erin can log in with 2FA. The monthly link check is on and `LINK_CHECK_ASSIGNEES` is Erin's username (done Dec 2026, PR 23). Abby stays on as the second owner (backup) until Erin chooses to remove her.
- **Cloudflare account:** the site was built in Abby's own Cloudflare account, which also holds her other clients, so Erin is never made an administrator there. At handover, Abby creates a separate free Cloudflare account just for the site from her own login (a new login must be 7 days old before it can create an account), invites Erin as Super Administrator, and stays on as the second Super Administrator (backup), the same pattern as GitHub. A Worker can't be transferred between accounts, so it is rebuilt in the new account from this repo through Workers Builds (name it `oh-its-cancer-website` to match `wrangler.jsonc`, and copy the old Worker's build and deploy commands. The old Worker in Abby's account was named `oh-its-cancer-site`, which didn't match; don't copy that name, and don't merge any Cloudflare pull request that renames the Worker in `wrangler.jsonc`), and the zone is re-added there with new nameservers set at VentraIP. Erin's other domains redirect at VentraIP and aren't on Cloudflare.
- **Handover notes must include short, step-by-step instructions for Erin to:**
  - add a new person as an owner in GitHub
  - add a new person as a Super Administrator in Cloudflare
  - remove Abby from both, once the new person is set up
- **Connect Cloudflare to GitHub through the organisation.** The Cloudflare GitHub App and Pages CMS GitHub App are installed on the organisation, so they survive any one person leaving.
- **2FA on** for GitHub, Cloudflare, VentraIP and Erin's Outlook.
- **Pages CMS sign-in:** Erin signs in by email invite, never with GitHub. The ruleset bypass covers the Pages CMS app only, not people (owners included), and the email route is the one tested.
- **Recovery codes** for every account saved in a password manager, with a printed copy kept somewhere safe.
- **Domain:** owned by Erin at VentraIP. Abby has access to the registrar and DNS records. Nameservers point to Cloudflare. Auto-renew is off; VentraIP emails Erin before each renewal.

### Yearly check-up (about an hour, with an AI tool or a developer)
1. Does the site still build? Run `npm ci && npm run check`.
2. Is the pinned Node version close to end of life? If so, move to the current LTS and re-test.
3. Run `npm audit` and fix anything high or critical.
4. Log in to Pages CMS and make a test edit.
5. Check the domain renewal date.
6. Check the monthly link check is still turned on (Actions tab) and any open broken-links issue is dealt with.
7. Confirm 2FA, recovery codes and the backup owner are still current.

---

## 12. Owner notes (for Erin)

- **Content changes** (listings, blog posts, text, images): use the CMS. No AI tool needed.
- **New pages:** in the CMS, open **Pages** and add one. Fill in the banner, then add sections and drag them into order. Tick "Published" when it's ready.
- **The menu:** in the CMS, open **Menu**. Add a link, or drag the links to change their order.
- **Deleting a page:** delete its link in **Menu** first, and its card on the **Home page** if it has one. Then delete the page.
- **Adding pictures:** upload the biggest, clearest version you have (a photo, PNG or JPEG is fine). The site shrinks it for phones and computers on its own. You don't need to resize or convert anything.
- **Code changes** (new sections, features, design): use an AI tool on a branch, check the preview link on your phone, then merge.
- **Something broke?** In Cloudflare, open your site, go to Deployments, pick the last version that worked and choose "Rollback". The old version is back in seconds.
- **Renew the domain when VentraIP reminds you.** If it lapses, the site disappears.
- **Keep 2FA on** for GitHub and Cloudflare. These two logins control the site. Keep your recovery codes somewhere safe.
- **Have a backup person.** Abby is your backup owner for now. If you want someone else, add them as an owner in GitHub and a Super Administrator in Cloudflare first, then remove Abby. The handover notes show you how.
- **A pull request that changes tests or settings files is a red flag.** See "Red flags in a pull request" in section 11.
- **Broken link emails:** once a month GitHub checks every listing's web address. If any are broken, you get one email with the list and how to fix each one in the CMS. Fix them in the CMS when you can. The issue closes itself once they all work.
- **Once a year**, do the check-up in section 11, or ask someone to.
