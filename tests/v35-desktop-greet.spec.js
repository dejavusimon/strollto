import { test, expect } from '@playwright/test';

// V3.5 (Simon, 28 Nov): no prototype bar on computers; the website and the drawn phone greet once like the phone app;
// Show the tour again, the Website / Phone switch and Start over are small links at the bottom of You and Me.
test('website: no prototype bar, greets once, You has the testing links', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('./?view=computer&greet=1'); await page.waitForTimeout(1500);
  await expect(page.locator('.pg-bar')).toBeHidden();
  await expect(page.getByRole('heading', { name: 'Want to take a tour of this app?' })).toBeVisible();
  await page.screenshot({ path: '/tmp/shots/web-greet.png' });
  await page.getByRole('button', { name: 'Not now' }).click(); await page.waitForTimeout(400);
  await page.goto('./?view=computer&greet=1'); await page.waitForTimeout(1500);
  await expect(page.getByRole('heading', { name: 'Want to take a tour of this app?' })).toHaveCount(0);   // only once
  await page.getByRole('button', { name: /^Me:/ }).first().click(); await page.waitForTimeout(800);
  const links = page.getByRole('group', { name: 'For testing' });
  await expect(links).toContainText('Show the tour again');
  await expect(links).toContainText('See the phone app');
  await expect(links).toContainText('Start over (for testing)');
  await links.getByRole('button', { name: 'Show the tour again' }).click(); await page.waitForTimeout(800); await page.screenshot({ path: '/tmp/shots/web-replay.png' });
  await expect(page.getByRole('heading', { name: 'Want to take a tour of this app?' })).toBeVisible();
});

test('drawn phone on a computer: greets on first opening; Me switches back to the website', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('./?view=phone&greet=1'); await page.waitForTimeout(1500);
  await expect(page.locator('.pg-bar')).toBeHidden();
  await expect(page.getByRole('heading', { name: 'Want to take a tour of this app?' })).toBeVisible();
  await page.screenshot({ path: '/tmp/shots/phone-greet.png' });
  await page.locator('.v2tour-card').getByRole('button', { name: 'Not now' }).click(); await page.waitForTimeout(500);
  const nn = page.locator('.v2tour-card').getByRole('button', { name: 'Not now' }); if (await nn.count()) { await nn.click(); await page.waitForTimeout(400); }
  const pick = page.getByRole('button', { name: 'Walk with Moose', exact: true }); if (await pick.count()) { await pick.click(); await page.waitForTimeout(400); } // V4: the buddy picker ends the tour
  await page.locator('.v2nav').getByRole('button', { name: 'Me' }).click(); await page.waitForTimeout(800);
  await page.getByRole('button', { name: 'See the website' }).click(); await page.waitForTimeout(1500);
  await expect(page).toHaveURL(/view=computer/);
});

test('website tour: hello, Map, Me, then it asks for location', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('./?view=computer&greet=1'); await page.waitForTimeout(1500);
  await page.getByRole('button', { name: 'Show me' }).click(); await page.waitForTimeout(500);
  await expect(page.getByRole('heading', { name: 'Map', exact: true })).toBeVisible();
  await expect(page.locator('.tour-nav > button:nth-of-type(2).tour-on')).toHaveCount(1);
  await page.locator('.tour-bubble').getByRole('button', { name: 'Next' }).click(); await page.waitForTimeout(500);
  await expect(page.getByRole('heading', { name: 'Me', exact: true })).toBeVisible();
  await expect(page.locator('.wyou.tour-on')).toHaveCount(1);
  await page.locator('.tour-bubble').getByRole('button', { name: 'Next' }).click(); await page.waitForTimeout(500);
  await expect(page.getByRole('heading', { name: 'Find strolls near you?' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Share my location' })).toBeVisible();
  await page.screenshot({ path: '/tmp/shots/web-loc.png' });
  await page.locator('.tour-bubble').getByRole('button', { name: 'Not now' }).click(); await page.waitForTimeout(400);
  await expect(page.getByRole('heading', { name: 'Find strolls near you?' })).toHaveCount(0);
});
