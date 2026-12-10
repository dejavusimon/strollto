// V4 audio guide (placeholder voice): Listen on a Bloor West stop, the buddy in the corner while it talks, Pause and Stop.
// The phone's speech is replaced by a fake that "speaks" each chunk in 3 s, so the test needs no real voice.
import { test, expect } from '@playwright/test';
const phone = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true };
const FAKE = () => {
  const said = []; window.__said = said;
  function U(t) { this.text = t; }
  Object.defineProperty(window, 'SpeechSynthesisUtterance', { value: U, configurable: true });
  let timer = null;
  const fake = {
    getVoices: () => [{ name: 'Samantha', lang: 'en-US' }],
    speak(u) { said.push(u.text); timer = setTimeout(() => u.onend && u.onend(), 3000); },
    cancel() { clearTimeout(timer); }
  };
  Object.defineProperty(window, 'speechSynthesis', { value: fake, configurable: true });
};
test('Bloor West stop: Listen reads the story, the buddy talks in the corner, Pause and Stop work', async ({ browser }) => {
  const ctx = await browser.newContext(phone);
  const page = await ctx.newPage(); await page.addInitScript(FAKE);
  await page.goto('./?s=bloorwest&from=switch'); await page.waitForTimeout(1000);
  await page.getByRole('button', { name: /Start stroll/ }).first().click(); await page.waitForTimeout(600);
  const listen = page.getByRole('button', { name: /^Listen to the story of/ });
  await expect(listen).toBeVisible();
  await listen.click(); await page.waitForTimeout(300);
  // V4 (10 Dec): the first Listen asks who walks with you first (Moose preselected), then the story starts
  await expect(page.getByRole('heading', { name: 'Pick your walk buddy' })).toBeVisible();
  await page.getByRole('button', { name: 'Walk with Moose', exact: true }).click(); await page.waitForTimeout(400);
  expect((await page.evaluate(() => window.__said))[0]).toMatch(/^Stop 1 of 10\. Runnymede Collegiate Institute\./);
  await expect(page.getByRole('group', { name: /Moose is reading Stop 1/ })).toBeVisible();
  // automated tests run with the buddy off, so the corner shows the controls without the buddy's face
  await expect(page.locator('.say-bob')).toHaveCount(0);
  await page.getByRole('button', { name: /^Pause the story of Stop 1/ }).click();
  await expect(page.getByRole('group', { name: /Story paused, Stop 1/ })).toBeVisible();
  await page.getByRole('button', { name: /^Resume the story of Stop 1/ }).click();
  // walking on to the next stop keeps the story going, with the buddy still in the corner
  await page.getByRole('button', { name: /Walk to Stop 2/ }).first().click(); await page.waitForTimeout(600);
  await expect(page.getByRole('group', { name: /Moose is reading Stop 1/ })).toBeVisible();
  await page.getByRole('button', { name: 'Stop the story' }).click();
  await expect(page.getByRole('group', { name: /Stop 1/ })).toHaveCount(0);
  await ctx.close();
});
test('The Danforth has Listen too; other strolls have no Listen button yet', async ({ browser }) => {
  const ctx = await browser.newContext(phone);
  const page = await ctx.newPage(); await page.addInitScript(FAKE);
  await page.goto('./?s=danforth&from=switch'); await page.waitForTimeout(1000);
  await page.getByRole('button', { name: /Start stroll/ }).first().click(); await page.waitForTimeout(600);
  await expect(page.getByRole('button', { name: /^Listen to the story of/ })).toBeVisible();
  await page.goto('./?s=guildwood&from=switch'); await page.waitForTimeout(1000);
  await page.getByRole('button', { name: /Start stroll/ }).first().click(); await page.waitForTimeout(600);
  await expect(page.getByRole('button', { name: /^Listen to the story of/ })).toHaveCount(0);
  await ctx.close();
});
