/*
  Tests for the pages and menu Erin edits in Pages CMS (AGENTS.md, section 7):
  - a new page appears at its address, and in the menu when a link is added
  - every section passes axe on every colour Erin can pick
  - an unpublished page isn't built, and isn't in the menu or on the cards
  - a hidden section doesn't show
  - the cards show the pages chosen, in order
  - the longest menu allowed fits on every screen
  - mistakes stop the build with a plain-English message naming the file

  They run on copies of the site with pretend content in them
  (tests/fixture-site.mjs and tests/site-copy.mjs).

  Never weaken, skip or delete these tests to make them pass (AGENTS.md, rule 2).
*/
import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { existsSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { FIXTURE_SITE } from './pages';
import { buildSite, copySite, homeFile, menuFile, pageFile } from './site-copy.mjs';

const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
const COLOURS = ['warm-white', 'mint', 'butter', 'pink', 'green', 'black', 'maroon', 'night'];

async function expectNoAxeProblems(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  const summary = results.violations.map((v) => `${v.id}: ${v.help}\n  ${v.nodes.map((n) => n.target.join(' ')).join('\n  ')}`);
  expect(summary, 'Accessibility problems found').toEqual([]);
}

test.describe('Pages made in the CMS', () => {
  test.use({ baseURL: FIXTURE_SITE });

  test('a new page is at its address and in both menus, marked as the current page', async ({ page }) => {
    expect((await page.goto('/zz-test-page/'))?.status()).toBe(200);
    await expect(page.locator('h1')).toHaveText('ZZ Test Page');
    for (const name of ['Main', 'Footer']) {
      await expect(page.getByRole('navigation', { name }).locator('a[href="/zz-test-page/"]')).toBeVisible();
    }
    const current = page.locator('.site-nav [aria-current="page"]');
    await expect(current).toHaveText(['ZZ Test Page Twenty!']);
    expect(await current.evaluate((el) => getComputedStyle(el).color), 'The current page should be mint').toBe('rgb(155, 219, 193)');
    await expectNoAxeProblems(page);
  });

  test('a hidden section does not show', async ({ page }) => {
    await page.goto('/zz-test-page/');
    await expect(page.getByText('Plain heading')).toBeVisible();
    expect(await page.content()).not.toContain('Hidden heading');
  });

  test('a link card marks websites as external, and shows the email address', async ({ page }) => {
    await page.goto('/zz-test-page/');
    await expect(page.getByRole('link', { name: 'Visit (external site)' })).toHaveAttribute('href', 'https://example.com/');
    await expect(page.getByRole('link', { name: 'Send a note' })).toHaveAttribute('href', 'mailto:test@example.com');
    await expect(page.getByText('test@example.com')).toBeVisible();
  });

  test('the Home cards are the pages chosen, in order, with their menu labels', async ({ page }) => {
    await page.goto('/');
    const cards = page.locator('.section-card');
    expect(await cards.evaluateAll((els) => els.map((el) => el.getAttribute('href')))).toEqual(['/zz-test-page/', '/stories/', '/about/']);
    await expect(cards.locator('.section-card__label')).toHaveText(['ZZ Test Page Twenty!', 'Blog posts and news!', 'About us and friends']);
  });

  for (const colour of COLOURS) {
    test(`every section passes on ${colour}`, async ({ page }) => {
      await page.goto(`/zz-test-${colour}/`);
      await expect(page.locator('h1')).toHaveCount(1);
      await expect(page.locator('.band')).toHaveCount(6);
      await expectNoAxeProblems(page);

      // Focus outlines: light on dark backgrounds, dark on light ones
      const dark = ['black', 'maroon', 'night'].includes(colour);
      await page.getByRole('link', { name: 'a pretend link' }).first().focus();
      const outline = await page.locator(':focus').evaluate((el) => getComputedStyle(el).outlineColor);
      expect(outline).toBe(dark ? 'rgb(248, 244, 237)' : 'rgb(10, 5, 5)');

      await page.setViewportSize({ width: 320, height: 640 });
      await expectNoAxeProblems(page);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    });
  }

  test('a directory below another section: nothing touches the rigging', async ({ page }) => {
    for (const width of [320, 390, 640, 960, 1280, 2560]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto('/zz-test-directory/');
      const [rigging, words] = await page.evaluate(() =>
        ['.stage__ceiling', '.band'].map((selector) => document.querySelector(selector)!.getBoundingClientRect().toJSON()),
      );
      expect(words.top, `The words are over the rigging at ${width}px`).toBeGreaterThanOrEqual(rigging.bottom);
    }
    await expectNoAxeProblems(page);
  });
});

test.describe('The longest menu: seven links of 20 characters', () => {
  test.use({ baseURL: FIXTURE_SITE });

  // 640 is a 1280px window at 200% zoom
  for (const width of [320, 390, 640, 768, 960, 1280, 1920, 2560]) {
    test(`fits at ${width}px`, async ({ page }) => {
      for (const path of ['/', '/about/']) {
        await page.setViewportSize({ width, height: 800 });
        await page.goto(path);
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);

        for (const name of ['Main', 'Footer']) {
          const links = page.getByRole('navigation', { name }).getByRole('link');
          await expect(links).toHaveCount(7);
          const boxes = await links.evaluateAll((els) => els.map((el) => el.getBoundingClientRect().toJSON()));
          for (const [i, box] of boxes.entries()) {
            const where = `${name} link ${i + 1} on ${path} at ${width}px`;
            expect(box.left, `${where} runs off the left`).toBeGreaterThanOrEqual(0);
            expect(box.right, `${where} runs off the right`).toBeLessThanOrEqual(width);
            expect(box.height, `${where} is too short to tap`).toBeGreaterThanOrEqual(44);
            expect(box.width, `${where} is too narrow to tap`).toBeGreaterThanOrEqual(44);
            for (const other of boxes.slice(i + 1)) {
              const overlaps = box.left < other.right && other.left < box.right && box.top < other.bottom - 0.5 && other.top < box.bottom - 0.5;
              expect(overlaps, `${where} overlaps another link`).toBe(false);
            }
          }
        }
        // The menu never covers what's under it
        const menuBottom = await page.locator('.site-nav').evaluate((el) => el.getBoundingClientRect().bottom);
        const next = path === '/' ? '.hero__sign' : '.page-banner';
        expect(await page.locator(next).evaluate((el) => el.getBoundingClientRect().top)).toBeGreaterThanOrEqual(menuBottom - 1);
      }
    });
  }
});

/** Builds a copy of the site with these files in it, then runs the checks. */
function withBuild(files: Record<string, string>, check: (result: { ok: boolean; output: string; dir: string }) => void) {
  test.setTimeout(180_000);
  const dir = copySite(files);
  try {
    check({ ...buildSite(dir), dir });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

test('unpublished pages and an empty blog are left out of the site, the menu and the cards', () => {
  withBuild(
    {
      'src/content/pages/zz-draft.yml': pageFile({ title: 'ZZ Draft', slug: 'zz-draft', published: false }),
      // A published blog page with no posts (the real one may be unpublished)
      'src/content/pages/blog.yml': pageFile({ title: 'Stories', slug: 'stories', colour: 'pink' }),
      'src/content/pages/index.yml': homeFile(['zz-draft', 'about', 'blog']),
      'src/content/settings/navigation.yml': menuFile([
        ['Draft page', 'zz-draft'],
        ['About us', 'about'],
        ['Blog', 'blog'],
      ]),
    },
    ({ ok, output, dir }) => {
      expect(ok, output).toBe(true);
      expect(existsSync(join(dir, 'dist', 'zz-draft'))).toBe(false);
      // The blog page itself is always there, but nothing links to it until there's a post
      expect(existsSync(join(dir, 'dist', 'stories', 'index.html'))).toBe(true);
      const hasPosts = /href="\/stories\/[^"]+"/.test(readFileSync(join(dir, 'dist', 'stories', 'index.html'), 'utf8'));
      const home = readFileSync(join(dir, 'dist', 'index.html'), 'utf8');
      expect(home).not.toContain('/zz-draft/');
      expect(home).toContain('href="/about/"');
      expect(home.includes('href="/stories/"')).toBe(hasPosts);
      expect(output).toContain('"Draft page" is left out');
    },
  );
});

test.describe('Mistakes stop the build with a plain-English message', () => {
  const good = { title: 'ZZ Bad', slug: 'zz-bad' };
  const FILE = 'src/content/pages/zz-bad.yml';
  const cases: [string, Record<string, string>, string[]][] = [
    ['a web address with capitals and spaces', { [FILE]: pageFile({ ...good, slug: 'My Page' }) }, ['zz-bad', 'lowercase letters, numbers and hyphens']],
    ['a reserved web address', { [FILE]: pageFile({ ...good, slug: '"404"' }) }, ['zz-bad', 'This web address is reserved']],
    ['a missing title', { [FILE]: pageFile(good).replace('title: ZZ Bad\n', '') }, ['zz-bad', 'Every page needs a title']],
    [
      'a picture with no description',
      { [FILE]: pageFile({ ...good, extra: 'illustration: /src/assets/illustrations/masks.png\nillustrationAlt: ""' }) },
      ['zz-bad', 'needs a picture description'],
    ],
    [
      'a card link that is not a website or email',
      { [FILE]: pageFile({ ...good, sections: 'sections:\n  - { _block: LinkCards, cards: [{ heading: Hi, button: Go, link: "http://example.com" }] }' }) },
      ['zz-bad', 'must start with https://'],
    ],
    [
      'a heading inside the text',
      { [FILE]: pageFile({ ...good, sections: 'sections:\n  - { _block: TextBlock, text: "## Sneaky heading" }' }) },
      ['zz-bad', 'has a heading or a picture inside it'],
    ],
    [
      'an address used twice, one taken by Home, a missing menu page and a missing card page, all at once',
      {
        [FILE]: pageFile({ ...good, slug: 'about' }),
        'src/content/pages/zz-home-too.yml': pageFile({ title: 'ZZ Home too', slug: 'index' }),
        'src/content/pages/index.yml': homeFile(['zz-no-card']),
        'src/content/settings/navigation.yml': menuFile([['Nowhere', 'zz-no-page']]),
      },
      [
        `${FILE}: the web address "about" is already used by the page "About us"`,
        'zz-home-too.yml: the web address "index" is taken by the Home page',
        'index.yml: a card points to a page that doesn\'t exist ("zz-no-card")',
        'navigation.yml: the menu link "Nowhere" points to a page that doesn\'t exist ("zz-no-page")',
      ],
    ],
    [
      'the blog page moved off its address, and another page taking it',
      {
        'src/content/pages/blog.yml': pageFile({ title: 'Stories', slug: 'blog' }),
        [FILE]: pageFile({ ...good, slug: 'stories' }),
      },
      [
        'blog.yml: the Blog page\'s web address must stay "stories"',
        `${FILE}: the web address "stories" is taken by the Blog page`,
      ],
    ],
    [
      'an unpublished Home page',
      { 'src/content/pages/index.yml': homeFile(['about']).replace('published: true', 'published: false') },
      ['index.yml: the Home page is missing or not published'],
    ],
    [
      'more than seven menu links',
      { 'src/content/settings/navigation.yml': menuFile(Array.from({ length: 8 }, (_, i) => [`Link ${i}`, 'about'])) },
      ['navigation', 'seven links at most'],
    ],
  ];

  for (const [name, files, messages] of cases) {
    test(name, () => {
      withBuild(files, ({ ok, output }) => {
        expect(ok, 'The build should fail').toBe(false);
        for (const message of messages) expect(output).toContain(message);
      });
    });
  }
});
