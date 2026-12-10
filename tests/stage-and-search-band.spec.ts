/*
  Tests for the theatre rigging, the search box and the home page hero
  (AGENTS.md, section 6):
  - the rigging is only at the top of the Products and People panels, and it
    scrolls with the page at every size
  - the search box sits in the empty space inside the rigging picture, touching
    none of the artwork, and scrolls away with the page
  - the warm white panel sits behind every listing card
  - the home page hero loads the phone picture at 390px and the wide one at 1280px
  - the explosion screen in the hero is never cut off or covered

  Never weaken, skip or delete these tests to make them pass (AGENTS.md, rule 2).
*/
import { test, expect, type Page } from '@playwright/test';
import { FIXTURE_SITE } from './pages';

const WIDTHS = [320, 360, 390, 430, 640, 768, 960, 1280, 1920, 2560];

test.describe('Stage rigging', () => {
  for (const path of ['/products/', '/people/']) {
    test(`is one picture at the top of the panel that scrolls with the page on ${path}`, async ({ page }) => {
      for (const width of WIDTHS) {
        await page.setViewportSize({ width, height: 800 });
        await page.goto(path);
        expect(await page.locator('.stage').evaluate((el) => getComputedStyle(el).position)).toBe('absolute');
        // Only the ceiling, and it's decoration
        await expect(page.locator('.stage')).toHaveAttribute('aria-hidden', 'true');
        await expect(page.locator('.stage img')).toHaveCount(1);
        await expect(page.locator('.stage img')).toHaveAttribute('alt', '');

        // It moves exactly as far as the page does
        const top = () => page.locator('.stage__ceiling').evaluate((el) => el.getBoundingClientRect().top);
        const before = await top();
        const scrolled = await page.evaluate(() => (window.scrollTo(0, 300), window.scrollY));
        expect(before - (await top())).toBeCloseTo(scrolled, 0);
      }
    });

    test(`the search sits in the empty space in the rigging on ${path}`, async ({ page }) => {
      for (const width of WIDTHS) {
        await page.setViewportSize({ width, height: 800 });
        await page.goto(path);
        const { search, rigging, content } = await page.evaluate(() => {
          const rect = (selector: string) => document.querySelector(selector)!.getBoundingClientRect().toJSON();
          return { search: rect('[data-search-box]'), rigging: rect('.stage__ceiling'), content: rect('[data-search]') };
        });
        // The empty space in the 1881 x 729 picture: below y 430, between x 292 and x 1657
        const scale = rigging.width / 1881;
        const space = { top: rigging.top + 430 * scale, left: rigging.left + 292 * scale, right: rigging.left + 1657 * scale };
        expect(search.top, `Search is over the lights at ${width}px`).toBeGreaterThanOrEqual(space.top - 1);
        expect(search.left, `Search is over the sandbags at ${width}px`).toBeGreaterThanOrEqual(space.left - 1);
        expect(search.right, `Search is over the pulley at ${width}px`).toBeLessThanOrEqual(space.right + 1);
        expect(search.width, `Search is wider than 46rem at ${width}px`).toBeLessThanOrEqual(46 * 16 + 1);
        // Phones: the space is at least 7rem tall, and the search is as wide as the content
        expect((729 - 430) * scale).toBeGreaterThanOrEqual(7 * 16);
        if (width < 640) expect(search.width).toBeCloseTo(content.width, 0);
        // Nothing solid behind it
        const background = await page.locator('[data-search-box]').evaluate((el) => getComputedStyle(el).backgroundColor);
        expect(background).toBe('rgba(0, 0, 0, 0)');
      }
    });

    test(`the warm white panel holds every listing card on ${path}`, async ({ page }) => {
      for (const width of WIDTHS) {
        await page.setViewportSize({ width, height: 800 });
        await page.goto(path);
        const { colour, outside } = await page.evaluate(() => {
          const panel = document.querySelector('.page__panel')!;
          const box = panel.getBoundingClientRect();
          const outside = [...document.querySelectorAll('.listing-card')].filter((card) => {
            const c = card.getBoundingClientRect();
            return c.left < box.left || c.right > box.right || c.top < box.top || c.bottom > box.bottom;
          });
          return { colour: getComputedStyle(panel).backgroundColor, outside: outside.length };
        });
        expect(colour, 'The panel should be warm white').toBe('rgb(248, 244, 237)');
        expect(outside, `Cards outside the panel at ${width}px`).toBe(0);
      }
    });
  }
});

test.describe('Search box scrolls with the page', () => {
  for (const [path, label] of [
    ['/products/', 'Search products'],
    ['/people/', 'Search people'],
    // The copy of the site with a pretend post in it, so this works when the real blog is empty
    [`${FIXTURE_SITE}/blog/`, 'Search articles'],
  ]) {
    test(`it scrolls away on ${path}`, async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.goto(path);
      const search = page.getByRole('search', { name: label });
      await expect(search).toBeVisible();
      expect(await search.evaluate((el) => getComputedStyle(el).position)).toBe('static');
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
      await expect(search).not.toBeInViewport();
    });

    test(`it's compact at 390×844 on ${path}`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(path);
      const box = await page.getByRole('search', { name: label }).boundingBox();
      expect(box!.height).toBeLessThanOrEqual(844 * 0.25);
    });
  }

  test('a card link reached with Tab is fully on screen', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/products/');
    await page.getByRole('searchbox', { name: 'Search products' }).focus();
    for (let i = 0; i < 12; i++) {
      await page.keyboard.press('Tab');
      await expect(page.locator(':focus')).toBeInViewport({ ratio: 1 });
    }
  });
});

test.describe('Home hero picture', () => {
  const currentSrc = async (page: Page) => {
    await page.goto('/');
    return page.locator('.hero__background').evaluate((img: HTMLImageElement) => img.currentSrc);
  };

  test('loads the phone picture at 390px wide', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    expect(await currentSrc(page)).toContain('hero-bg-mobile');
  });

  test('loads the wide picture at 1280px wide', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    expect(await currentSrc(page)).toContain('hero-bg-desktop');
  });

  test('the explosion screen is never cut off, or covered by the sign or the woman', async ({ page }) => {
    for (const width of [320, 390, 640, 960, 1280, 1920, 2560]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto('/');
      const { bg, sign, woman, menu } = await page.evaluate(() => {
        const rect = (selector: string) => document.querySelector(selector)!.getBoundingClientRect().toJSON();
        return { bg: rect('.hero__background'), sign: rect('.hero__sign'), woman: rect('.hero__woman'), menu: rect('.site-nav__list') };
      });
      // Where the screen sits in each picture, as a share of the picture's width (and up from its bottom)
      const at = width < 768 ? { l: 0.266, r: 0.424, t: 0.239, b: 0.151 } : { l: 0.506, r: 0.676, t: 0.252, b: 0.157 };
      const screen = {
        left: bg.left + at.l * bg.width,
        right: bg.left + at.r * bg.width,
        top: bg.bottom - at.t * bg.width,
        bottom: bg.bottom - at.b * bg.width,
      };
      expect(screen.left, `Screen cut off on the left at ${width}px`).toBeGreaterThanOrEqual(0);
      expect(screen.right, `Screen cut off on the right at ${width}px`).toBeLessThanOrEqual(width);
      expect(screen.top, `Screen is under the menu at ${width}px`).toBeGreaterThanOrEqual(menu.bottom);
      expect(screen.bottom, `The woman covers the screen at ${width}px`).toBeLessThanOrEqual(woman.top + 0.005 * woman.height);
      // Phones: the sign's artwork starts 2.9% down its picture. Wider: it ends 93.8% across.
      if (width < 768) expect(screen.bottom, `The sign covers the screen at ${width}px`).toBeLessThanOrEqual(sign.top + 0.03 * sign.height);
      else expect(screen.left, `The sign covers the screen at ${width}px`).toBeGreaterThanOrEqual(sign.left + 0.938 * sign.width);
      // The woman is never cut off at the sides
      expect(woman.right, `The woman is cut off at ${width}px`).toBeLessThanOrEqual(width + 0.07 * woman.width);
    }
  });
});
