import { expect, test } from '@playwright/test';

test('supports Gaussian-only Render Domains and disables them for Point mode', async ({ page }) => {
  test.setTimeout(60_000);
  const consoleErrors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') {
      consoleErrors.push(message.text());
    }
  });
  page.on('pageerror', (error) => consoleErrors.push(error.message));

  await page.goto('/');
  await expect(page.getByTestId('viewport-canvas')).toBeVisible();

  await page.getByTestId('render-mode-switch').locator('select').selectOption('particle');
  await page.locator('label').filter({ hasText: /渲染样式|Render Style/ }).locator('select').selectOption('gaussianEllipsoid');
  await expect(page.getByTestId('render-domain-disabled-hint')).toBeHidden();

  await page.getByTestId('add-box-domain').click();
  await page.getByTestId('add-sphere-domain').click();
  await page.getByTestId('add-cylinder-domain').click();
  await page.getByTestId('add-plane-band-domain').click();
  await expect(page.getByTestId('render-domain-outliner-box')).toBeVisible();
  await expect(page.getByTestId('render-domain-outliner-sphere')).toBeVisible();
  await expect(page.getByTestId('render-domain-outliner-cylinder')).toBeVisible();
  await expect(page.getByTestId('render-domain-outliner-planeBand')).toBeVisible();

  await page.getByTestId('domain-layer-input').fill('3');
  await page.getByTestId('domain-priority-input').fill('7');
  await page.getByTestId('domain-splat-scale-input').fill('0.35');
  await page.getByTestId('domain-opacity-input').fill('0.42');
  await page.getByTestId('domain-gaussian-falloff-input').fill('6.5');
  await page.getByTestId('domain-color-tint-input').fill('#ff3300');
  await page.getByTestId('domain-position-x').fill('0.2');
  await page.getByTestId('domain-rotationDegrees-y').fill('15');
  await page.getByTestId('domain-scale-z').fill('1.8');

  await page.getByTestId('gizmo-translate-button').click();
  await expect(page.getByTestId('gizmo-mode-readout')).toContainText(/位置|translate/i);
  await page.getByTestId('gizmo-rotate-button').click();
  await expect(page.getByTestId('gizmo-mode-readout')).toContainText(/旋转|rotate/i);
  await page.getByTestId('gizmo-scale-button').click();
  await expect(page.getByTestId('gizmo-mode-readout')).toContainText(/缩放|scale/i);

  await page.getByTestId('domain-current-frame-input').fill('12');
  await page.getByTestId('domain-interpolation-select').selectOption('smooth');
  await page.getByTestId('add-domain-keyframe').click();
  await expect(page.getByTestId('domain-keyframe-count')).toContainText('1');
  await page.getByTestId('delete-domain-keyframe').click();
  await expect(page.getByTestId('domain-keyframe-count')).toContainText('0');

  await page.getByTestId('apply-gaussian-domain-demo').click();
  await expect(page.getByTestId('render-domain-outliner')).toContainText('Outer Box Domain');
  await expect(page.getByTestId('render-domain-outliner')).toContainText('Inner Sphere Priority Domain');
  await expect(page.getByTestId('render-domain-outliner')).toContainText('PlaneBand Scan Domain');

  await page.getByTestId('scene-preset-panel').scrollIntoViewIfNeeded();
  await page.getByTestId('scene-preset-name-input').fill('Domain Restore Smoke');
  await page.getByTestId('scene-preset-type-select').selectOption('full');
  await page.getByTestId('scene-preset-save-button').click();
  await page.getByTestId('add-box-domain').click();
  await page.getByTestId('scene-preset-load-button').click();
  await expect(page.getByTestId('render-domain-outliner')).toContainText('PlaneBand Scan Domain');

  await page.locator('label').filter({ hasText: /渲染样式|Render Style/ }).locator('select').selectOption('point');
  await expect(page.getByTestId('render-domain-disabled-hint')).toContainText('Render Domain only works in Gaussian Ellipsoid mode.');
  await expect(page.getByTestId('viewport-canvas')).toBeVisible();

  await page.waitForTimeout(150);
  expect(consoleErrors).toEqual([]);
});
