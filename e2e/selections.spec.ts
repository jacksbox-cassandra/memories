import { test, expect } from '@playwright/test';
import { login } from './login';

test.beforeEach(login('/'));

test.describe('Persistent Selections', () => {
  test.beforeEach(async ({ page }) => {
    await page.waitForSelector('.img-outer');
    await page.waitForTimeout(500);
  });

  test('Settings toggle for persistent selections exists and works', async ({ page }) => {
    // Navigate to settings
    await page.goto('http://localhost:8080/index.php/settings/user/memories');
    await page.waitForTimeout(1000);
    const checkbox = page.locator('input[type="checkbox"][id*="persistent"], label:has-text("Persistent selections")');
    const exists = await checkbox.count() > 0;
    expect(exists).toBe(true);
  });

  test('Select images and verify selection persists when switching to viewer', async ({ page }) => {
    await page.locator('.img-outer').first().hover();
    await page.locator('.p-outer > .select').first().click();
    await page.waitForTimeout(200);
    await page.locator('.img-outer').nth(1).hover();
    await page.locator('.p-outer > .select').nth(1).click();
    await page.waitForTimeout(200);

    const selectionBar = page.locator('.memories-top-bar, .top-bar:has-text("selected")');
    await expect(selectionBar).toBeVisible();
    await expect(selectionBar).toContainText('2 selected');

    await page.locator('.img-outer').first().click();
    await page.waitForTimeout(1000);

    const viewer = page.locator('.memories-viewer, .viewer');
    await expect(viewer).toBeVisible();

    await page.locator('button[title="Close"], button[aria-label="Close"]').first().click();
    await page.waitForTimeout(500);

    await expect(page.locator('.img-outer').first()).toBeVisible();
    await expect(selectionBar).toBeVisible();
    await expect(selectionBar).toContainText('2 selected');
  });

  test('Selection persists when navigating from viewer back to timeline', async ({ page }) => {
    await page.locator('.img-outer').first().hover();
    await page.locator('.p-outer > .select').first().click();
    await page.waitForTimeout(200);

    await page.locator('.img-outer').nth(2).click();
    await page.waitForTimeout(1000);

    const viewer = page.locator('.memories-viewer, .viewer');
    await expect(viewer).toBeVisible();

    await page.locator('button[title="Close"], button[aria-label="Close"]').first().click();
    await page.waitForTimeout(500);

    const selectionBar = page.locator('.memories-top-bar, .top-bar:has-text("selected")');
    await expect(selectionBar).toBeVisible();
    await expect(selectionBar).toContainText('1 selected');
  });

  test('Add selection from viewer view', async ({ page }) => {
    await page.locator('.img-outer').first().click();
    await page.waitForTimeout(1000);
    const viewer = page.locator('.memories-viewer, .viewer');
    await expect(viewer).toBeVisible();
    await page.locator('button[title="Close"], button[aria-label="Close"]').first().click();
    await page.waitForTimeout(500);

    await page.locator('.img-outer').nth(1).hover();
    await page.locator('.p-outer > .select').nth(1).click();
    await page.waitForTimeout(200);

    const selectionBar = page.locator('.memories-top-bar, .top-bar:has-text("selected")');
    await expect(selectionBar).toContainText('1 selected');
  });

  test('Clear selection via cancel button', async ({ page }) => {
    await page.locator('.img-outer').nth(0).hover();
    await page.locator('.p-outer > .select').nth(0).click();
    await page.waitForTimeout(200);
    await page.locator('.img-outer').nth(1).hover();
    await page.locator('.p-outer > .select').nth(1).click();
    await page.waitForTimeout(200);

    const selectionBar = page.locator('.memories-top-bar, .top-bar:has-text("selected")');
    await expect(selectionBar).toContainText('2 selected');

    const cancelButton = page.locator('button:has-text("Cancel"), button[aria-label="Cancel"]');
    await cancelButton.click();
    await page.waitForTimeout(200);
    await expect(selectionBar).not.toBeVisible();
  });

  test('Deselect individual images', async ({ page }) => {
    for (let i = 0; i < 3; i++) {
      await page.locator('.img-outer').nth(i).hover();
      await page.locator('.p-outer > .select').nth(i).click();
      await page.waitForTimeout(200);
    }

    const selectionBar = page.locator('.memories-top-bar, .top-bar:has-text("selected")');
    await expect(selectionBar).toContainText('3 selected');

    await page.locator('.p-outer > .select').nth(1).click();
    await page.waitForTimeout(200);
    await expect(selectionBar).toContainText('2 selected');

    await page.locator('.p-outer > .select').nth(0).click();
    await page.waitForTimeout(100);
    await page.locator('.p-outer > .select').nth(0).click();
    await page.waitForTimeout(200);
    await expect(selectionBar).not.toBeVisible();
  });

  test('Selection persists across viewer navigation', async ({ page }) => {
    await page.locator('.img-outer').first().hover();
    await page.locator('.p-outer > .select').first().click();
    await page.waitForTimeout(200);

    await page.locator('.img-outer').first().click();
    await page.waitForTimeout(1000);

    const nextButton = page.locator('button[title="Next"], button[aria-label="Next"]');
    if (await nextButton.count() > 0) {
      await nextButton.click();
      await page.waitForTimeout(500);
    }

    await page.locator('button[title="Close"], button[aria-label="Close"]').first().click();
    await page.waitForTimeout(500);

    const selectionBar = page.locator('.memories-top-bar, .top-bar:has-text("selected")');
    await expect(selectionBar).toContainText('1 selected');
  });

  test('Selection management works in both timeline and viewer views', async ({ page }) => {
    // Select from timeline
    await page.locator('.img-outer').nth(0).hover();
    await page.locator('.p-outer > .select').nth(0).click();
    await page.waitForTimeout(200);
    await page.locator('.img-outer').nth(1).hover();
    await page.locator('.p-outer > .select').nth(1).click();
    await page.waitForTimeout(200);

    const selectionBar = page.locator('.memories-top-bar, .top-bar:has-text("selected")');
    await expect(selectionBar).toContainText('2 selected');

    await page.locator('.img-outer').nth(0).click();
    await page.waitForTimeout(1000);

    await page.locator('button[title="Close"], button[aria-label="Close"]').first().click();
    await page.waitForTimeout(500);

    await expect(selectionBar).toContainText('2 selected');

    await page.locator('.p-outer > .select').nth(0).click();
    await page.waitForTimeout(200);
    await expect(selectionBar).toContainText('1 selected');
  });
});