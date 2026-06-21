import { expect, test } from '@playwright/test';

test('supports transform gizmo shortcuts and force field helper UI', async ({ page }) => {
  const consoleErrors: string[] = [];
  await page.setViewportSize({ width: 1600, height: 1000 });

  page.on('console', (message) => {
    if (message.type() === 'error') {
      consoleErrors.push(message.text());
    }
  });
  page.on('pageerror', (error) => consoleErrors.push(error.message));

  await page.goto('/');
  await expect(page.getByTestId('viewport-canvas')).toBeVisible();
  await expect(page.getByTestId('node-graph-editor')).toBeVisible();

  await page.keyboard.press('Shift+P');
  await expect(page.getByTestId('gizmo-mode-readout')).toContainText('translate');

  await page.keyboard.press('Shift+R');
  await expect(page.getByTestId('gizmo-mode-readout')).toContainText('rotate');

  await page.keyboard.press('Shift+S');
  await expect(page.getByTestId('gizmo-mode-readout')).toContainText('scale');

  await page.keyboard.press('Shift+S');
  await expect(page.getByTestId('gizmo-mode-readout')).toContainText('none');

  await page.keyboard.press('Shift+F');
  await expect(page.getByTestId('force-helper-toggle')).toBeChecked();

  await page.getByTestId('select-force-field-button').click();
  await expect(page.getByTestId('force-field-controls')).toBeVisible();
  await expect(page.getByTestId('force-field-radius')).toHaveValue('1.35');

  await page.keyboard.press('Shift+P');
  await expect(page.getByTestId('inspector-gizmo-mode')).toContainText('translate');
  const forceXBeforeDrag = Number(await page.getByTestId('force-field-position-x').inputValue());
  const canvasBox = await page.getByTestId('viewport-canvas').boundingBox();
  expect(canvasBox).not.toBeNull();
  await page.mouse.move(
    canvasBox!.x + canvasBox!.width * 0.59,
    canvasBox!.y + canvasBox!.height * 0.45,
  );
  await page.mouse.down();
  await page.mouse.move(
    canvasBox!.x + canvasBox!.width * 0.59 + 100,
    canvasBox!.y + canvasBox!.height * 0.45,
    { steps: 16 },
  );
  await page.mouse.up();
  await expect
    .poll(async () => Number(await page.getByTestId('force-field-position-x').inputValue()))
    .not.toBe(forceXBeforeDrag);

  await page.getByTestId('force-field-position-x').fill('2');
  await expect(page.getByTestId('force-field-position-x')).toHaveValue('2');

  await page.keyboard.press('Escape');
  await expect(page.getByTestId('gizmo-mode-readout')).toContainText('none');

  await page.keyboard.press('Shift+F');
  await expect(page.getByTestId('force-helper-toggle')).not.toBeChecked();

  await page.waitForTimeout(150);
  expect(consoleErrors).toEqual([]);
});
