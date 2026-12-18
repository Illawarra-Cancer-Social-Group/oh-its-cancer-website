/*
  Builds and serves a second copy of the site for the tests, with pretend
  content added: a blog post, a listing with no summary, the longest menu
  allowed, and pages showing every section on every colour. The real site may
  have none of these, so this is how the tests can still check them.

  Playwright starts this by itself (see playwright.config.ts). The copy is in
  the computer's temporary folder, so the real content is never touched.
*/
import { spawn } from 'node:child_process';
import { readdirSync, readFileSync, rmSync } from 'node:fs';
import { buildSite, copySite, homeFile, menuFile, pageFile } from './site-copy.mjs';

const PORT = process.argv[2];

// Any category on the Products page will do
const CATEGORIES = 'src/content/categories';
const category = readdirSync(CATEGORIES)
  .find((file) => /^section:\s*products/m.test(readFileSync(`${CATEGORIES}/${file}`, 'utf8')))
  .replace(/\.ya?ml$/, '');

const PICTURE = '/src/assets/illustrations/theatre-entry.jpg';
const COLOURS = ['warm-white', 'mint', 'butter', 'pink', 'green', 'black', 'maroon', 'night'];
const PANELS = ['warm-white', 'butter', 'maroon'];
const TEXT = 'Pretend words with **bold** and [a pretend link](https://example.com/).';

/** Every section Erin can use, in one colour. */
const everySection = (colour) => `sections:
  - { _block: TextBlock, heading: Plain heading, text: "${TEXT}", surface: ${colour} }
  - { _block: TextBlock, style: theatre, heading: Script heading, subheading: In plain words, text: "${TEXT}", signOff: Bye!, image: ${PICTURE}, imageAlt: A pretend photo, surface: ${colour} }
  - { _block: SplitTextImage, heading: Split heading, text: "${TEXT}", image: ${PICTURE}, imageAlt: decorative, imageSide: left, surface: ${colour} }
  - { _block: IntroBanner, word: Hooray!, wordMeaning: A happy word, heading: Banner heading, text: Banner words, surface: ${colour} }
  - { _block: SectionCards, cards: [zz-test-page, about] }
  - { _block: LinkCards, cards: [{ heading: Write to us, button: Send a note, link: "mailto:test@example.com" }, { heading: Look at this, button: Visit, link: "https://example.com/" }] }
  - { _block: TextBlock, heading: Hidden heading, text: You can't see me, hidden: true }`;

const files = {
  'src/content/blog/zz-test-post.md':
    '---\ntitle: "Test article title"\ndate: 2026-01-01\nsummary: "Short pretend summary used only while testing"\nimage: /src/assets/home/hero-woman.webp\nimageAlt: "Pretend picture description"\npublished: true\n---\n\nPretend words.\n',
  'src/content/listings/zz-test-no-summary.yml':
    `name: "ZZ Test Listing"\nurl: "https://example.com/"\ncategory: ${category}\npublished: true\nlastChecked: 2026-01-01\n`,

  // Pages and cards. The real blog page may be unpublished, so the copy has its own
  'src/content/pages/blog.yml': pageFile({ title: 'Stories', slug: 'stories', colour: 'pink' }),
  'src/content/pages/index.yml': homeFile(['zz-test-page', 'blog', 'about']),
  'src/content/pages/zz-test-page.yml': pageFile({ title: 'ZZ Test Page', slug: 'zz-test-page', sections: everySection('mint') }),
  ...Object.fromEntries(
    COLOURS.map((colour, i) => [
      `src/content/pages/zz-test-${colour}.yml`,
      pageFile({ title: `ZZ Test ${colour}`, slug: `zz-test-${colour}`, colour, panel: PANELS[i % 3], sections: everySection(colour) }),
    ]),
  ),
  // A directory that isn't the first section, on a page with a dark colour
  'src/content/pages/zz-test-directory.yml': pageFile({
    title: 'ZZ Test Directory',
    slug: 'zz-test-directory',
    colour: 'night',
    sections: `sections:\n  - { _block: TextBlock, heading: First, text: Words first }\n  - { _block: Directory, directory: people }`,
  }),

  // The longest menu allowed: seven links, 20 characters each
  'src/content/settings/navigation.yml': menuFile([
    ['About us and friends', 'about'],
    ['Products for comfort', 'products'],
    ['People who can help!', 'people'],
    ['Connect with us here', 'connect'],
    ['Blog posts and news!', 'blog'],
    ['ZZ Test Page Twenty!', 'zz-test-page'],
    ['ZZ Test Mint Twenty!', 'zz-test-mint'],
  ]),
};

const dir = copySite(files);
const { ok, output } = buildSite(dir);
if (!ok) {
  console.error(output);
  process.exit(1);
}

const server = spawn('npx', ['astro', 'preview', '--port', PORT, '--ignore-lock'], { cwd: dir, stdio: 'inherit' });
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    server.kill();
    rmSync(dir, { recursive: true, force: true });
    process.exit();
  });
}
