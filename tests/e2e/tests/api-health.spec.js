import { test, expect } from '@playwright/test';

test.describe('API Health Checks', () => {
  test('GET /api/health returns healthy status', async ({ request }) => {
    const response = await request.get('/api/health');
    expect(response.ok()).toBeTruthy();

    const body = await response.json();
    expect(body.status).toBe('healthy');
    expect(body).toHaveProperty('uptimeSeconds');
    expect(body).toHaveProperty('simulatingErrors');
  });

  test('GET /api/version returns version info', async ({ request }) => {
    const response = await request.get('/api/version');
    expect(response.ok()).toBeTruthy();

    const body = await response.json();
    expect(body).toHaveProperty('version');
    expect(body).toHaveProperty('slot');
    expect(body).toHaveProperty('machineName');
    expect(body.version).toBeTruthy();
  });

  test('GET /api/weatherforecast returns forecast data', async ({ request }) => {
    const response = await request.get('/api/weatherforecast');
    expect(response.ok()).toBeTruthy();

    const body = await response.json();
    expect(Array.isArray(body)).toBeTruthy();
    expect(body.length).toBe(5);
    expect(body[0]).toHaveProperty('date');
    expect(body[0]).toHaveProperty('temperatureC');
    expect(body[0]).toHaveProperty('summary');
  });

  test('error simulation can be toggled', async ({ request }) => {
    // Enable error simulation
    const enableRes = await request.post('/api/simulate-error');
    expect(enableRes.ok()).toBeTruthy();
    const enableBody = await enableRes.json();
    expect(enableBody.simulatingErrors).toBe(true);

    // Check health reflects simulation
    const healthRes = await request.get('/api/health');
    const healthBody = await healthRes.json();
    expect(healthBody.simulatingErrors).toBe(true);

    // Disable error simulation
    const disableRes = await request.delete('/api/simulate-error');
    expect(disableRes.ok()).toBeTruthy();
    const disableBody = await disableRes.json();
    expect(disableBody.simulatingErrors).toBe(false);
  });
});
