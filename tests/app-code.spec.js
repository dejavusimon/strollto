import { test, expect } from '@playwright/test';
test('the code button only shows in the installed app', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); await page.goto('./?view=phone'); await page.waitForTimeout(500);
  await expect(page.getByRole('button', { name: /Have a code from the website/ })).toHaveCount(0);
});
