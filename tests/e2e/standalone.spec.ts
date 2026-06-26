import { expect, test } from '@playwright/test';

test('opens the generated standalone HTML from file URL', async ({ page }) => {
  const consoleErrors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') {
      consoleErrors.push(message.text());
    }
  });
  page.on('pageerror', (error) => {
    consoleErrors.push(error.message);
  });

  await page.goto('file:///D:/3dgsOS/dist/gs-pop-web-standalone.html', {
    waitUntil: 'domcontentloaded',
  });

  await expect(page).toHaveTitle(/GS POP Web/);
  await expect(page.getByTestId('viewport-canvas')).toBeVisible();
  await expect(page.locator('canvas')).toHaveCount(1);
  await expect(page.getByTestId('inspector-panel')).toBeVisible();
  expect(consoleErrors).toEqual([]);
});
