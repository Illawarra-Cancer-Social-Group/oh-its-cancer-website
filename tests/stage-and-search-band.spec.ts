/*
  Tests for the V3 stage and the sticky search band (AGENTS.md, section 6):
  - the stage layer is sticky on wide screens, and not on phones, short screens
    or with "reduce motion" turned on
  - after scrolling, the search box is still on screen, and a link reached with
    Tab is never hidden under the band
  - the home page hero loads the phone picture at 390px and the wide one at 1280px
*/
import { test, expect, type Page } from '@playwright/test';

const stagePosition = (page: Page) => page.locator('.stage').evaluate((el) => getComputedStyle(el).position);

test.describe('Stage', () => {
  for (const path of ['/products/', '/people/']) {
    test(`is sticky at 1280×800 on ${path}`, async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.goto(path);
      expect(await stagePosition(page)).toBe('sticky');
      // The images are decoration
      await expect(page.locator('.stage')).toHaveAttribute('aria-hidden', 'true');
      for (const img of await page.locator('.stage img').all()) {
        await expect(img).toHaveAttribute('alt', '');
      }
    });

    test(`scrolls with the page at 390×844 on ${path}`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(path);
      expect(await stagePosition(page)).not.toBe('sticky');
    });

    test(`scrolls with the page on a short screen (1280×500) on ${path}`, async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 500 });
      await page.goto(path);
      expect(await stagePosition(page)).not.toBe('sticky');
    });

    test(`scrolls with the page with reduced motion at 1280×800 on ${path}`, async ({ browser }) => {
      const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' });
      const page = await context.newPage();
      await page.goto(path);
      expect(await stagePosition(page)).not.toBe('sticky');
      await context.close();
    });
  }

  test('the sticky layer stays inside the panel and ends at its bottom edge', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/products/');
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    // The inside edge of the panel's border, because the stage sits inside the border
    const { stageBottom, panelBottom } = await page.evaluate(() => {
      const panel = document.querySelector('.page__panel')!;
      return {
        stageBottom: document.querySelector('.stage')!.getBoundingClientRect().bottom,
        panelBottom: panel.getBoundingClientRect().bottom - parseFloat(getComputedStyle(panel).borderBottomWidth),
      };
    });
    expect(Math.abs(stageBottom - panelBottom)).toBeLessThanOrEqual(2);
  });
});

test.describe('Sticky search band', () => {
  for (const [path, label] of [
    ['/products/', 'Search products'],
    ['/people/', 'Search people'],
    ['/blog/', 'Search articles'],
  ]) {
    test(`the search box is still on screen halfway down ${path}`, async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.goto(path);
      const input = page.getByRole('searchbox', { name: label });
      await expect(input).toBeVisible();
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight / 2));
      await expect(input).toBeInViewport({ ratio: 1 });
    });

    test(`the band is compact at 390×844 on ${path}`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(path);
      const box = await page.getByRole('search', { name: label }).boundingBox();
      expect(box!.height).toBeLessThanOrEqual(844 * 0.25);
    });

    test(`the band doesn't stick on a short screen on ${path}`, async ({ page }) => {
      await page.setViewportSize({ width: 640, height: 360 }); // 1280×720 at 200% zoom
      await page.goto(path);
      const position = await page.getByRole('search', { name: label }).evaluate((el) => getComputedStyle(el).position);
      expect(position).not.toBe('sticky');
    });
  }

  test('a card link reached with Tab is not covered by the band', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/products/');
    const band = page.getByRole('search', { name: 'Search products' });
    await page.getByRole('searchbox', { name: 'Search products' }).focus();
    // Tab through the first twelve links; each must sit below the bottom of the band
    for (let i = 0; i < 12; i++) {
      await page.keyboard.press('Tab');
      const { linkTop, bandBottom } = await page.evaluate(() => ({
        linkTop: document.activeElement!.getBoundingClientRect().top,
        bandBottom: document.querySelector('[data-search-box]')!.getBoundingClientRect().bottom,
      }));
      expect(linkTop, 'The focused link is hidden under the search band').toBeGreaterThanOrEqual(bandBottom - 1);
    }
    await expect(band).toBeVisible();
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
});
