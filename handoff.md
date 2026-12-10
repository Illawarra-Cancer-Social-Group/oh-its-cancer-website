# Handoff: Oh It's Cancer website

Updated 10 December 2026, after Erin's feedback round (V4). Read `AGENTS.md` first: it overrides anything here.

## Goal

A finished, accessible (WCAG 2.2 AA) static website that Erin can run on her own. This is the final build. After handover, anything new is Erin's to add.

## Current state

- The design is done, and Erin's December feedback has been applied on the branch `feat/v4-feedback` (pull request "V4: Erin's feedback round").
- **Home:** drive-in hero. On tablets and computers the explosion screen is always fully visible, above the woman. On phones the sign fills most of the hero (Abby's mock-up), so the explosion screen is mostly behind it. The welcome and Synopsis text is Erin's own wording.
- **Products and People:** listings grouped by category, with a search box that sits inside the theatre rigging at the top. Nothing sticks to the screen. Listing summaries are optional.
- **Connect:** email button and Facebook group link.
- **Blog:** no posts yet, so it's hidden from the menus. It comes back by itself when the first post is published.
- `npm run check` passes.
- Words still needed from Erin are in `CONTENT-TODO.md`.

## Active files

- `src/sections/Hero.astro`: the hero. The numbers that place the explosion screen are measured from the background pictures. If the pictures change, measure again.
- `src/layouts/PageLayout.astro`: the banner and panel for every inner page, plus the measurements for the rigging and the search box.
- `src/components/StageBackdrop.astro`: the rigging picture.
- `src/components/DirectorySearch.astro` and `src/scripts/directory-search.js`: the search.
- `src/navigation.ts`: the menu list, page colours and pictures. The blog's name is set here and nowhere else.
- `src/content.config.ts` and `.pages.yml`: the content rules. Keep the two in sync.
- `tests/fixture-site.mjs`: builds a second copy of the site with a pretend blog post and listing, so the tests still work when the real blog is empty.

## What's next

1. Review and merge the V4 pull request.
2. **CMS build for pages and navigation.** The main pages are still `.astro` files in `src/pages/` and the menu is in `src/navigation.ts`, so Erin can't edit them yet. Sections 6 and 7 of `AGENTS.md` describe the target. Move the live text into the CMS; don't rebuild from old drafts.
3. **Monthly broken-link checker** (a scheduled GitHub Action, `AGENTS.md` section 9).
4. **Domain:** connect Erin's domain, then set `site` in `astro.config.mjs`.
5. **Handover notes for Erin:** short, step by step (`AGENTS.md` section 11 lists what they must cover).

## Failed attempts: don't repeat

- **Stage that stays still while the page scrolls, and a sticky search band:** Erin didn't want them. Both are gone.
- **A picture across the bottom of the stage panel:** removed. `StageBackdrop` can still take one (`base`) if Erin supplies new art.
- **Placing the hero picture with `object-position` alone:** the screen always ended up behind the sign or the woman. The picture has to be made larger than the window and placed by measurement.
- **Listing cards two across on phones:** even at 18px (the smallest text allowed), long names run out of the card on phones up to 412px wide.
- **Night backgrounds and curtains on the pastel panels:** rejected as too theatrical. The curtain is the page background only.
- **Text over pictures or patterns:** not allowed. Use a solid panel.
- **Text smaller than 18px**, including the copyright line: not allowed.
- **Styling a child component from its parent's scoped `<style>`:** silently does nothing. The child must spread `...rest` onto its outer element.
- **Screenshots taken straight after the page loads:** large pictures can look missing. Wait half a second first.

## Commands

- Use the Node version in `.nvmrc`.
- `npm ci`, then `npm run check`. The tests use ports 4329 and 4330, so stop anything else on those first.
