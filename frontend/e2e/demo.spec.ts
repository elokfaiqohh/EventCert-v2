import { expect, test } from '@playwright/test';

function watchRuntime(page: import('@playwright/test').Page) {
  const apiRequests: string[] = [];
  const apiAdapterRequests: string[] = [];
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];

  page.on('request', (request) => {
    const url = new URL(request.url());
    if (url.pathname.includes('/services/api/') || /\/assets\/api-[^/]+\.js$/.test(url.pathname)) apiAdapterRequests.push(request.url());
    if (request.resourceType() === 'xhr' || request.resourceType() === 'fetch' || /\/api(?:\/|$)/.test(url.pathname)) {
      apiRequests.push(request.url());
    }
  });
  page.on('console', (message) => {
    if (message.type() === 'error') consoleErrors.push(message.text());
  });
  page.on('pageerror', (error) => pageErrors.push(error.message));
  return { apiRequests, apiAdapterRequests, consoleErrors, pageErrors };
}

test('dashboard, event navigation, refresh, and event creation stay in demo mode', async ({ page }) => {
  const runtime = watchRuntime(page);
  await page.goto('/demo/dashboard');
  await expect(page.getByRole('heading', { name: /Good morning|Good afternoon|Good evening/ })).toBeVisible();
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

  await page.getByRole('link', { name: 'Events', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Events' })).toBeVisible();
  await page.getByRole('link', { name: 'Nusantara Product Summit' }).first().click();
  await expect(page.getByRole('heading', { name: 'Nusantara Product Summit' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Nusantara Product Summit' })).toBeVisible();

  await page.getByRole('link', { name: /Back to events|Kembali ke events/i }).click();
  await page.getByRole('link', { name: 'Overview', exact: true }).click();
  await page.getByRole('link', { name: 'Create event' }).click();
  await expect(page.getByRole('heading', { name: 'Create an event' })).toBeVisible();
  await page.getByLabel('Event name').fill('Browser verification event');
  await page.getByLabel('Short description').fill('Created during the interactive demo browser check.');
  await page.getByRole('dialog', { name: 'Create an event' }).getByRole('button', { name: 'Create event', exact: true }).click();
  await expect(page.getByRole('dialog')).toBeHidden();

  await page.getByRole('link', { name: 'Events', exact: true }).click();
  await expect(page.getByText('Browser verification event')).toBeVisible();
  await page.reload();
  await expect(page.getByText('Browser verification event')).toBeVisible();
  await page.getByRole('button', { name: 'Edit Browser verification event' }).click();
  await expect(page.getByRole('heading', { name: 'Edit event' })).toBeVisible();
  await page.getByLabel('Event name').fill('Updated browser verification event');
  await page.getByRole('dialog', { name: 'Edit event' }).getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByText('Updated browser verification event')).toBeVisible();
  await page.reload();
  await expect(page.getByText('Updated browser verification event')).toBeVisible();
  expect(runtime.apiRequests, 'demo must not send application/API HTTP requests').toEqual([]);
  expect(runtime.apiAdapterRequests, 'demo must not load the API adapter module').toEqual([]);
  expect(runtime.pageErrors).toEqual([]);
  expect(runtime.consoleErrors).toEqual([]);
});

test('participants and certificates navigate without API requests', async ({ page }) => {
  const runtime = watchRuntime(page);
  await page.goto('/demo/dashboard');
  await page.getByRole('link', { name: 'Participants', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Participants' })).toBeVisible();
  await expect(page.locator('table tbody tr').first()).toBeVisible();
  await page.getByRole('link', { name: 'Certificates', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Certificates' })).toBeVisible();
  expect(runtime.apiRequests).toEqual([]);
  expect(runtime.apiAdapterRequests).toEqual([]);
  expect(runtime.pageErrors).toEqual([]);
  expect(runtime.consoleErrors).toEqual([]);
});

test('mobile workspace navigation has no horizontal overflow and makes no API requests', async ({ page }) => {
  const runtime = watchRuntime(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/demo/dashboard');
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.getByRole('button', { name: 'Buka navigasi' }).click();
  await page.getByRole('link', { name: 'Events', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Events' })).toBeVisible();
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  expect(runtime.apiRequests).toEqual([]);
  expect(runtime.apiAdapterRequests).toEqual([]);
  expect(runtime.pageErrors).toEqual([]);
  expect(runtime.consoleErrors).toEqual([]);
});
