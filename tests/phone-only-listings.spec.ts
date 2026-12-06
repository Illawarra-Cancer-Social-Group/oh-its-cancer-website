/*
  Tests for listings with no website (AGENTS.md, sections 5 and 7):
  - a listing with a phone number but no web address shows its name as a plain
    heading (not a link) and its phone number as a tel: link
  - a listing with neither a web address nor a phone number stops the build

  Listings are read from src/content/listings/ when the tests run, so Erin can
  add and remove listings without breaking these tests.
*/
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';

const LISTINGS = join(process.cwd(), 'src', 'content', 'listings');
const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

const field = (text: string, key: string) =>
  text.match(new RegExp(`^${key}:\\s*"?(.*?)"?\\s*$`, 'm'))?.[1];

/** Published listings that have a phone number and no web address. */
function phoneOnlyListings() {
  return readdirSync(LISTINGS)
    .filter((file) => /\.ya?ml$/.test(file))
    .map((file) => readFileSync(join(LISTINGS, file), 'utf8'))
    .filter((text) => field(text, 'published') === 'true' && field(text, 'phone') && !field(text, 'url'))
    .map((text) => ({ name: field(text, 'name')!, phone: field(text, 'phone')! }));
}

test('a listing with no website shows a plain name and a tel: link', async ({ page }) => {
  const [listing] = phoneOnlyListings();
  test.skip(!listing, 'There are no phone-only listings right now.');

  await page.goto('/people/');
  const card = page.locator('article.listing-card', { has: page.getByRole('heading', { name: listing.name, exact: true }) });
  await expect(card).toHaveCount(1);

  // The name is a heading, not a link, and there is no external-site icon or text
  await expect(card.getByRole('heading', { name: listing.name, exact: true })).toBeVisible();
  await expect(card.getByRole('link', { name: listing.name })).toHaveCount(0);
  await expect(card.getByText('(external site)')).toHaveCount(0);

  // The phone number is a link with only digits (and +) in it
  const digits = listing.phone.replace(/[^0-9+]/g, '');
  const phoneLink = card.getByRole('link', { name: listing.phone });
  await expect(phoneLink).toHaveAttribute('href', `tel:${digits}`);
  const box = await phoneLink.boundingBox();
  expect(box!.height).toBeGreaterThanOrEqual(44);

  // Search still finds it
  await page.getByRole('searchbox', { name: 'Search people' }).fill(listing.name.toLowerCase().split(' ')[0]);
  await expect(card).toBeVisible();

  const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  expect(results.violations).toEqual([]);
});

test('a listing with neither a web address nor a phone number stops the build', () => {
  test.setTimeout(180_000);
  const fixture = join(LISTINGS, 'zz-test-no-url-no-phone.yml');
  const anyCategory = readdirSync(join(process.cwd(), 'src', 'content', 'categories'))[0].replace(/\.ya?ml$/, '');
  // Written, built and removed again, so nothing is left behind. The build goes to a
  // temporary folder, so it can't disturb the site the other tests are checking.
  writeFileSync(
    fixture,
    `name: "ZZ Test"\nsummary: "Test only"\ncategory: ${anyCategory}\npublished: true\nlastChecked: 2026-01-01\n`,
  );
  let output = '';
  let failed = false;
  try {
    execFileSync('npx', ['astro', 'build', '--outDir', join(process.cwd(), 'node_modules', '.cache', 'oic-bad-build')], {
      stdio: 'pipe',
      encoding: 'utf8',
    });
  } catch (error) {
    failed = true;
    const e = error as { stdout?: string; stderr?: string };
    output = `${e.stdout ?? ''}${e.stderr ?? ''}`;
  } finally {
    rmSync(fixture, { force: true });
  }
  expect(failed, 'The build should fail').toBe(true);
  expect(output).toContain('zz-test-no-url-no-phone');
  expect(output).toContain('needs a web address or a phone number');
});
