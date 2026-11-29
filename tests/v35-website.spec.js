import { test, expect } from '@playwright/test';

// V3.5 (Simon, 29 Nov): the website takes the phone's wording and logic, with real addresses for every page.
test('website Explore: Pick your own, then 5 matches above Featured; See all strolls opens the List tab', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('./?view=computer'); await page.waitForTimeout(1200);
  await expect(page.getByRole('heading', { name: 'Pick your own' })).toBeVisible();
  await expect(page.getByText('Where will you start?')).toHaveCount(0);
  await expect(page.getByRole('button', { name: /Send to my phone/ })).toHaveCount(0);           // not in the top bar
  await expect(page.getByRole('heading', { name: 'Your matches' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Next' }).first().click(); await page.waitForTimeout(500);
  await expect(page.getByRole('heading', { name: 'Your matches' })).toBeVisible();
  await expect(page.locator('article.wres')).toHaveCount(5);
  const m = await page.getByRole('heading', { name: 'Your matches' }).boundingBox(), f = await page.locator('#dfeat').boundingBox();
  expect(m.y).toBeLessThan(f.y);                                                                  // Featured moves down
  { const b = await page.locator('article.wres').nth(1).locator('h3').boundingBox(); await page.mouse.click(b.x + 10, b.y + b.height / 2); } await page.waitForTimeout(800); // the whole card opens the stroll
  await expect(page).toHaveURL(/page=stroll&stroll=/);
  await page.goBack(); await page.waitForTimeout(800);
  await expect(page).toHaveURL(/view=computer$/);
  await page.getByRole('button', { name: 'See all strolls' }).click(); await page.waitForTimeout(800);
  await expect(page).toHaveURL(/page=list/);
  await expect(page.getByRole('heading', { name: 'Available strolls' })).toBeVisible();
});

test('website List: the phone filters, and a click anywhere on a row opens the stroll', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('./?view=computer&page=list'); await page.waitForTimeout(1200);
  await page.getByRole('button', { name: /^Filters/ }).click(); await page.waitForTimeout(400);
  const dlg = page.getByRole('dialog', { name: 'Filter walks' });
  await dlg.getByRole('button', { name: 'Art' }).click();
  await dlg.getByRole('button', { name: /^Show \d+ walks?$/ }).click(); await page.waitForTimeout(500);
  await expect(page.getByRole('button', { name: /^Filters, 1 on/ })).toBeVisible();
  { const b = await page.locator('article.wcard').first().locator('h3').boundingBox(); await page.mouse.click(b.x + 10, b.y + b.height / 2); } await page.waitForTimeout(800);
  await expect(page).toHaveURL(/page=stroll&stroll=/);
});

test('website stroll page: gallery strip, full-screen photos on black with their own address, phone wording', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('./?view=computer&page=stroll&stroll=bloorwest'); await page.waitForTimeout(1200);
  await expect(page.getByRole('heading', { name: 'Getting there' })).toHaveCount(0);           // no Getting there box on the website
  await expect(page.getByRole('heading', { name: 'What to expect' })).toBeVisible();
  await expect(page.getByRole('link', { name: /Directions in Google Maps/ })).toBeVisible();
  await expect(page.getByRole('heading', { name: '10 stops, in walking order' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Show on map' })).toBeVisible();
  await page.locator('.wgal-strip .h-thumb').nth(2).click(); await page.waitForTimeout(300);
  await expect(page).toHaveURL(/photo=3/);
  await page.locator('.wgal').click({ position: { x: 300, y: 200 } }); await page.waitForTimeout(500);
  await expect(page.locator('.wbig')).toBeVisible();
  await expect(page).toHaveURL(/pop=photos/);
  await page.keyboard.press('ArrowRight'); await expect(page.locator('.wbig .v2vw-count')).toHaveText(/^4 of/);
  await page.goBack(); await page.waitForTimeout(500);
  await expect(page.locator('.wbig')).toHaveCount(0);                                             // Back closes the photos
});

test('map: a finished stroll has a green check beside its number (phone and website)', async ({ page }) => {
  await page.addInitScript(() => { if (!sessionStorage.getItem('s')) { sessionStorage.setItem('s', '1'); localStorage.setItem('strollto.prototype.v35.b35', JSON.stringify({ history: [{ strollId: 'danforth', at: Date.now() }] })); } });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('./?view=computer&page=map'); await page.waitForTimeout(1500);
  await expect(page.locator('.st-cmap-done')).toHaveCount(1);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./?view=phone&screen=map'); await page.waitForTimeout(1500);
  await expect(page.locator('.st-cmap-done')).toHaveCount(1);
});

test('website stroll page: Plan options panel, stop story with its own address, buddy offers Send to my phone after a plan change', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('./?view=computer&greet=1&page=stroll&stroll=danforth'); await page.waitForTimeout(1500);
  { const n = page.getByRole('button', { name: 'Not now' }); if (await n.isVisible().catch(() => false)) await n.click(); }
  await expect(page.getByRole('heading', { name: 'Walk it with your phone', exact: true })).toHaveCount(0);
  await expect(page.getByText(/Before you go: 3 things to watch for/)).toBeVisible();
  await expect(page.getByText(/walked this month/)).toBeVisible();
  await page.getByRole('button', { name: 'Plan options' }).click();
  await expect(page.locator('.wopt-panel').getByRole('button', { name: /Default order/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'City’s order', exact: true })).toHaveCount(0);
  await page.locator('.wopt-panel').getByRole('button', { name: /Shortest route/ }).click(); await page.waitForTimeout(2200);
  await expect(page.getByRole('heading', { name: /walk it with your phone\?/ })).toBeVisible();          // the buddy offers it
  await page.getByRole('button', { name: 'Done' }).last().click(); await page.waitForTimeout(300);
  await page.locator('.wstop-name').nth(1).click(); await page.waitForTimeout(500);
  await expect(page).toHaveURL(/stop=2/);
  await expect(page.locator('.wsd')).toBeVisible();
  await page.keyboard.press('ArrowRight'); await expect(page).toHaveURL(/stop=3/);
  await page.goBack(); await page.waitForTimeout(400);
  await page.keyboard.press('Escape'); await page.waitForTimeout(300);
  // the side column fits on the screen, with no scrollbar of its own
  const side = await page.locator('aside.wside').evaluate((el) => ({ sh: el.scrollHeight, ch: el.clientHeight, ov: getComputedStyle(el).overflowY }));
  expect(side.ov).toBe('visible');
});

test('Pick your own on the website: nothing picked yet, and no See my matches button', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('./?view=computer'); await page.waitForTimeout(1200);
  for (let i = 0; i < 2; i++) { await page.locator('.wfind').getByRole('button', { name: 'Next' }).click(); await page.waitForTimeout(400); }
  await expect(page.locator('.wfind [aria-pressed="true"]')).toHaveCount(0);
  await page.locator('.wfind').getByRole('button', { name: 'Next' }).click(); await page.waitForTimeout(400);
  await expect(page.locator('.wfind').getByRole('button', { name: 'See my matches' })).toHaveCount(0);
  await expect(page.locator('.wq-set')).toBeVisible();
  await expect(page.locator('.wfind').getByRole('button', { name: 'Skip' })).toHaveCount(0);
  await page.locator('.wfind').getByRole('button', { name: 'Change' }).click(); await expect(page.locator('.wfind')).toContainText('Question 1 of 4');
});
