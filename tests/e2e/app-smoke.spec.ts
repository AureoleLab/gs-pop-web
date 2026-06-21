import { expect, test } from '@playwright/test';

test('supports Chinese UI, flexible workspace, background, and scene presets', async ({ page }) => {
  const consoleErrors: string[] = [];

  page.on('console', (message) => {
    if (message.type() === 'error') {
      consoleErrors.push(message.text());
    }
  });

  page.on('pageerror', (error) => {
    consoleErrors.push(error.message);
  });

  await page.goto('/');

  await expect(page.getByText('GS POP 粒子编辑器')).toBeVisible();
  await expect(page.getByText('节点编辑区')).toBeVisible();
  await expect(page.getByText('渲染视口')).toBeVisible();
  await expect(page.getByText('参数窗口')).toBeVisible();
  await expect(page.getByText('场景集合')).toBeVisible();
  await expect(page.getByTestId('scene-outliner')).toContainText('粒子云');
  await expect(page.getByTestId('scene-outliner')).not.toContainText('Particle Cloud');
  await expect(page.getByTestId('node-graph-editor')).toContainText('程序源');
  await expect(page.getByTestId('node-graph-editor')).not.toContainText('Procedural Source');
  await expect(page.getByTestId('splat-viewer-controls')).toContainText('选择 Splat 文件');
  await expect(page.getByTestId('splat-viewer-controls')).not.toContainText('Choose Splat');

  await expect(page.getByTestId('viewport-canvas')).toBeVisible();
  await expect(page.getByTestId('viewport-canvas')).toHaveJSProperty('tagName', 'CANVAS');
  const gravityNode = page.locator('.react-flow__node').filter({ has: page.getByTestId('pop-node-gravity') });
  await expect(gravityNode).toBeVisible();
  const nodeBeforeDrag = await gravityNode.boundingBox();
  expect(nodeBeforeDrag).not.toBeNull();
  await page.mouse.move(nodeBeforeDrag!.x + 40, nodeBeforeDrag!.y + 18);
  await page.mouse.down();
  await page.mouse.move(nodeBeforeDrag!.x + 120, nodeBeforeDrag!.y + 58, { steps: 12 });
  await page.waitForTimeout(100);
  const nodeDuringDrag = await gravityNode.boundingBox();
  await page.mouse.up();
  expect(nodeDuringDrag).not.toBeNull();
  expect(Math.abs(nodeDuringDrag!.x - nodeBeforeDrag!.x)).toBeGreaterThan(20);

  await expect(page.locator('.editor-shell')).toHaveCSS('background-color', 'rgb(0, 0, 0)');
  await page.getByTestId('ui-background-control').locator('input[type="text"]').fill('#112233');
  await expect(page.locator('.editor-shell')).toHaveCSS('background-color', 'rgb(17, 34, 51)');
  await expect(page.locator('.react-flow')).not.toHaveCSS('background-color', 'rgb(255, 255, 255)');
  await expect(page.getByTestId('viewport-canvas')).not.toHaveCSS('background-color', 'rgb(16, 20, 24)');

  await page.getByTestId('locale-select').selectOption('en');
  await expect(page.getByText('Node Graph')).toBeVisible();
  await page.getByTestId('locale-select').selectOption('zh');
  await expect(page.getByText('节点编辑区')).toBeVisible();
  await expect(page.getByTestId('node-graph-editor')).toContainText('程序源');

  const viewportBefore = await page.getByTestId('viewport-region').boundingBox();
  const leftResizer = await page.getByTestId('left-workspace-resizer').boundingBox();
  expect(viewportBefore).not.toBeNull();
  expect(leftResizer).not.toBeNull();
  await page.mouse.move(leftResizer!.x + 2, leftResizer!.y + 40);
  await page.mouse.down();
  await page.mouse.move(leftResizer!.x + 82, leftResizer!.y + 40);
  await page.mouse.up();
  const viewportAfter = await page.getByTestId('viewport-region').boundingBox();
  expect(viewportAfter).not.toBeNull();
  expect(viewportAfter!.width).toBeLessThan(viewportBefore!.width);

  await page.getByTestId('inspector-panel').getByTitle('折叠').click();
  await expect(page.getByTestId('inspector-panel').getByTestId('selected-node-params')).toBeHidden();
  await page.getByTestId('inspector-panel').getByTitle('折叠').click();
  await expect(page.getByTestId('selected-node-params')).toBeVisible();

  await page.getByTestId('viewport-region').getByTitle('最大化').click();
  await expect(page.getByTestId('node-graph-panel')).toBeHidden();
  await expect(page.getByTestId('viewport-canvas')).toBeVisible();
  await page.getByTestId('viewport-region').getByTitle('最大化').click();
  await expect(page.getByTestId('node-graph-panel')).toBeVisible();

  await page.getByTestId('scene-preset-panel').scrollIntoViewIfNeeded();
  await page.locator('label').filter({ hasText: '预设名称' }).locator('input').fill('Smoke Full Scene');
  await page.locator('label').filter({ hasText: '预设类型' }).locator('select').selectOption('full');
  await page.getByRole('button', { name: '保存预设' }).click();
  await expect(page.getByTestId('scene-preset-panel')).toContainText('Smoke Full Scene');

  await page.getByTestId('ui-background-control').locator('input[type="text"]').fill('#000000');
  await page.getByTestId('scene-preset-select').selectOption({ label: 'Smoke Full Scene (完整场景预设)' });
  await page.getByRole('button', { name: '加载预设' }).click();
  await expect(page.locator('.editor-shell')).toHaveCSS('background-color', 'rgb(17, 34, 51)');

  await page.waitForTimeout(150);
  expect(consoleErrors).toEqual([]);
});
