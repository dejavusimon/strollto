// V4: the stop's photo. Swipe sideways for the next or previous one; a tap opens the full-screen viewer; a stop with photos never says "Photo coming soon".
import { test, expect } from '@playwright/test';
const phone = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };
async function toStop(page, n) {
  await page.goto('./?s=bloorwest&from=switch'); await page.waitForTimeout(1000);
  await page.getByRole('button', { name: /Start stroll/ }).first().click(); await page.waitForTimeout(600);
  for (let i = 1; i < n; i++) {
    await page.getByRole('button', { name: /Walk to Stop/ }).first().click(); await page.waitForTimeout(300);
    const h = page.getByRole('button', { name: /I.m here/ }); if (await h.count()) { await h.first().click(); await page.waitForTimeout(300); }
  }
}
const idx = (page) => page.evaluate(() => Array.from(document.querySelectorAll('[aria-label="More photos of this stop"] button')).findIndex(x => x.getAttribute('aria-pressed') === 'true'));

test('Stop 8 shows its photos, not "Photo coming soon"', async ({ browser }) => {
  const ctx = await browser.newContext(phone); const page = await ctx.newPage();
  await toStop(page, 8);
  await expect(page.getByRole('heading', { name: 'Rachel Wilmhurst Artbox' })).toBeVisible();
  await expect(page.getByText('Photo coming soon')).toHaveCount(0);
  await expect(page.getByRole('group', { name: 'More photos of this stop' })).toBeVisible();
  await ctx.close();
});

test('Swipe sideways on the photo for the next and previous one; tap it for full screen', async ({ browser }) => {
  const ctx = await browser.newContext(phone); const page = await ctx.newPage();
  await toStop(page, 9);
  await expect(page.getByRole('heading', { name: 'Former Runnymede Theatre' })).toBeVisible();
  const hero = page.locator('.stop-hero'); const bb = await hero.boundingBox();
  const cdp = await ctx.newCDPSession(page);
  const swipe = async (x1, x2) => {
    const y = bb.y + bb.height / 2;
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x1, y }] });
    for (let k = 1; k <= 5; k++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x1 + (x2 - x1) * k / 5, y }] }); await page.waitForTimeout(20); }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await page.waitForTimeout(300);
  };
  expect(await idx(page)).toBe(0);
  await swipe(300, 120); expect(await idx(page)).toBe(1);
  await swipe(300, 120); expect(await idx(page)).toBe(2);
  await swipe(120, 300); expect(await idx(page)).toBe(1);
  await hero.tap(); await page.waitForTimeout(400);
  const dlg = page.getByRole('dialog', { name: /Photos of this stop/ }); await expect(dlg).toBeVisible();
  await expect(dlg.locator('.v2vw-count')).toHaveText('2 of 6');
  await page.getByRole('button', { name: 'Next photo' }).click(); await expect(dlg.locator('.v2vw-count')).toHaveText('3 of 6');
  await page.getByRole('button', { name: 'Close photos' }).click(); await expect(dlg).toHaveCount(0);
  expect(await idx(page)).toBe(2);   // the viewer hands its photo back to the strip
  // the clip opens in the viewer too, with its own controls
  await swipe(120, 300); await swipe(120, 300); expect(await idx(page)).toBe(0);
  await hero.tap(); await page.waitForTimeout(400);
  await expect(dlg).toBeVisible(); await expect(dlg.locator('.v2vw-count')).toHaveText('1 of 6');
  expect(await dlg.locator('video').count()).toBe(1); expect(await dlg.locator('video').evaluate(v => v.muted && v.loop)).toBe(true);
  await page.getByRole('button', { name: 'Close photos' }).click(); await expect(dlg).toHaveCount(0);
  await ctx.close();
});
