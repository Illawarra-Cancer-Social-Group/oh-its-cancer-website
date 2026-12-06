GOAL: Put Abby's V3 design changes into the Oh It's Cancer site: a new composite hero background, stage rigging in place of the red curtains, all content boxed at a max width, and an optional `url` for phone-only listings. Finish with a pull request into `site-restyle`.

Read `AGENTS.md` in full first. It wins over this prompt if they conflict, except where this prompt tells you to update it. AGENTS.md describes some planned sections that haven't been built yet. Where it doesn't match the current code, go by the code and report the mismatch. Known example: Home is Hero, ChookasBanner, SectionCards and Synopsis, with no curtains. There is no CurtainText section.

HOW TO WORK
- Before changing anything, list your plan and the files it touches.
- Work through the sections in order. For each one, build it, check it (see VERIFY), and improve it. You get at most 3 versions per section to reach the best result. Then lock in the best version, commit, and move on.
- If you're still not happy after 3 versions, keep the best one, commit it, and record what's wrong under "Not resolved" in the final report.
- If something needs a decision from Abby, a new dependency or a test change, don't guess. Skip it, carry on with the other sections, and report it at the end.
- Never weaken, skip or delete a test.

SETUP
- Repo: `~/Documents/AA_Claude/Sites/oh-its-cancer-website`. Delete any files named `.git/stale-*`. They are renamed leftover lock files and are safe to remove.
- `git switch site-restyle && git pull && git switch -c feat/v3-stage-hero`
- Run `npm ci && npm run check` and record the baseline. If it fails before you've changed anything, stop and report.

SOURCE FILES
Folder: `~/Library/CloudStorage/GoogleDrive-abby@cleverlittleschmidt.com/My Drive/Clients/_Cancer Website/V3`
- `hero-bground-comp.png` (5465×3644): Home hero background, desktop
- `hero-bg-comp-mob.png` (2229×1437): Home hero background, mobile. The explosion screen sits further left so it stays visible
- `Theatre Rig_ceiling.webp` (1881×729, transparent): ceiling bar, lights, sandbags, pulley
- `Theatre Rig_base_costumes.webp` (2168×2541, transparent): trusses, costume rack, wig head, crates
- `V3_Listing_OIC Mockups.webp` (1822×3772): design reference for the directory page
- Ignore `_preview/`.

Copy into:
- `src/assets/home/hero-bg-desktop.(png|jpg)`
- `src/assets/home/hero-bg-mobile.(png|jpg)`
- `src/assets/stage/stage-ceiling.webp`
- `src/assets/stage/stage-base.webp`

Resize the desktop hero to 2560px wide with macOS `sips` (it's 29 MB, and the repo is public). If either hero file has no real transparency, save it as JPEG at about 90% quality.

The V3 mock-up only sets the stage background and panel layout. Don't copy these from it:
- the "Privacy Policy" footer link (there is no privacy page)
- the "Search listings" label (keep "Search products" / "Search people")
- the script-font category tags or the sans listing names (card styles stay as they are)
- anything else that contradicts AGENTS.md (list it in the report)

1. HOME HERO
- Replace the current hero background layers (sky, drive-in and the separate explosion image) with the two composites. Use Astro `<Picture>` with art direction: the mobile file below the breakpoint where the hero switches to its phone layout, the desktop file above it.
- Background image: `alt=""`, not lazy-loaded, generated widths no bigger than 2560.
- The marquee sign (h1 logo, alt text unchanged) and the shocked woman stay on top, as they are now.
- Use `object-fit: cover`, and tune `object-position` for each file so the explosion screen is fully visible and never covered by the sign or the woman at 320, 390, 640, 960, 1280, 1920 and 2560 wide. This is the whole point of the swap, so check it in screenshots.
- The background runs full bleed. The sign and the woman sit inside `--width-content`.
- Delete old hero images only if nothing else imports them.

2. STAGE RIGGING REPLACES THE RED CURTAINS
The red curtains should only be on the two directory pages, Products and People, through the `curtain` option on `PageLayout` (the image is `src/assets/illustrations/stage-curtain.png`). Replace those two.
- First, search the code for any other use of the red curtain image or curtain styling. Words in copy don't count, for example the About banner title "Who's behind the curtain".
- If you find one anywhere else, STOP before changing anything. Tell Abby where it is and ask whether to replace it with the rigging or remove it. Wait for her answer before you continue.
- Once nothing uses `stage-curtain.png`, delete it.
- Use the black curtain texture as the full-bleed page background, as in the mock-up. The warm white panel sits on it inside `--width-content`.
- Make one reusable component (for example `src/components/StageBackdrop.astro`) with `ceiling` and `base` image props. Abby will make different stage art for each page later. For now every page uses `stage-ceiling` and `stage-base`. If `PageLayout` has a `curtain` prop, rename it to describe the new behaviour and update every caller.
- Both stage images are decorative: `alt=""`, an `aria-hidden` wrapper, lazy-loaded.
- The angled page banner stays above the panel and scrolls away normally.

Wide screens (960px and up, and at least 600px tall):
- The stage stays still while the listing cards scroll over it. Don't use `background-attachment: fixed`, because it's broken on iOS. Use a sticky layer inside the panel instead: `position: sticky; top: 0; height: 100dvh`, with a negative bottom margin of the same height.
- The layer is contained by the panel. It starts at the panel top and stays still while you scroll. When you reach the end, the costumes and crates line up with the panel bottom. It never covers the footer.
- The ceiling is pinned to the top of the layer at full panel width. The base uses `object-fit: cover; object-position: bottom center`, so any cropping takes the tops of the trusses.
- The panel gets `min-height: 100dvh` so it doesn't collapse when a search hides most listings.
- If the trusses are cropped at 960, raise the threshold and record why.

Phones, short screens (under 600px tall) and `prefers-reduced-motion: reduce`:
- The stage scrolls normally with the page. The ceiling sits at the top of the panel and the base sits at the bottom, after the last listing.

Sticky search (directory pages and blog index):
- The label, input and live region stick to the top of the screen on a solid warm white band. Cards pass under the band.
- Keep the band compact: no more than about 25% of the screen at 390×844, or at 1280×720 with 200% zoom. If that's not possible, stop it sticking on screens under 600px tall.
- Set `scroll-padding-top` to the band's height so a focused card is never hidden under it (WCAG 2.2 SC 2.4.11).
- Without JavaScript, the search box stays hidden, as it is now.

3. BOX THE CONTENT
- `--width-content` stays 1280px. Don't widen it.
- Check every page and section at 1920 and 2560 wide. Backgrounds (hero, black curtain, solid colour sections, footer texture) run edge to edge. All content is centred inside `--width-content` with `--gutter`. Fix anything that stretches, using the tokens and no hard-coded widths.

4. OPTIONAL URL FOR PHONE-ONLY LISTINGS
Update `src/content.config.ts`, `.pages.yml` and AGENTS.md section 7 together.
- `url` becomes optional. Every listing must have a `url` or a `phone`, or both. If it has neither, the build fails with a plain-English message naming the file. A `url`, when present, must still start with `https://`.
- Pages CMS help text on `url`: "Leave blank only if the service has no website. A phone number is then required."
- On a card with no `url`, the name is a plain heading (no link, no external icon) and the phone number is a clear `tel:` link. Cards with a `url` don't change. Search still finds these listings.
- If the category "Emotional and Grief Support Phone Numbers" doesn't exist, add it (section `people`, ordered last). Then add these five listings, exactly as given:
  - Lifeline: 13 11 14
  - Beyond Blue: 1300 22 4636
  - Griefline: 1300 845 745
  - MensLine Australia: 1300 789 978
  - Australia Counselling: 1300 855 148
- For each one: `summary: "[PLACEHOLDER: one-line description from Erin]"`, no `url`, `published: true`, `lastChecked` set to today, and digits only in the `tel:` link. Don't invent descriptions or websites.

5. TESTS (add only)
Read listings from the content at test time. Never hard-code them.
- Phone-only listing: the name is not a link, the phone is a `tel:` link, and axe passes.
- A listing with neither `url` nor `phone` fails the schema. Use a fixture the test cleans up, or a schema-level test.
- The stage layer is sticky at 1280×800. It isn't sticky at 390×844, or at 1280×800 with `reducedMotion: 'reduce'`.
- After scrolling halfway down a directory page, the search input is still on screen. A listing link reached with Tab is not covered by the band.
- The hero loads the mobile source at 390 and the desktop source at 1280.
- All existing tests still pass.

6. AGENTS.MD (you're asked to edit it)
- Section 6: the V3 mock-up (Dec 2026, `_Cancer Website/V3`) is the source for the stage background and directory panel, and V2 for everything else. Replace "framed by red curtains" with the stage behaviour: still on wide screens, normal scrolling on phones, short screens and reduced motion, stage images set per page, and the sticky search band. Describe the hero composites. Remove `CurtainText` everywhere it's mentioned (Abby confirmed there are no curtains on Home). In section 8, change the Home row to match the code: Hero, IntroBanner ("Chookas!"), section cards, Synopsis. List any other mismatches between AGENTS.md and the code in the report. Don't fix them.
- Sections 5 and 7: optional `url`, the url-or-phone rule, and the phone-only card.
- Section 8, open questions: Erin to confirm the Australia Counselling number and supply summaries for the five phone lines.
- Keep the file's plain style. Change nothing else.

VERIFY (after each version)
- `npm run check` passes.
- Take Playwright screenshots of Home, Products, People and one other page that used the curtain, at 320, 390, 640, 960, 1280, 1920 and 2560 wide. Save them outside the repo (`/tmp/oic-v3/`). On the directory pages, also capture the top, middle and bottom of the scroll at 1280×800 and 390×844. Look at the screenshots yourself and compare them with the mock-up.
- Keyboard: Tab through the search, cards and footer. Focus is always visible and never hidden under the band.
- At 200% zoom at 1280×720, and in a 320px-wide window, there's no sideways scrolling.

FINISH
1. Run `npm run check` one last time and paste the summary.
2. Push, then open a pull request into `site-restyle` (not `main`) titled "V3: hero composite, stage rigging, content width, phone-only listings". Write the description in plain English: what changed, what to check on a phone, and what was skipped, blocked or not resolved.
3. Don't merge it.
