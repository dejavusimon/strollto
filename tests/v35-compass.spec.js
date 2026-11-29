import { test, expect } from '@playwright/test';

// V3.5 (29 Nov): the map's "you" dot shows which way the phone faces, once location is shared. Without a compass: no beam.
test('compass: hidden until the phone reports a heading, then the beam turns with it', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  await page.goto('./?s=danforth&from=switch'); await page.waitForTimeout(1000);
  await page.getByRole('button', { name: /Start stroll/ }).first().click(); await page.waitForTimeout(500);
  await page.getByRole('button', { name: /^Walk to Stop \d+$/ }).first().click(); await page.waitForTimeout(600);
  const beam = page.locator('.st-me-beam').first();
  expect(await page.locator('.st-me-beam').evaluateAll((els) => els.every((e) => e.getBoundingClientRect().width === 0))).toBe(true);
  await page.evaluate(() => { window.__strolltoCompass(); window.dispatchEvent(new DeviceOrientationEvent('deviceorientationabsolute', { alpha: 90, beta: 0, gamma: 0, absolute: true })); });
  await page.waitForTimeout(200);
  expect(await page.evaluate(() => document.documentElement.dataset.heading)).toBe('1');
  expect(await page.locator('.st-me-beam').evaluateAll((els) => els.some((e) => e.getBoundingClientRect().width > 0))).toBe(true);
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--st-heading').trim())).toBe('270deg');
  await ctx.close();
});

test('walking map: Back to the route also asks for the real location and moves the dot there', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, geolocation: { latitude: 43.6862, longitude: -79.3007 }, permissions: ['geolocation'] });
  const page = await ctx.newPage();
  await page.goto('./?s=danforth&from=switch'); await page.waitForTimeout(1000);
  await page.getByRole('button', { name: /Start stroll/ }).first().click(); await page.waitForTimeout(500);
  await page.getByRole('button', { name: /^Walk to Stop \d+$/ }).first().click(); await page.waitForTimeout(800);
  const dot = () => page.locator('.rmap-box circle.st-me').first().evaluate((c) => [Number(c.getAttribute('cx')).toFixed(1), Number(c.getAttribute('cy')).toFixed(1)].join(','));
  const before = await dot();
  // drag the map so "Back to the route" shows, then tap it
  const box = await page.locator('.rmap-box').boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 - 80, box.y + box.height / 2 - 60, { steps: 6 }); await page.mouse.up(); await page.waitForTimeout(400);
  await page.getByRole('button', { name: 'Back to the route' }).click(); await page.waitForTimeout(1200);
  expect(await dot()).not.toBe(before);
  await ctx.close();
});
