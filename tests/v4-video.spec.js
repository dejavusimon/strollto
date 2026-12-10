// V4: the team's short clips (STOP_VIDEOS). Option 1: first tile of the photo strip, plays muted in the hero slot.
// Option 3: the next stop's clip loops silently behind the buddy, standing in for the live camera.
import { test, expect } from '@playwright/test';
const phone = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };
async function toStop5(page) {
  await page.goto('./?s=bloorwest&from=switch'); await page.waitForTimeout(1000);
  await page.getByRole('button', { name: /Start stroll/ }).first().click(); await page.waitForTimeout(600);
  for (let i = 0; i < 4; i++) {
    await page.getByRole('button', { name: /Walk to Stop/ }).first().click(); await page.waitForTimeout(400);
    const h = page.getByRole('button', { name: /I.m here/ }); if (await h.count()) { await h.first().click(); await page.waitForTimeout(400); }
  }
  await expect(page.getByRole('heading', { name: 'Fire Station 424' })).toBeVisible();
}
const vid = (page) => page.evaluate(() => { const v = document.querySelector('video'); return v && { src: (v.getAttribute('src') || '').split('/').pop(), paused: v.paused, muted: v.muted, loop: v.loop }; });

test('The clip is the first tile and plays muted in the hero; sound and photos are a tap away', async ({ browser }) => {
  const ctx = await browser.newContext(phone); const page = await ctx.newPage();
  await toStop5(page); await page.waitForTimeout(800);
  let v = await vid(page); expect(v.src).toMatch(/\.mp4$/); expect(v.muted).toBe(true);
  await expect(page.getByRole('button', { name: /^Play the video, 1 of 3/ })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByText(/^Video: .*\(1 of 3\)/)).toBeVisible();
  await page.getByRole('button', { name: 'Turn the clip’s sound on' }).click();
  expect((await vid(page)).muted).toBe(false);
  await page.getByRole('button', { name: /^Show photo 2 of 3/ }).click();
  expect(await vid(page)).toBeNull();   // a photo again
  await page.getByRole('button', { name: /^Play the video, 1 of 3/ }).click();
  expect((await vid(page)).src).toMatch(/\.mp4$/);
  // chips stay on the hero, above the thumbnail strip
  const chip = await page.getByRole('button', { name: /Turn the clip’s sound/ }).boundingBox();
  const strip = await page.getByRole('group', { name: 'More photos of this stop' }).boundingBox();
  expect(chip.y + chip.height).toBeLessThanOrEqual(strip.y + 1);
  await ctx.close();
});

test('Reduced motion: the poster and a play button instead of autoplay', async ({ browser }) => {
  const ctx = await browser.newContext({ ...phone, reducedMotion: 'reduce' }); const page = await ctx.newPage();
  await toStop5(page); await page.waitForTimeout(500);
  await expect(page.getByRole('button', { name: /^Play the clip/ })).toBeVisible();
  expect(await page.evaluate(() => { const v = document.querySelector('video'); return v.getAttribute('src'); })).toBeNull();
  await page.getByRole('button', { name: /^Play the clip/ }).click(); await page.waitForTimeout(500);
  expect((await vid(page)).src).toMatch(/\.mp4$/);
  await ctx.close();
});

test('Behind the buddy the stop’s own clip loops silently with no player chrome', async ({ browser }) => {
  const ctx = await browser.newContext(phone); const page = await ctx.newPage();
  await toStop5(page);
  await page.getByRole('button', { name: /^Pick a walk buddy/ }).first().click(); await page.waitForTimeout(400);
  await page.getByRole('button', { name: 'Walk with Moose', exact: true }).click(); await page.waitForTimeout(600);
  await page.getByRole('button', { name: /^Show me Moose/ }).click(); await page.waitForTimeout(1200);
  const v = await vid(page); expect(v.src).toMatch(/bloorwest-05-IMG_3565\.mp4$/); expect(v.muted).toBe(true); expect(v.loop).toBe(true);
  await expect(page.getByRole('button', { name: /Turn the clip’s sound/ })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Back to map' })).toBeVisible();
  await ctx.close();
});
