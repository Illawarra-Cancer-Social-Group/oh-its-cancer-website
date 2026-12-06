# Handoff: Oh It's Cancer website restyle

Written 2026-11-18. Read `AGENTS.md` first; it overrides anything here.

## 1. Goal
A finished, accessible (WCAG 2.2 AA) static Astro site for the Oh It's Cancer directory that feels like walking into a retro night-time drive-in or old theatre, a little Old Vegas: light bulbs (not neon tubes), dense starbursts and atomic stars, thick borders scaled to each element's size, and clear hierarchy, so it no longer looks flat or corporate. Once the design is close to finished, deploy it to Cloudflare.

## 2. Current state
- Branch `site-restyle`, working tree clean, pushed. It has two commits, ed9c457 (round 1) and 0ecfa28 (round 2), and is open as PR 11 (github.com/Illawarra-Cancer-Social-Group/oh-its-cancer-website/pull/11). PR 11 is not merged.
- The last `npm run check` passed: 0 type errors and 38 of 38 Playwright/axe tests. The round 2 commit came after that run.
- Abby has not yet reviewed round 2. The last question to her was "Start on the home page sections next?", and she has not answered.
- Not checked after round 2: keyboard-only use, 200% zoom, a 320px-wide window, and how the pages look with Fraunces instead of Curve Retro.
- Cloudflare is not connected yet. That is deliberate: the deploy waits until the design is done.

## 3. Active files
- `src/layouts/BaseLayout.astro`: the header (hanging marquee sign, star cluster, nav, bulb strip) and the footer (Chookas column, menu, copyright row).
- `src/layouts/SectionLayout.astro`: About, Products, People and Connect. Pastel background, masked retro pattern, boxed heading and panel.
- `src/components/SiteNav.astro`: the nav, with diamonds between items and a red ticket for the current page.
- `src/components/Starburst.astro` and `src/components/StarCluster.astro`: the stars and the hand-placed 7-star clusters (layouts a and b).
- `public/patterns/retro.svg`: the pattern tile, used as a CSS mask.
- `src/styles/tokens.css`: the border scale (`--border-xs` to `--border-xl`), `--bulb` and `--radius-l`.
- `src/styles/global.css`: `.bulb-strip` and `.marquee-frame`.
- `src/sections/Hero.astro`, `SectionCards.astro`, `ChookasBanner.astro`, `Synopsis.astro`: the home page sections. Not restyled yet, apart from their border widths.

## 4. Changes made
- **Round 1:** a night header and footer with bulb strips, and a red marquee frame for the site title. It answered "header and footer are boring and corporate".
- **Round 2:** Abby said the night/curtain section pages were "too far into theatre, not enough retro". So:
  - The section pages went back to their own pastel colours.
  - A faint retro pattern was added behind them. To keep text off the pattern (AGENTS.md), every heading and body text sits in a solid warm white box.
- **Stars:** each cluster now has seven stars, because Abby asked for denser groupings that don't look uniform.
- **Header sign:** it now hangs over the bulb strip at 64rem and wider, to add depth. Abby had called the header "still quite flat".
- **Footer:**
  - The Chookas column now uses the display font plus an italic explanation, because Abby disliked the old fonts there.
  - The copyright moved to its own row. She asked for it smaller, but AGENTS.md sets an 18px minimum, so it stays 18px.
- **Borders:** all borders now use the token scale, because Abby wants them "thicker, but scaled".
- **AGENTS.md:** a "Red on Warm white 4.81:1" row was added to the approved pairs, because the section headings use red script on warm white. This is a red-flag file change, and the PR says so.

## 5. Failed attempts: do not repeat
- **Night background, curtains and bulbs on the section pages:** rejected by Abby as too theatrical. Keep the pastel backgrounds.
- **Styling a child component (Starburst, StarCluster) from the parent's scoped `<style>`:** this silently did nothing. The SVGs drew at full width and the page scrolled sideways at 320px. The fix is that the child spreads `...rest` onto its root element. Any new decorative component needs the same.
- **Making the copyright smaller than 18px:** not allowed by AGENTS.md. Only Abby can change that rule.
- **Taking Erin's AI "Fight Cancer" mock-up as a style to copy:** wrong. It is only a reference for tightness, depth and a theme that runs through the whole site.
- **Text laid over the hero picture:** Abby calls it "awful and not responsive". The hero needs rethinking (see step 4).
- **Browser pane quirks:**
  - It cannot screenshot `file://` pages.
  - `resize_window` fails on a local-file tab.
  - Abby cannot click between pages in the preview, so open one tab per page.
  - A hidden pane may need a `scrollTo` before images paint.
- **Committing the Curve Retro font file:** never do it. Abby's copy is personal-use only, and the repo is public. The site uses Curve Retro only when it is installed on the viewer's machine, and falls back to Fraunces.

## 6. Next steps
1. Ask Abby for her verdict on round 2 in PR 11. Make any tweaks on `site-restyle`, run `npm run check`, then push.
2. Check PR 11 by hand: keyboard only, 200% zoom, a 320px width. Then merge with `gh pr merge 11 --squash --delete-branch`, after `gh pr checks 11 --watch` passes and Abby says yes.
3. Restyle the home page sections (SectionCards, ChookasBanner, Synopsis) on a new branch, in the same direction: bulbs, dense star clusters, scaled borders, more variation in layout, and text only on solid panels.
4. **Hero:**
   - Wait for Abby's redrawn hero artwork.
   - Get her answer to the proposal of an SVG with live (not outlined) text versus changing the AGENTS.md "real text" rule.
   - Fix the near-duplicate signs on the home page: the header sign and the hero sign look alike. One option is no header sign on the home page.
5. When the design is done: connect Cloudflare Workers Builds (Abby sets up, Erin joins at handover; see AGENTS.md section 11), then set `site` in `astro.config.mjs`.
6. Open items:
   - Confirm the Silhouette licence for the shapes.
   - Buy a Curve Retro web licence, then add its woff2 file and an `@font-face` rule.
   - Products and People intros are still placeholders waiting for Erin's wording.
   - Remove Abby's test email from the Pages CMS collaborators.

Environment:
- Prefix Node commands with `export PATH="$HOME/.local/share/fnm/node-versions/v26.13.1/installation/bin:$PATH"`.
- `gh` is at `/opt/homebrew/bin/gh`.
- The preview is "preview" in `.claude/launch.json`. It serves `dist`, so build first.
- Source files (wording, fonts, mock-ups): see my notes.
