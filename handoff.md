# Handoff: Oh It's Cancer website

Updated 10 December 2026. Read `AGENTS.md` first: it overrides anything here.

## Goal

A finished, accessible (WCAG 2.2 AA) static website that Erin can run without a developer. This is the final build. After handover, anything new is Erin's to add.

## The site now

- **Pages and menu:** every page is a content file in `src/content/pages/`, built from six kinds of section. Erin can edit the words, add pages, stack sections and change the menu in Pages CMS. `AGENTS.md` section 7 has the full list of fields.
- **Home:** drive-in hero (fixed, in the code), welcome banner, four cards and the Synopsis. On tablets and computers the explosion screen is always fully visible. On phones the sign covers most of it.
- **About:** Erin's story beside a theatre photo.
- **Products and People:** listings grouped by category, with a search box inside the theatre rigging. Listing summaries are optional.
- **Connect:** email button and Facebook group link.
- **Stories (the blog, theatre name "The Green Room"):** no posts yet, so it's hidden from the menus. It comes back by itself when the first post is published.
- Words still needed from Erin are in `CONTENT-TODO.md`.

## Main files

- `src/pages/[...slug].astro`: builds every page. `src/components/PageSections.astro` shows its sections.
- `src/content.config.ts` and `.pages.yml`: the content rules, once for the build and once for the CMS. Keep the two in sync.
- `src/site-pages.ts`: the pages and the menu, plus the checks that compare files with each other.
- `src/colours.ts`: the colours Erin can pick.
- `src/sections/`: the sections. Its `README.md` says how to add a new one.
- `src/sections/Hero.astro`: the hero. Its numbers are measured from the pictures.
- `src/layouts/PageLayout.astro`: the banner and panel for every inner page, plus the measurements for the rigging and the search box.
- `src/components/DirectorySearch.astro` and `src/scripts/directory-search.js`: the search.
- `tests/fixture-site.mjs`: builds a second copy of the site in a temporary folder, with pretend pages, a pretend post and the longest menu allowed. `tests/cms-pages.spec.ts` tests the CMS pages, the menu and the error messages.

## What's next

1. **Try the CMS for real** once this is merged. The pull request "CMS: pages and navigation" has the checklist. The forms haven't been used in Pages CMS itself yet.
2. **Monthly broken-link checker:** a scheduled GitHub Action (`AGENTS.md` section 9).
3. **Domain:** done. itscancer.org.au is live, and `site` in `astro.config.mjs` is set.
4. **Handover notes for Erin:** short, step by step (`AGENTS.md` section 11 lists what they must cover).

## Good to know

- **Pages CMS:** sign in by email, not with the GitHub button, or saving fails. After a change to `.pages.yml` reaches `main`, wait a few minutes, then close and reopen Pages CMS.
- **Deleting a page:** delete its menu link and any card to it first. Otherwise the build stops (with a message saying which one) until they're gone.
- **Some tests expect the launch pages and their sections.** If Erin deletes one of those in the CMS, the site still publishes, but `npm run check` fails on the next pull request until those tests are updated.
- **`npm run check` needs ports 4329 and 4330.** Stop anything else on those first. Use the Node version in `.nvmrc`.

## Failed attempts: don't repeat

- **Stage that stays still while the page scrolls, and a sticky search band:** Erin didn't want them. Both are gone.
- **A picture across the bottom of the stage panel:** removed. `StageBackdrop` can still take one (`base`) if Erin supplies new art.
- **Placing the hero picture with `object-position` alone:** the screen always ended up behind the sign or the woman. The picture has to be made larger than the window and placed by measurement.
- **Listing cards two across on phones:** even at 18px (the smallest text allowed), long names run out of the card on phones up to 412px wide.
- **Night backgrounds and curtains on the pastel panels:** rejected as too theatrical. The curtain is the page background only.
- **Text over pictures or patterns:** not allowed. Use a solid panel.
- **Text smaller than 18px**, including the copyright line: not allowed.
- **Styling a child component from its parent's scoped `<style>`:** silently does nothing. The child must spread `...rest` onto its outer element.
- **Checking for sideways scrolling only:** it misses a menu that runs off the left edge. Check where the links are too.
- **Screenshots taken straight after the page loads:** large pictures can look missing. Wait half a second first.
