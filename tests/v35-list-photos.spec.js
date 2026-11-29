import { test, expect } from '@playwright/test';

// V3.5 (Simon, 28 Nov): every List view shows the stroll's photos on long press, and any of them opens full screen on black.
const press = async (page, id) => {
  const t = page.locator(`.v2t[data-tile="${id}"]`).first(); await t.scrollIntoViewIfNeeded(); const bb = await t.boundingBox();
  await page.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2); await page.mouse.down(); await page.waitForTimeout(700); await page.mouse.up(); await page.waitForTimeout(1100);
};
const spot = async (page, sel, shot) => {
  await page.locator(sel).nth(1).click(); await page.waitForTimeout(500);
  const dlg = page.locator('.v35spot');
  await expect(dlg).toBeVisible();
  await expect(dlg.locator('.v2vw-count')).toHaveText('2 of 4');
  await expect(dlg).toContainText(/Stop \d+ · /);
  if (shot) await page.screenshot({ path: shot });
  await dlg.getByRole('button', { name: 'Next photo' }).click(); await expect(dlg.locator('.v2vw-count')).toHaveText(/^3 of/);
  await dlg.getByRole('button', { name: 'Close photos' }).click(); await page.waitForTimeout(400);
  await expect(dlg).toHaveCount(0);
  await expect(page.locator('.v2pc')).toBeVisible(); // back to the preview
};

for (const [lvl, name] of [[0, 'Big pictures'], [1, 'Grid'], [2, 'Text rows']]) {
  test(`List ${name}: photos on long press open full screen`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('./?view=phone&screen=list'); await page.waitForTimeout(1200);
    await page.getByRole('button', { name, exact: true }).click(); await page.waitForTimeout(700);
    await press(page, 'bloorwest');
    const sel = lvl === 0 ? '.v35car-i' : lvl === 1 ? '.v35fan img' : '.v35strip-i';
    // the same 4 photos in every view, in the same order
    await expect(page.locator(sel)).toHaveCount(4);
    if (lvl === 0) await expect(page.locator('.v35car-cap span')).toHaveText(/^Stop \d+ · /);
    // photos and card don't overlap
    const pb = await page.locator(lvl === 0 ? '.v35car' : lvl === 1 ? '.v35fan img >> nth=0' : '.v35strip').boundingBox(), cb = await page.locator('.v2pc').boundingBox();
    if (lvl !== 1) expect(cb.y).toBeGreaterThanOrEqual(pb.y + pb.height - 2);
    await page.screenshot({ path: `/tmp/shots/l${lvl}.png` });
    const srcs = await page.$$eval(sel, (els) => els.map((e) => (e.tagName === 'IMG' ? e : e.querySelector('img')).getAttribute('src')));
    if (lvl === 1) globalThis.__fan = srcs; else if (globalThis.__fan) expect(srcs).toEqual(globalThis.__fan);
    await spot(page, sel, `/tmp/shots/l${lvl}-spot.png`);
  });
}
