import { test, expect } from '@playwright/test';

test.describe('Frontend E2E', () => {
  test('homepage loads and displays title', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' });
    await expect(page.locator('h1')).toContainText('Deployment Strategy Demo', { timeout: 10000 });
  });

  test('version info is displayed', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' });
    await expect(page.getByText('Version Info')).toBeVisible({ timeout: 10000 });
    // Wait for version data to load (use exact role to avoid matching heading)
    await expect(page.getByRole('cell', { name: 'version' })).toBeVisible({ timeout: 10000 });
  });

  test('health status is displayed', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' });
    await expect(page.getByText('Health Status')).toBeVisible({ timeout: 10000 });
    // Wait for health data to load
    await expect(page.getByText('Error Rate')).toBeVisible({ timeout: 10000 });
  });

  test('weather forecast table is displayed', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' });
    await expect(page.getByText('Weather Forecast')).toBeVisible({ timeout: 10000 });
    // Wait for forecast data to load
    await expect(page.getByText('Temp')).toBeVisible({ timeout: 10000 });
  });

  test('error simulation button is present', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' });
    await expect(page.getByRole('button', { name: /error simulation/i })).toBeVisible({ timeout: 10000 });
  });
});
