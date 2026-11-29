import { test, expect } from '@playwright/test';
// V3.5: flipping through Featured stops the auto-scroll; it starts again after about 3 seconds with no touch
test('phone Featured: auto-scroll pauses while flipping, then resumes after a short idle', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  await page.clock.install();
  await page.goto('./?view=phone'); await page.clock.runFor(800);
  const cur = () => page.evaluate(() => { const d = document.querySelectorAll('[data-dot]'); return Array.prototype.findIndex.call(d, x => x.getAttribute('data-on') === '1'); });
  expect(await cur()).toBe(0);
  // the person flips to the next photo
  await page.getByRole('button', { name: 'Next featured stroll' }).tap();
  const after = await cur(); expect(after).toBe(1);
  // 2.5 s later: still on that photo (paused)
  await page.clock.runFor(2500); expect(await cur()).toBe(1);
  // idle 3 s restarts the auto-scroll, which moves on 8 s later
  await page.clock.runFor(1000 + 7000); expect(await cur()).toBe(1);
  await page.clock.runFor(1500); expect(await cur()).toBe(2);
  await ctx.close();
});
