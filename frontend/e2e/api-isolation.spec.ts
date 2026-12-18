import { expect, test, type Page } from '@playwright/test';

async function mockApiSession(page: Page, organizationId: string) {
  await page.route('**/api/v1/auth/me', (route) => route.fulfill({ json: { data: {
    id: 'user-api',
    name: 'API User',
    email: 'api@example.test',
    platformRole: null,
    organizations: [{ id: organizationId, slug: organizationId, name: 'API Workspace', role: 'org_admin' }],
  } } }));
}

test.skip(!process.env.API_MODE_ORIGIN, 'Set API_MODE_ORIGIN to a Vite server built in API mode.');

test('API public event list loads its API adapter, keeps demo storage isolated, and never falls back', async ({ page }) => {
  const apiRequests: string[] = [];
  const adapterRequests: string[] = [];
  const pageErrors: string[] = [];
  const demoState = JSON.stringify({
    version: 1,
    events: [{ id: 'poison', organizationId: 'org-nusantara', name: 'Poisoned demo event' }],
    participants: [],
    registrations: [],
    certificates: [],
    activity: [],
  });

  await page.addInitScript((state) => {
    localStorage.setItem('eventcert.demo.organization', 'org-kreasi');
    localStorage.setItem('eventcert.demo.role', 'staff');
    localStorage.setItem('eventcert.demo.v1', state);
  }, demoState);
  page.on('request', (request) => {
    const url = new URL(request.url());
    if (request.resourceType() === 'xhr' || request.resourceType() === 'fetch') apiRequests.push(request.url());
    if (url.pathname.includes('/services/api/') || /\/assets\/api-[^/]+\.js$/.test(url.pathname)) adapterRequests.push(request.url());
  });
  page.on('pageerror', (error) => pageErrors.push(error.message));

  await page.goto(`${process.env.API_MODE_ORIGIN!.replace(/\/$/, '')}/events`);
  await expect(page.getByText(/Public registration gagal karena koneksi API tidak tersedia/)).toBeVisible();
  await expect(page.getByText('Poisoned demo event')).toHaveCount(0);
  await expect.poll(() => apiRequests.length).toBeGreaterThan(0);
  expect(apiRequests.some((url) => new URL(url).pathname.endsWith('/public/events'))).toBe(true);
  expect(adapterRequests.length).toBeGreaterThan(0);
  expect(pageErrors).toEqual([]);
  await expect.poll(() => page.evaluate(() => ({
    organization: localStorage.getItem('eventcert.demo.organization'),
    role: localStorage.getItem('eventcert.demo.role'),
    state: localStorage.getItem('eventcert.demo.v1'),
  }))).toEqual({ organization: 'org-kreasi', role: 'staff', state: demoState });
});

test('API attendance workspace does not expose demo fixtures when the API is unavailable', async ({ page }) => {
  const requests: string[] = [];
  const adapterRequests: string[] = [];
  const pageErrors: string[] = [];
  await page.addInitScript(() => localStorage.setItem('eventcert.demo.v1', JSON.stringify({
    version: 2,
    events: [{ id: 'evt-summit', name: 'Poisoned demo event' }],
    participants: [], registrations: [], attendances: [], certificates: [], activity: [],
  })));
  await page.route('**/api/v1/organizations', (route) => route.fulfill({ json: { data: [{ id: 'org-nusantara', slug: 'org-nusantara', name: 'Nusantara API Workspace', initials: 'NT', accent: '#2563eb' }] } }));
  await page.route('**/api/v1/organizations/org-nusantara/events/evt-summit', (route) => route.fulfill({ json: { data: {
    id: 'evt-summit', organizationId: 'org-nusantara', name: 'API Summit', slug: 'api-summit', summary: 'API event fixture', status: 'published',
    startsAt: '2027-04-10T09:00:00+07:00', endsAt: '2027-04-10T16:00:00+07:00', registrationClosesAt: '2027-04-09T23:59:00+07:00',
    capacity: 50, location: 'Jakarta', organizer: 'API Organizer', category: 'Conference', registrationCount: 0, attendanceCount: 0,
  } } }));
  await page.route('**/api/v1/organizations/org-nusantara/events/evt-summit/attendance**', (route) => route.fulfill({ status: 404, json: { message: 'Not found' } }));
  page.on('request', (request) => {
    const url = new URL(request.url());
    if (request.resourceType() === 'xhr' || request.resourceType() === 'fetch') requests.push(request.url());
    if (url.pathname.includes('/services/api/') || /\/assets\/api-[^/]+\.js$/.test(url.pathname)) adapterRequests.push(request.url());
  });
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await mockApiSession(page, 'org-nusantara');
  await page.goto(`${process.env.API_MODE_ORIGIN!.replace(/\/$/, '')}/demo/events/evt-summit/attendance`);
  await expect(page.getByRole('heading', { name: 'Check-in' })).toBeVisible();
  await expect(page.getByRole('alert')).toContainText('Attendance V2 API belum tersedia');
  await expect(page.getByText('Poisoned demo event')).toHaveCount(0);
  expect(requests.some((url) => new URL(url).pathname.endsWith('/organizations'))).toBe(true);
  expect(requests.some((url) => new URL(url).pathname.endsWith('/events/evt-summit/attendance'))).toBe(true);
  expect(adapterRequests.length).toBeGreaterThan(0);
  expect(pageErrors).toEqual([]);
  await expect.poll(() => page.evaluate(() => localStorage.getItem('eventcert.demo.v1'))).toContain('Poisoned demo event');
});

test('API certificate workspace stays on API adapter and reports missing V2 endpoints without demo fallback', async ({ page }) => {
  const requests: string[] = [];
  const demoState = JSON.stringify({ version: 2, events: [{ id: 'poison', name: 'Poisoned demo event' }], participants: [], registrations: [], attendances: [], certificates: [], activity: [] });
  await page.addInitScript((state) => localStorage.setItem('eventcert.demo.v1', state), demoState);
  await page.route('**/api/v1/organizations', (route) => route.fulfill({ json: { data: [{ id: 'org-nusantara', slug: 'org-nusantara', name: 'API Workspace', initials: 'AW', accent: '#2563eb' }] } }));
  await page.route('**/api/v1/organizations/org-nusantara/certificates**', (route) => route.fulfill({ status: 404, json: { message: 'Not found' } }));
  page.on('request', (request) => { if (['xhr', 'fetch'].includes(request.resourceType())) requests.push(request.url()); });
  await mockApiSession(page, 'org-nusantara');
  await page.goto(`${process.env.API_MODE_ORIGIN!.replace(/\/$/, '')}/demo/certificates`);
  await expect(page.getByText('Certificate V2 API belum tersedia pada backend Laravel.').first()).toBeVisible();
  await expect(page.getByText('Poisoned demo event')).toHaveCount(0);
  expect(requests.some((url) => new URL(url).pathname.endsWith('/organizations/org-nusantara/certificates'))).toBe(true);
  expect(requests.some((url) => new URL(url).pathname.endsWith('/organizations/org-nusantara/certificates/eligibility'))).toBe(true);
  await expect.poll(() => page.evaluate(() => localStorage.getItem('eventcert.demo.v1'))).toBe(demoState);
});
