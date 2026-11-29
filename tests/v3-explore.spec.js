import { test, expect } from '@playwright/test';
test('phone Explore (V3.5): Featured, then Pick your own, then Planned on a computer; blue tab bar with a white open tab', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const page = await ctx.newPage(); await page.goto('./?view=phone'); await page.waitForTimeout(800);
  const q = page.locator('#v2q-h'), f = page.locator('#v2f-h'), c = page.locator('#v2code-h');
  await expect(q).toHaveText('Pick your own');
  const order = await page.evaluate(() => ['#v2f-h', '#v2q-h', '#v2code-h'].map(s => document.querySelector(s).getBoundingClientRect().top));
  expect(order[0]).toBeLessThan(order[1]); expect(order[1]).toBeLessThan(order[2]);
  // the DOM order matches, so Tab and screen readers follow it too
  const dom = await page.evaluate(() => { const a = document.querySelector('#v2f-h'), b = document.querySelector('#v2q-h'), c = document.querySelector('#v2code-h');
    return !!(a.compareDocumentPosition(b) & 4) && !!(b.compareDocumentPosition(c) & 4); });
  expect(dom).toBe(true);
  const nav = await page.evaluate(() => {
    const n = document.querySelector('.v2nav'), cur = n.querySelector('[aria-current="page"]'), other = n.querySelector('.v2nav-b:not([aria-current="page"])');
    const cs = (el) => getComputedStyle(el); const navSh = cs(n).boxShadow;
    return { navSh, navBg: cs(n).backgroundColor, curBg: cs(cur).backgroundColor, curFg: cs(cur).color, curIc: cs(cur.firstElementChild).color, otherIc: cs(other.firstElementChild).color };
  });
  expect(nav.navBg).toBe('rgb(39, 68, 144)');
  expect(nav.navSh).not.toMatch(/0px 0px 0px 1px/);
  expect(nav.curBg).toBe('rgb(255, 255, 255)');
  expect(nav.curFg).toBe('rgb(39, 68, 144)');
  expect(nav.curIc).toBe('rgb(39, 68, 144)');
  expect(nav.otherIc).toBe('rgb(255, 255, 255)');
  await ctx.close();
});
test('phone (V3): the shape that follows a slide along the tab bar has no outline', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const page = await ctx.newPage(); await page.goto('./?view=phone'); await page.waitForTimeout(800);
  const sh = await page.evaluate(() => getComputedStyle(document.querySelector('.v2nav-ghost')).boxShadow);
  expect(sh).toBe('none');
  await ctx.close();
});
