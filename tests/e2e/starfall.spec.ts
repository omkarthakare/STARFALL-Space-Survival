import { expect, test } from '@playwright/test';

test.describe('STARFALL E2E Flow', () => {
  test('loads main menu, navigates pages, and enters 3D gameplay without runtime errors', async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.goto('/');
    await expect(page.getByText('STARFALL')).toBeVisible();
    await expect(page.getByRole('button', { name: /PLAY/i })).toBeVisible();

    // Navigate to Hangar
    await page.getByRole('button', { name: /HANGAR/i }).click();
    await expect(page.getByText('STARSHIP HANGAR')).toBeVisible();
    await page.getByRole('button', { name: /Back to Main Menu/i }).click();

    // Navigate to Upgrades
    await page.getByRole('button', { name: /UPGRADES/i }).click();
    await expect(page.getByText('SHIP UPGRADES')).toBeVisible();
    await page.getByRole('button', { name: /Back to Main Menu/i }).click();

    // Launch Survival Mode
    await page.getByRole('button', { name: /PLAY/i }).click();
    await expect(page.locator('canvas')).toBeVisible();
    await expect(page.getByText(/WAVE 1/i).first()).toBeVisible();

    // Pause via ESC / Pause button
    await page.getByRole('button', { name: /Pause Game/i }).click();
    await expect(page.getByText('MISSION PAUSED')).toBeVisible();

    expect(pageErrors).toEqual([]);
  });
});
