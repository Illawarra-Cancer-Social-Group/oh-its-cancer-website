# Sections

The page sections Erin stacks in Pages CMS. `Hero` is the exception: it's fixed at the top of the home page.

To add a new kind of section:

1. Make the section in this folder. Start its file with a plain-English comment.
2. Add it to `src/components/PageSections.astro`, which shows it on the page.
3. Add its fields to the `sections` list in `src/content.config.ts`, which checks them.
4. Add the same fields to the `sections` block in `.pages.yml`, so Erin can use it.
5. Add it to `everySection` in `tests/fixture-site.mjs`, so it's tested on every colour.
