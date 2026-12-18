/*
  Tests for Erin's December 2026 feedback:
  - no "PLACEHOLDER" wording anywhere on the site
  - a listing with no summary looks right
  - the blog is only in the menus when it has a published post
  - the Connect page links to the Facebook group, not Instagram

  Never weaken, skip or delete these tests to make them pass (AGENTS.md, rule 2).
*/
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { getBuiltPages, DIST, FIXTURE_SITE } from './pages';

const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

for (const { path, file } of getBuiltPages()) {
  test(`no "PLACEHOLDER" wording on ${path}`, () => {
    expect(readFileSync(join(DIST, file), 'utf8')).not.toContain('PLACEHOLDER');
  });
}

test.describe('With one blog post and a listing with no summary', () => {
  test.use({ baseURL: FIXTURE_SITE });

  test('a listing with no summary shows only its name, with no gap', async ({ page }) => {
    await page.goto('/products/');
    const card = page.locator('article.listing-card', { has: page.getByRole('heading', { name: 'ZZ Test Listing' }) });
    await expect(card).toBeVisible();
    await expect(card.locator('> *')).toHaveCount(1);
    await expect(card).not.toContainText('undefined');
    const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
    expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
  });

  test('the blog is in the header and footer menus', async ({ page }) => {
    await page.goto('/');
    for (const name of ['Main', 'Footer']) {
      await expect(page.getByRole('navigation', { name }).locator('a[href="/stories/"]')).toBeVisible();
    }
  });

  for (const path of ['/stories/', '/stories/zz-test-post/']) {
    test(`${path} has one h1 and no WCAG 2.2 AA violations`, async ({ page }) => {
      expect((await page.goto(path))?.status()).toBe(200);
      await expect(page.locator('h1')).toHaveCount(1);
      const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
      expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
    });
  }
});

test('the blog is in the menus only if it has a published post', async ({ page }) => {
  const hasPosts = getBuiltPages().some(({ path }) => /^\/stories\/.+/.test(path));
  await page.goto('/');
  for (const name of ['Main', 'Footer']) {
    await expect(page.getByRole('navigation', { name }).locator('a[href="/stories/"]')).toHaveCount(hasPosts ? 1 : 0);
  }
  // The blog page is there whenever it's published in the CMS
  const published = /^published:\s*true/m.test(readFileSync('src/content/pages/blog.yml', 'utf8'));
  expect((await page.goto('/stories/'))?.status()).toBe(published ? 200 : 404);
});

test('the Connect page links to the Facebook group and not Instagram', async ({ page }) => {
  await page.goto('/connect/');
  const link = page.getByRole('link', { name: 'Join our Facebook group (external site)' });
  await expect(link).toBeVisible();
  await expect(link).toHaveAttribute('href', 'https://www.facebook.com/groups/454271693984348');
  await expect(page.getByRole('link', { name: 'Send email' })).toHaveAttribute('href', /^mailto:/);
  expect((await page.content()).toLowerCase()).not.toContain('instagram');
});
