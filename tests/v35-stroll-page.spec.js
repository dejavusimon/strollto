import { test, expect } from '@playwright/test';

// V3.5 (Simon, 28 Nov): stroll page wording, the Private property tag, and "done for today" with directions home.
const phone = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true };

test('stroll page: wording, private property tag on the cover, Getting there keeps the Maps button on screen', async ({ browser }) => {
  const ctx = await browser.newContext(phone);
  const page = await ctx.newPage(); await page.goto('./?s=danforth&from=switch'); await page.waitForTimeout(1200);
  await expect(page.getByText('Tap a photo, or press and hold to flick through photos.')).toBeVisible();
  await expect(page.getByRole('button', { name: /users, walked this month/ })).toBeVisible();
  await expect(page.locator('.v2sum-b[data-k="dist"] .v2sum-l')).toHaveText('Walking distance');
  await page.locator('.v2sum-b[data-k="dist"]').click(); await page.waitForTimeout(500);
  await expect(page.getByText('One way: it ends at Stop 15, Norway Post Office. Plan your trip home from there.')).toBeVisible();
  // Stop 15 is private property: the tag sits on the right of "Stop 15 of 15"
  await page.getByRole('button', { name: /^Show Stop 15,/ }).first().click(); await page.waitForTimeout(500);
  const tag = page.getByRole('note', { name: /private property/ });
  await expect(tag).toBeVisible();
  const row = await page.getByText(/Stop 15 of 15/).first().boundingBox(), tb = await tag.boundingBox();
  expect(tb.x).toBeGreaterThan(row.x + row.width); expect(Math.abs((tb.y + tb.height / 2) - (row.y + row.height / 2))).toBeLessThan(8);
  await page.getByRole('button', { name: /^Show Stop 1,/ }).first().click(); await page.waitForTimeout(500);
  await expect(page.getByRole('note', { name: /private property/ })).toHaveCount(0);
  // Getting there: nearest transit to Stop 1, and the Maps button is on screen without scrolling
  const gt = page.getByRole('button', { name: /Getting there/ }).first(); await gt.scrollIntoViewIfNeeded(); await gt.click(); await page.waitForTimeout(700);
  await expect(page.getByText(/The closest subway station or bus stop to Stop 1/)).toBeVisible();
  const maps = await page.getByRole('link', { name: /Directions in Google Maps/ }).boundingBox();
  expect(maps.y + maps.height).toBeLessThanOrEqual(844);
  await ctx.close();
});

test('ending part way: Back from the overview asks, then the finish page with ways home from that stop', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  await page.goto('./?s=danforth&from=switch'); await page.waitForTimeout(1000);
  await page.getByRole('button', { name: /Start stroll/ }).first().click(); await page.waitForTimeout(500);
  await expect(page.getByText(/press and hold the arrow to skip/)).toHaveCount(0);   // no skip tip
  // while walking (V4, 9 Dec): at Stop 1 there is no Previous; Skip in the middle, I'm here the big button on the right
  await page.getByRole('button', { name: /^Walk to Stop \d+$/ }).first().click(); await page.waitForTimeout(500);
  let row = await page.locator('.rp-walk .v35wc-b').evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return [e.textContent.trim(), r.left, r.right]; }));
  expect(row.map((r) => r[0])).toEqual(['Skip', 'I’m here']);
  expect(row[1][2] - row[1][1]).toBeGreaterThan(row[0][2] - row[0][1]); expect(row[1][2]).toBeLessThanOrEqual(390 - 14);
  // the header's Back returns to the stop just left
  await page.getByRole('button', { name: /^Back to Stop 1/ }).click(); await page.waitForTimeout(600);
  await expect(page.getByText('You’re at Stop 1', { exact: true }).first()).toBeVisible();
  await page.getByRole('button', { name: /^Walk to Stop \d+$/ }).first().click(); await page.waitForTimeout(500);
  await page.getByRole('button', { name: 'I’m here' }).first().click(); await page.waitForTimeout(600);
  // from Stop 2 on, Previous (left) goes to the stop before the one just left
  await page.getByRole('button', { name: /^Walk to Stop \d+$/ }).first().click(); await page.waitForTimeout(500);
  row = await page.locator('.rp-walk .v35wc-b').evaluateAll((els) => els.map((e) => e.textContent.trim()));
  expect(row).toEqual(['Previous', 'Skip', 'I’m here']);
  await page.getByRole('button', { name: /^Previous stop, Stop 1/ }).click(); await page.waitForTimeout(600);
  await expect(page.getByText('You’re at Stop 1', { exact: true }).first()).toBeVisible();
  await page.getByRole('button', { name: /^Walk to Stop \d+$/ }).first().click(); await page.waitForTimeout(500);
  await page.getByRole('button', { name: 'I’m here' }).first().click(); await page.waitForTimeout(600);
  // at a stop: no End stroll button
  await expect(page.locator('.v35end-pill')).toHaveCount(0);
  // Back to the overview (no question), then Back again asks
  await page.goBack(); await page.waitForTimeout(700);
  await expect(page.getByRole('alertdialog')).toHaveCount(0);
  await page.goBack(); await page.waitForTimeout(700);
  let ask = page.getByRole('alertdialog', { name: 'Do you want to end the stroll?' });
  await expect(ask).toContainText('Stop 2 of 15');
  // tapping outside keeps you on the overview
  await page.mouse.click(195, 60); await page.waitForTimeout(400);
  await expect(page.getByRole('alertdialog')).toHaveCount(0);
  await expect(page.getByRole('button', { name: /Continue at Stop 2/ }).first()).toBeVisible();
  await page.getByRole('button', { name: 'All strolls' }).first().click(); await page.waitForTimeout(400);
  ask = page.getByRole('alertdialog', { name: 'Do you want to end the stroll?' });
  await ask.getByRole('button', { name: 'End stroll' }).click(); await page.waitForTimeout(900);
  await expect(page.getByText('2 of 15', { exact: true }).first()).toBeVisible();
  await expect(page.getByText(/You ended at Stop 2/)).toBeVisible();
  await expect(page.getByRole('alertdialog')).toHaveCount(0);                           // no pop-up any more
  const home = page.locator('section[aria-labelledby="v2home-h"]');
  await expect(home.getByRole('link', { name: /Directions home in Google Maps/ })).toHaveAttribute('href', /maps\/dir\/\?api=1/);
  await expect(home).toContainText('Or head to transit from Stop 2, Malvern Collegiate Institute');
  await expect(home.getByRole('link', { name: /Find the nearest bus stop/ })).toHaveAttribute('href', /bus\+stop\/@43\.68/);
  // Back to all strolls: under Getting home, light blue, opens the List as it first opens
  const back = page.getByRole('button', { name: 'Back to all strolls' });
  const hb = await home.boundingBox(), bb = await back.boundingBox();
  expect(bb.y).toBeGreaterThan(hb.y + hb.height - 2);
  expect(await back.evaluate((e) => getComputedStyle(e).backgroundColor)).toBe('rgb(230, 235, 245)');
  await back.click(); await page.waitForTimeout(800);
  await expect(page.locator('.v2nav [aria-current="page"]')).toHaveAttribute('aria-label', 'List');
  await ctx.close();
});

test('stroll page: each stop opens its story; only the top bar folds the list', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const page = await ctx.newPage(); await page.goto('./?s=danforth&from=switch'); await page.waitForTimeout(1000);
  await page.locator('.v2sum-b[data-k="stops"]').click(); await page.waitForTimeout(600);
  await page.locator('.v35stop-b', { hasText: 'Malvern Collegiate Institute' }).click(); await page.waitForTimeout(600);
  const sd = page.getByRole('dialog', { name: 'Malvern Collegiate Institute' });
  await expect(sd).toContainText('Stop 2 of 15');
  await expect(sd).toContainText('Look for');
  await sd.getByRole('button', { name: /Next stop/ }).click(); await page.waitForTimeout(300);
  await expect(page.getByRole('dialog', { name: 'Fire Station 226' })).toBeVisible();
  await page.getByRole('button', { name: 'Back to all stops' }).click(); await page.waitForTimeout(400);
  await expect(page.locator('.v2x[data-k="stops"]')).toBeVisible();              // the list stayed open
  await page.locator('.v2x .v2x-h').click(); await page.waitForTimeout(600);
  await expect(page.locator('.v2x[data-k="stops"]')).toHaveCount(0);
  await ctx.close();
});

test('List: long press fans out photos of other stops from under the cover; stroll page says Compare with other strolls', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./?view=phone&screen=list'); await page.waitForTimeout(1200);
  for (const id of ['guildwood', 'bloorwest', 'danforth']) {
    const t = page.locator(`.v2t[data-tile="${id}"]`).first(), bb = await t.boundingBox();
    await page.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2); await page.mouse.down(); await page.waitForTimeout(700); await page.mouse.up(); await page.waitForTimeout(700);
    await expect(page.locator('.v35fan[data-on="1"] img')).toHaveCount(4);
    // every fanned photo stays inside the list and shows at least partly beside the cover
    const boxes = await page.$$eval('.v35fan img', (els) => els.map((e) => { const r = e.getBoundingClientRect(); return [r.left, r.right]; }));
    const tb = await t.boundingBox();
    for (const [l, r] of boxes) { expect(l).toBeGreaterThan(-20); expect(r).toBeLessThan(410); }
    expect(boxes.some(([l, r]) => l < tb.x - 10 || r > tb.x + tb.width + 10)).toBe(true);
    await page.mouse.click(bb.x + bb.width / 2, bb.y + bb.height / 2); await page.waitForTimeout(500);
  }
  await page.goto('./?s=danforth&from=switch'); await page.waitForTimeout(1000);
  await expect(page.getByRole('button', { name: 'Compare this stroll with other strolls' })).toContainText('Compare with other strolls');
});

test('Save replaces Star; compare sheet: From you, nearest transit, column dividers, Explore buttons', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const page = await ctx.newPage(); await page.goto('./?s=danforth&from=switch'); await page.waitForTimeout(1000);
  const save = page.locator('.v2star');
  await expect(save).toHaveText('Save');
  await save.click(); await expect(save).toHaveText('Saved'); await expect(save).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Compare this stroll with other strolls' }).click(); await page.waitForTimeout(700);
  await page.locator('.v2t[data-tile="guildwood"]').first().click(); await page.waitForTimeout(800);
  const sheet = page.getByRole('region', { name: 'Compare two strolls' });
  await expect(sheet.getByRole('button', { name: 'See how far each is from you' })).toBeVisible();
  await expect(sheet.getByText('Nearest transit to Stop 1')).toBeVisible();
  await expect(sheet.getByText(/Not a route from where you are/)).toBeVisible();
  await expect(sheet.getByRole('button', { name: 'Explore Danforth Village' })).toBeVisible();
  await expect(sheet.getByRole('button', { name: 'Explore Guildwood Village' })).toBeVisible();
  const lines = await sheet.locator('.v35cmp-row[data-vals="1"] dd').evaluateAll((els) => els.map((e) => { const a = getComputedStyle(e, '::after'); return a.content !== 'none' && a.width === '1px'; }));
  expect(lines.length).toBeGreaterThan(4); expect(lines.every(Boolean)).toBe(true);
  await expect(sheet.getByText('Walking distance')).toBeVisible();
  await ctx.close();
});

test('walking: the green banner fills with progress and stays readable', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./?s=danforth&skip=4,5,6,7,8,9,10,11,12,13,14,15&from=switch'); await page.waitForTimeout(1000);
  await page.getByRole('button', { name: /Start stroll/ }).first().click(); await page.waitForTimeout(400);
  await page.getByRole('button', { name: /^Walk to Stop \d+$/ }).first().click(); await page.getByRole('button', { name: 'I’m here' }).first().click(); await page.waitForTimeout(800);
  const st = page.getByRole('status').filter({ hasText: 'Stop 1 done' });
  await expect(st).toBeVisible();
  const w = await st.locator('.v35prog-line').evaluate((el) => el.style.width);
  expect(w).toBe('33%');
  const ink = await st.evaluate((el) => getComputedStyle(el).color);
  expect(ink).toBe('rgb(31, 94, 58)');
});

test('Map: Start from a station and Strolls near me fill the width', async ({ browser }) => {
  for (const w of [360, 390, 430]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: 844 }, hasTouch: true, isMobile: true });
    const page = await ctx.newPage(); await page.goto('./?screen=map'); await page.waitForTimeout(900);
    const row = await page.locator('.v35tour-map').boundingBox(), last = await page.locator('.v35tour-map .map-mode').last().boundingBox();
    expect(Math.abs((last.x + last.width) - (row.x + row.width))).toBeLessThan(2);
    await ctx.close();
  }
});

test('a stop story: Show on map has no drawer, just Back to the stroll', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const page = await ctx.newPage(); await page.goto('./?s=danforth&from=switch'); await page.waitForTimeout(1000);
  await page.locator('.v2sum-b[data-k="stops"]').click(); await page.waitForTimeout(600);
  await page.locator('.v35stop-b', { hasText: 'Fire Station 226' }).click(); await page.waitForTimeout(600);
  await page.getByRole('button', { name: 'Show on map' }).click(); await page.waitForTimeout(1200);
  await expect(page.locator('.sheet-slide')).toBeHidden();
  const back = page.getByRole('button', { name: 'Back to Danforth Village' });
  await expect(back).toBeVisible();
  await expect(page.locator('.v2nav')).toBeHidden();                                   // no tab bar, just the way back
  const bb = await back.boundingBox(); expect(bb.x).toBeLessThan(30); expect(bb.width).toBeLessThan(390 * 0.75);
  await page.screenshot({ path: '/tmp/shots/solo.png' });
  await back.click(); await page.waitForTimeout(1200);
  await expect(page.getByRole('button', { name: /Start stroll/ }).first()).toBeVisible();
  await expect(page.locator('.v2x[data-k="stops"]')).toBeVisible();                     // the stops list is open again
  await ctx.close();
});

test('List: the fan on the first row is never under the search bar', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./?view=phone&screen=list'); await page.waitForTimeout(1200);
  const t = page.locator('.v2t[data-tile="bloorwest"]').first(), bb = await t.boundingBox();
  await page.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2); await page.mouse.down(); await page.waitForTimeout(700); await page.mouse.up(); await page.waitForTimeout(1200);
  const top = await page.locator('.v2-top').boundingBox();
  const fanTop = await page.$$eval('.v35fan img', (els) => Math.min(...els.map((e) => e.getBoundingClientRect().top)));
  expect(fanTop).toBeGreaterThanOrEqual(top.y + top.height - 4);
});
