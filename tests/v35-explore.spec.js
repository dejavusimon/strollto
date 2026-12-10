import { test, expect } from '@playwright/test';

// V3.5 (Simon, 28 Nov): first opening greets, location is the tour's last step, and Explore follows the answer.
const phone = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true };
const card = (page) => page.locator('.v2tour-card');

test('first opening: the buddy offers a tour; Not now still asks for location; no means Featured and a part of town', async ({ browser }) => {
  const ctx = await browser.newContext(phone);
  const page = await ctx.newPage(); await page.goto('./?view=phone&greet=1'); await page.waitForTimeout(900);
  await expect(page.getByRole('heading', { name: 'Want to take a tour of this app?' })).toBeVisible();
  await card(page).getByRole('button', { name: 'Not now' }).click(); await page.waitForTimeout(500);
  await expect(page.getByRole('heading', { name: 'Find strolls near you?' })).toBeVisible();
  await expect(card(page)).not.toContainText('Step');                 // just this card, not mid-tour
  await expect(card(page).getByRole('button', { name: 'Back' })).toHaveCount(0);
  await card(page).getByRole('button', { name: 'Not now' }).click(); await page.waitForTimeout(500);
  await expect(card(page)).toHaveCount(0);
  // V4 (10 Dec): the tour ends by asking who walks with you (Moose preselected)
  await expect(page.getByRole('heading', { name: 'Pick your walk buddy' })).toBeVisible();
  await page.getByRole('button', { name: 'Walk with Moose', exact: true }).click(); await page.waitForTimeout(400);
  await expect(page.locator('#v2f-h')).toHaveText('Featured');
  // Featured comes first and is 10% taller (252 px)
  const h = await page.locator('.v2f-track > div').first().evaluate((el) => el.getBoundingClientRect().height);
  expect(Math.round(h)).toBe(252);
  // the first question asks for a part of the city; the chips for Pick your own are visible without scrolling
  await expect(page.getByRole('heading', { name: /Which part of Toronto/ })).toBeVisible();
  const chip = await page.locator('[aria-labelledby="v2q-0"]').getByRole('button', { name: 'Downtown', exact: true }).boundingBox();
  expect(chip.y + chip.height).toBeLessThan(844 - 90);
  // V3.5: areas are multi-select; Anywhere clears them and stays on its own
  const wq = page.locator('[aria-labelledby="v2q-0"]');
  await expect(page.locator('#v2q-0')).toContainText('Pick any');
  await wq.getByRole('button', { name: 'Downtown', exact: true }).click();
  await wq.getByRole('button', { name: 'Scarborough', exact: true }).click();
  await expect(wq.getByRole('button', { name: 'Downtown', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(wq.getByRole('button', { name: 'Scarborough', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await wq.getByRole('button', { name: 'Anywhere', exact: true }).click();
  await expect(wq.getByRole('button', { name: 'Anywhere', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(wq.getByRole('button', { name: 'Downtown', exact: true })).toHaveAttribute('aria-pressed', 'false');
  await expect(wq.getByRole('button', { name: 'Scarborough', exact: true })).toHaveAttribute('aria-pressed', 'false');
  await wq.getByRole('button', { name: 'Scarborough', exact: true }).click();
  await expect(wq.getByRole('button', { name: 'Anywhere', exact: true })).toHaveAttribute('aria-pressed', 'false');
  await page.getByRole('button', { name: /^Next$/ }).click(); await page.waitForTimeout(400);
  // What do you enjoy: A to Z, with Parks & green space
  const ints = await page.locator('[aria-labelledby="v2q-1"] button').allTextContents();
  expect(ints.map((t) => t.trim())).toEqual(['Art', 'Community', 'Food', 'History', 'Parks & green space']);
  await page.getByRole('button', { name: /^Next$/ }).click(); await page.waitForTimeout(400);
  await expect(page.getByRole('button', { name: /Under 1 hour.*About 3–4 km/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /1 to 2 hours.*About 5–10 km/ })).toBeVisible();
  await page.getByRole('button', { name: /^Next$/ }).click(); await page.waitForTimeout(400);
  await page.getByRole('button', { name: 'See my matches' }).click(); await page.waitForTimeout(900);
  // at most 5 matches; Scarborough puts Guildwood first; the name sits right under the tag
  const counts = await page.locator('.v2dk-count').allTextContents();
  expect(counts.length).toBe(5); expect(counts[0]).toBe('1 of 5');
  // the cards go round: back from 1 of 5 shows 5 of 5
  const topCount = () => page.$$eval('.v2dk', (els) => els.filter((e) => e.getAttribute('aria-hidden') === 'false').map((e) => e.querySelector('.v2dk-count').textContent).join());
  await page.getByRole('button', { name: 'Previous match' }).click(); await page.waitForTimeout(700);
  await expect.poll(topCount).toBe('5 of 5');
  await page.getByRole('button', { name: 'Next match' }).click(); await page.waitForTimeout(700);
  await expect.poll(topCount).toBe('1 of 5');
  await expect(page.locator('.v2dk').first().locator('.v2dk-title')).toContainText('Guildwood');
  const top = await page.locator('.v2dk').first().evaluate((c) => {
    const r = c.getBoundingClientRect(), t = c.querySelector('.v2dk-title').getBoundingClientRect(), tag = c.querySelector('.v2dk-best').getBoundingClientRect();
    return { titleFromTop: t.top - r.top, tagBottom: tag.bottom - r.top, size: getComputedStyle(c.querySelector('.v2dk-title')).fontSize, hook: getComputedStyle(c.querySelector('.v2dk-hook')).fontSize };
  });
  expect(top.titleFromTop).toBeGreaterThan(top.tagBottom); expect(top.titleFromTop).toBeLessThan(top.tagBottom + 60);
  expect(top.size).toBe('27.5px'); expect(top.hook).toBe('14.25px');
  await ctx.close();
});

test('sharing location: Featured walks near you, closest first, and Pick your own asks to start close', async ({ browser }) => {
  // Danforth Village, near Woodbine station
  const ctx = await browser.newContext(Object.assign({ permissions: ['geolocation'], geolocation: { latitude: 43.6865, longitude: -79.3125 } }, phone));
  const page = await ctx.newPage(); await page.goto('./?view=phone&greet=1'); await page.waitForTimeout(900);
  await card(page).getByRole('button', { name: 'Show me' }).click(); await page.waitForTimeout(500);
  for (let i = 0; i < 3; i++) { await card(page).getByRole('button', { name: /^Next$/ }).click(); await page.waitForTimeout(500); }
  await expect(page.getByRole('heading', { name: 'Find strolls near you?' })).toBeVisible();
  await card(page).getByRole('button', { name: 'Share my location' }).click(); await page.waitForTimeout(900);
  await expect(page.locator('#v2f-h')).toHaveText('Featured walks near you');
  await expect(page.locator('.v2tour-feat').getByText('Sample picks')).toHaveCount(0);
  await expect(page.locator('.v2f-track > div').first()).toContainText('from you');
  await expect(page.locator('.v2f-track > div').first()).toContainText('Danforth');
  await expect(page.getByRole('heading', { name: /Do you want to start close to you/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Yes, start near me' })).toBeVisible();
  // the greeting doesn't come back on the next opening
  await page.reload(); await page.waitForTimeout(900);
  await expect(card(page)).toHaveCount(0);
  await ctx.close();
});
