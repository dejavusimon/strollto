// V4: the team's recorded stop stories (SAY_CLIPS) play instead of the phone voice where one exists.
import { test, expect } from '@playwright/test';
const phone = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };
const FAKE = () => {
  window.__said = [];
  const fake = { speak(u) { window.__said.push(u.text); setTimeout(() => u.onend && u.onend(), 50); }, cancel() {}, getVoices() { return []; } };
  Object.defineProperty(window, 'speechSynthesis', { value: fake, configurable: true });
  const A = window.Audio; window.__aud = []; window.Audio = function (s) { const a = new A(s); window.__aud.push(a); return a; };
};
test('Stop 5 of Bloor West plays the team recording instead of the phone voice', async ({ browser }) => {
  const ctx = await browser.newContext(phone);
  const page = await ctx.newPage(); await page.addInitScript(FAKE);
  await page.goto('./?s=bloorwest&from=switch'); await page.waitForTimeout(1000);
  await page.getByRole('button', { name: /Start stroll/ }).first().click(); await page.waitForTimeout(600);
  for (let i = 0; i < 4; i++) {
    await page.getByRole('button', { name: /Walk to Stop/ }).first().click(); await page.waitForTimeout(400);
    const h = page.getByRole('button', { name: /I.m here/ }); if (await h.count()) { await h.first().click(); await page.waitForTimeout(400); }
  }
  await expect(page.getByRole('heading', { name: 'Fire Station 424' })).toBeVisible();
  await page.getByRole('button', { name: /^Listen to the story of/ }).first().click(); await page.waitForTimeout(300);
  const pick = page.getByRole('button', { name: 'Walk with Moose', exact: true }); if (await pick.count()) { await pick.click(); }
  await page.waitForTimeout(800);
  expect(await page.evaluate(() => window.__aud.length && window.__aud[0].src)).toMatch(/bloorwest-05-fire-station-424\.mp3$/);
  expect(await page.evaluate(() => window.__said.length)).toBe(0);   // no phone voice for this stop
  await expect(page.getByRole('group', { name: /Team recording playing, Stop 5/ })).toBeVisible();
  await page.getByRole('button', { name: 'Stop the story' }).click();
  expect(await page.evaluate(() => window.__aud[0].paused)).toBe(true);
  await ctx.close();
});
