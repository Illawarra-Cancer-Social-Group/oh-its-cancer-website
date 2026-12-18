/*
  Search tests for the two directory pages (Products, People) and the blog
  index. They follow "Directory search" and "Blog search" in AGENTS.md,
  section 7, and item 7 of section 9:
  - a known word finds the right listing
  - a category with no matches hides its heading
  - a nonsense word shows the no-results message
  - "Clear search" restores everything and puts focus back in the box
  - with JavaScript off, the full list shows and the search box doesn't
  - nothing the visitor types is sent anywhere or put in the page address

  The words searched for are read from the page at test time, so Erin can
  add and remove listings without breaking these tests. The blog tests run on
  the copy of the site with a pretend post in it (tests/fixture-site.mjs), so
  they still work when the real blog has no posts.

  Never weaken, skip or delete these tests to make them pass (AGENTS.md, rule 2).
*/
import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { FIXTURE_SITE } from './pages';

const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

const PAGES = [
  { path: '/products/', label: 'Search products', one: 'listing', many: 'listings', groups: true },
  { path: '/people/', label: 'Search people', one: 'listing', many: 'listings', groups: true },
  { path: '/stories/', label: 'Search articles', one: 'article', many: 'articles', groups: false, site: FIXTURE_SITE },
];

const items = (page: Page) => page.locator('[data-search-item]');
const visibleItems = (page: Page) => page.locator('[data-search-item]:visible');

/** Words from the first item on the page that are long enough to be a fair search. */
async function wordsFromFirstItem(page: Page) {
  const text = (await items(page).first().getAttribute('data-text')) ?? '';
  const words = text.split(/\s+/).filter((word) => /^[a-z]{4,}$/.test(word));
  expect(words.length, 'The first item needs at least two searchable words').toBeGreaterThan(1);
  return words;
}

for (const { path, label, one, many, groups, site } of PAGES) {
  test.describe(`Search on ${path}`, () => {
    if (site) test.use({ baseURL: site });

    test('has a visible label, a search input and no form', async ({ page }) => {
      await page.goto(path);
      const search = page.getByRole('search', { name: label });
      await expect(search).toBeVisible();
      await expect(page.getByText(label, { exact: true })).toBeVisible();
      const input = search.getByRole('searchbox', { name: label });
      await expect(input).toBeVisible();
      await expect(input).toHaveAttribute('type', 'search');
      // Nothing can be submitted: no <form> around or inside the search
      await expect(page.locator('form')).toHaveCount(0);

      const box = await input.boundingBox();
      expect(box!.height).toBeGreaterThanOrEqual(44);
      const fontSize = await input.evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
      expect(fontSize).toBeGreaterThanOrEqual(18);
    });

    test('a known word finds the right items and the count is announced', async ({ page }) => {
      await page.goto(path);
      const [word] = await wordsFromFirstItem(page);
      const total = await items(page).count();
      const input = page.getByRole('searchbox', { name: label });
      await input.fill(word.toUpperCase()); // upper case on purpose: search ignores case

      const first = items(page).first();
      await expect(first).toBeVisible();
      const shown = await page.evaluate(
        (w) => [...document.querySelectorAll<HTMLElement>('[data-search-item]')].filter((el) => el.dataset.text!.includes(w)).length,
        word,
      );
      await expect(visibleItems(page)).toHaveCount(shown);
      expect(shown).toBeLessThanOrEqual(total);

      const live = page.locator('[aria-live="polite"]');
      await expect(live).toHaveText(`${shown} ${shown === 1 ? one : many} found`);
    });

    test('every word typed must match (two words narrow the results)', async ({ page }) => {
      await page.goto(path);
      const [first, second] = await wordsFromFirstItem(page);
      await page.getByRole('searchbox', { name: label }).fill(`${first} ${second}`);
      // Wait for the search to run (it pauses briefly after typing) before looking at the results
      await expect(page.locator('[aria-live="polite"]')).toContainText('found');
      for (const text of await visibleItems(page).evaluateAll((els) => els.map((el) => (el as HTMLElement).dataset.text!))) {
        expect(text).toContain(first);
        expect(text).toContain(second);
      }
      // A word that appears in no item, next to a real one, finds nothing
      await page.getByRole('searchbox', { name: label }).fill(`${first} zzzzqqqq`);
      await expect(visibleItems(page)).toHaveCount(0);
    });

    test('a nonsense word shows the no-results message, and Clear search restores everything', async ({ page }) => {
      await page.goto(path);
      const total = await items(page).count();
      const input = page.getByRole('searchbox', { name: label });
      await input.fill('zzzz-no-such-thing');

      await expect(visibleItems(page)).toHaveCount(0);
      await expect(page.getByText(`No ${many} match that search.`)).toBeVisible();
      await expect(page.locator('[aria-live="polite"]')).toHaveText(`0 ${many} found`);

      await page.getByRole('button', { name: 'Clear search' }).click();
      await expect(input).toHaveValue('');
      await expect(input).toBeFocused(); // focus goes back to the box
      await expect(visibleItems(page)).toHaveCount(total);
      await expect(page.getByText(`No ${many} match that search.`)).toBeHidden();
    });

    test('has no WCAG 2.2 AA violations while showing results and the no-results message', async ({ page }) => {
      await page.goto(path);
      const [word] = await wordsFromFirstItem(page);
      const input = page.getByRole('searchbox', { name: label });
      for (const query of [word, 'zzzz-no-such-thing']) {
        await input.fill(query);
        await expect(page.locator('[aria-live="polite"]')).toContainText('found');
        const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
        expect(results.violations.map((v) => `${v.id}: ${v.help}`), `Problems with "${query}"`).toEqual([]);
      }
    });

    test('typing never moves focus, never reloads and never changes the page address', async ({ page }) => {
      await page.goto(path);
      const input = page.getByRole('searchbox', { name: label });
      await input.click();
      await input.pressSequentially('zzzz', { delay: 20 });
      await expect(input).toBeFocused();
      await page.keyboard.press('Enter'); // does nothing harmful
      await expect(input).toHaveValue('zzzz');
      await expect(input).toBeFocused();
      await expect(page).toHaveURL(path);
    });

    test('search words are never sent anywhere or saved', async ({ page }) => {
      const secret = 'xqzprivateword';
      const requests: string[] = [];
      page.on('request', (request) => requests.push(request.url() + (request.postData() ?? '')));
      await page.goto(path);
      await page.getByRole('searchbox', { name: label }).fill(secret);
      await expect(visibleItems(page)).toHaveCount(0);
      await page.waitForTimeout(500);
      expect(requests.filter((url) => url.includes(secret))).toEqual([]);
      expect(page.url()).not.toContain(secret);
      const stored = await page.evaluate(() => JSON.stringify([localStorage, sessionStorage]) + document.cookie);
      expect(stored).not.toContain(secret);
    });

    if (groups) {
      test('a category with no matches hides its heading, and the others stay', async ({ page }) => {
        await page.goto(path);
        const headings = await page.locator('[data-search-group] h2').allInnerTexts();
        expect(headings.length).toBeGreaterThan(1);
        const last = headings[headings.length - 1].trim();
        await page.getByRole('searchbox', { name: label }).fill(last); // the last category's own name
        await expect(page.getByRole('heading', { level: 2, name: last })).toBeVisible();
        await expect(page.locator('[data-search-group]:visible')).not.toHaveCount(headings.length);
        // Every heading left on screen still has something under it
        for (const group of await page.locator('[data-search-group]:visible').all()) {
          await expect(group.locator('[data-search-item]:visible').first()).toBeVisible();
        }
      });
    }

    test.describe('without JavaScript', () => {
      test.use({ javaScriptEnabled: false });

      test('the full list shows and the search box does not', async ({ page }) => {
        await page.goto(path);
        await expect(page.getByRole('search')).toBeHidden();
        await expect(page.getByRole('button', { name: 'Clear search' })).toBeHidden();
        const total = await items(page).count();
        expect(total).toBeGreaterThan(0);
        await expect(visibleItems(page)).toHaveCount(total);
        if (groups) {
          const headings = await page.locator('[data-search-group] h2').count();
          await expect(page.locator('[data-search-group] h2:visible')).toHaveCount(headings);
        }
      });
    });
  });
}
