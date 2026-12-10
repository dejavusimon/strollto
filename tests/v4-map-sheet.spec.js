// V4 (10 Dec): the Map tab's sheet opens showing Start from a station and Strolls near me, and those two buttons
// stay fully above the tab bar on every phone size, including narrow ones where the labels wrap to two lines.
import { test, expect, devices } from '@playwright/test';

const sizes = [[320, 568], [360, 640], [372, 713], [375, 667], [390, 844], [430, 932]];
for (const [w, h] of sizes) {
  test(`map sheet buttons clear the tab bar at ${w}x${h}`, async ({ browser }) => {
    const ctx = await browser.newContext({ ...devices['iPhone 13'], viewport: { width: w, height: h } });
    const page = await ctx.newPage();
    await page.goto('/?view=phone'); await page.waitForTimeout(800);
    await page.getByRole('button', { name: /^Map$/ }).first().click(); await page.waitForTimeout(1200);
    const r = await page.evaluate(() => {
      const b = [...document.querySelectorAll('button')].filter((e) => /Start from a station|Strolls near me/.test(e.textContent));
      const nav = document.querySelector('nav.v2nav');
      const heading = [...document.querySelectorAll('h2')].find((e) => /Guided walks/.test(e.textContent));
      return { bottoms: b.map((e) => e.getBoundingClientRect().bottom), navTop: nav.getBoundingClientRect().top, headingTop: heading ? heading.getBoundingClientRect().top : null, n: b.length };
    });
    expect(r.n).toBe(2);
    for (const bt of r.bottoms) expect(bt).toBeLessThanOrEqual(r.navTop - 2);
    if (r.headingTop != null) expect(r.headingTop).toBeGreaterThanOrEqual(r.navTop - 1); // the list stays tucked away until the sheet is pulled up
    await ctx.close();
  });
}
// the drawn phone on a computer keeps the same rule
test('map sheet buttons clear the tab bar in the drawn phone', async ({ page }) => {
  await page.setViewportSize({ width: 740, height: 900 });
  await page.goto('/?view=phone'); await page.waitForTimeout(800);
  await page.getByRole('button', { name: /^Map$/ }).first().click(); await page.waitForTimeout(1200);
  const r = await page.evaluate(() => {
    const b = [...document.querySelectorAll('button')].filter((e) => /Start from a station|Strolls near me/.test(e.textContent));
    const nav = document.querySelector('nav.v2nav');
    return { bottoms: b.map((e) => e.getBoundingClientRect().bottom), navTop: nav.getBoundingClientRect().top };
  });
  for (const bt of r.bottoms) expect(bt).toBeLessThanOrEqual(r.navTop - 2);
});
