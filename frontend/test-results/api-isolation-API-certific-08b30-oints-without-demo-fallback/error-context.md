# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: api-isolation.spec.ts >> API certificate workspace stays on API adapter and reports missing V2 endpoints without demo fallback
- Location: e2e\api-isolation.spec.ts:88:1

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: getByText('Certificate V2 API belum tersedia pada backend Laravel.').first()
Expected: visible
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" getByText('Certificate V2 API belum tersedia pada backend Laravel.').first() with timeout 5000ms
  - waiting for getByText('Certificate V2 API belum tersedia pada backend Laravel.').first()

```

```yaml
- complementary:
  - text: eventcert 2.0 WORKSPACE Pilih organisasi
  - combobox "Pilih organisasi":
    - option "Nusantara Tech Community" [selected]
    - option "Kreasi Digital Lab"
  - text: NT
  - strong: Nusantara Tech Community
  - text: Demo workspace WORKSPACE
  - navigation "Workspace navigation":
    - link "Overview":
      - /url: /demo/dashboard
    - link "Events":
      - /url: /demo/events
    - link "Participants":
      - /url: /demo/participants
    - link "Certificates":
      - /url: /demo/certificates
  - text: DEMO CONTROLS Preview role
  - combobox "Pilih demo role":
    - option "Organization Admin" [selected]
    - option "Event Organizer"
    - option "Event Staff"
  - text: AP
  - strong: Alya Putri
  - text: Admin - Demo
  - button "Kembali ke landing page"
- text: Interactive demo Data fiktif Â· tersimpan di browser ini
- button "Reset data"
- banner:
  - text: Workspace /
  - strong: Certificates
  - text: DEMO MODE A
- main:
  - text: CREDENTIALS & TRUST
  - heading "Certificates" [level=1]
  - paragraph: Check attendance eligibility, issue credentials, download PDFs, and manage revocation.
  - link "Public verification":
    - /url: /verify
  - text: ISSUED IN WORKSPACE
  - strong: "0"
  - text: ELIGIBLE TO ISSUE
  - strong: "0"
  - paragraph: PDF dibuat lokal di browser dalam demo mode.
  - heading "Issuance eligibility" [level=2]
  - paragraph: Eligibility memerlukan registration aktif, attendance record yang cocok, dan event completed.
  - heading "Belum ada registration" [level=3]
  - paragraph: Data pendaftaran pada workspace ini akan muncul di sini.
  - heading "Certificate records" [level=2]
  - paragraph: Issued credentials remain available in this workspace; revoked records are retained.
  - textbox "Search certificates":
    - /placeholder: Search participant, event, or number…
  - heading "No certificates found" [level=3]
  - paragraph: Certificates you issue will appear here.
- contentinfo: EventCert 2.0 Portfolio demonstration Â· not connected to a hosted backend
```

# Test source

```ts
  1   | import { expect, test, type Page } from '@playwright/test';
  2   | 
  3   | async function mockApiSession(page: Page, organizationId: string) {
  4   |   await page.route('**/api/v1/auth/me', (route) => route.fulfill({ json: { data: {
  5   |     id: 'user-api',
  6   |     name: 'API User',
  7   |     email: 'api@example.test',
  8   |     platformRole: null,
  9   |     organizations: [{ id: organizationId, slug: organizationId, name: 'API Workspace', role: 'org_admin' }],
  10  |   } } }));
  11  | }
  12  | 
  13  | test.skip(!process.env.API_MODE_ORIGIN, 'Set API_MODE_ORIGIN to a Vite server built in API mode.');
  14  | 
  15  | test('API public event list loads its API adapter, keeps demo storage isolated, and never falls back', async ({ page }) => {
  16  |   const apiRequests: string[] = [];
  17  |   const adapterRequests: string[] = [];
  18  |   const pageErrors: string[] = [];
  19  |   const demoState = JSON.stringify({
  20  |     version: 1,
  21  |     events: [{ id: 'poison', organizationId: 'org-nusantara', name: 'Poisoned demo event' }],
  22  |     participants: [],
  23  |     registrations: [],
  24  |     certificates: [],
  25  |     activity: [],
  26  |   });
  27  | 
  28  |   await page.addInitScript((state) => {
  29  |     localStorage.setItem('eventcert.demo.organization', 'org-kreasi');
  30  |     localStorage.setItem('eventcert.demo.role', 'staff');
  31  |     localStorage.setItem('eventcert.demo.v1', state);
  32  |   }, demoState);
  33  |   page.on('request', (request) => {
  34  |     const url = new URL(request.url());
  35  |     if (request.resourceType() === 'xhr' || request.resourceType() === 'fetch') apiRequests.push(request.url());
  36  |     if (url.pathname.includes('/services/api/') || /\/assets\/api-[^/]+\.js$/.test(url.pathname)) adapterRequests.push(request.url());
  37  |   });
  38  |   page.on('pageerror', (error) => pageErrors.push(error.message));
  39  | 
  40  |   await page.goto(`${process.env.API_MODE_ORIGIN!.replace(/\/$/, '')}/events`);
  41  |   await expect(page.getByText(/Public registration gagal karena koneksi API tidak tersedia/)).toBeVisible();
  42  |   await expect(page.getByText('Poisoned demo event')).toHaveCount(0);
  43  |   await expect.poll(() => apiRequests.length).toBeGreaterThan(0);
  44  |   expect(apiRequests.some((url) => new URL(url).pathname.endsWith('/public/events'))).toBe(true);
  45  |   expect(adapterRequests.length).toBeGreaterThan(0);
  46  |   expect(pageErrors).toEqual([]);
  47  |   await expect.poll(() => page.evaluate(() => ({
  48  |     organization: localStorage.getItem('eventcert.demo.organization'),
  49  |     role: localStorage.getItem('eventcert.demo.role'),
  50  |     state: localStorage.getItem('eventcert.demo.v1'),
  51  |   }))).toEqual({ organization: 'org-kreasi', role: 'staff', state: demoState });
  52  | });
  53  | 
  54  | test('API attendance workspace does not expose demo fixtures when the API is unavailable', async ({ page }) => {
  55  |   const requests: string[] = [];
  56  |   const adapterRequests: string[] = [];
  57  |   const pageErrors: string[] = [];
  58  |   await page.addInitScript(() => localStorage.setItem('eventcert.demo.v1', JSON.stringify({
  59  |     version: 2,
  60  |     events: [{ id: 'evt-summit', name: 'Poisoned demo event' }],
  61  |     participants: [], registrations: [], attendances: [], certificates: [], activity: [],
  62  |   })));
  63  |   await page.route('**/api/v1/organizations', (route) => route.fulfill({ json: { data: [{ id: 'org-nusantara', slug: 'org-nusantara', name: 'Nusantara API Workspace', initials: 'NT', accent: '#2563eb' }] } }));
  64  |   await page.route('**/api/v1/organizations/org-nusantara/events/evt-summit', (route) => route.fulfill({ json: { data: {
  65  |     id: 'evt-summit', organizationId: 'org-nusantara', name: 'API Summit', slug: 'api-summit', summary: 'API event fixture', status: 'published',
  66  |     startsAt: '2027-04-10T09:00:00+07:00', endsAt: '2027-04-10T16:00:00+07:00', registrationClosesAt: '2027-04-09T23:59:00+07:00',
  67  |     capacity: 50, location: 'Jakarta', organizer: 'API Organizer', category: 'Conference', registrationCount: 0, attendanceCount: 0,
  68  |   } } }));
  69  |   await page.route('**/api/v1/organizations/org-nusantara/events/evt-summit/attendance**', (route) => route.fulfill({ status: 404, json: { message: 'Not found' } }));
  70  |   page.on('request', (request) => {
  71  |     const url = new URL(request.url());
  72  |     if (request.resourceType() === 'xhr' || request.resourceType() === 'fetch') requests.push(request.url());
  73  |     if (url.pathname.includes('/services/api/') || /\/assets\/api-[^/]+\.js$/.test(url.pathname)) adapterRequests.push(request.url());
  74  |   });
  75  |   page.on('pageerror', (error) => pageErrors.push(error.message));
  76  |   await mockApiSession(page, 'org-nusantara');
  77  |   await page.goto(`${process.env.API_MODE_ORIGIN!.replace(/\/$/, '')}/demo/events/evt-summit/attendance`);
  78  |   await expect(page.getByRole('heading', { name: 'Check-in' })).toBeVisible();
  79  |   await expect(page.getByRole('alert')).toContainText('Attendance V2 API belum tersedia');
  80  |   await expect(page.getByText('Poisoned demo event')).toHaveCount(0);
  81  |   expect(requests.some((url) => new URL(url).pathname.endsWith('/organizations'))).toBe(true);
  82  |   expect(requests.some((url) => new URL(url).pathname.endsWith('/events/evt-summit/attendance'))).toBe(true);
  83  |   expect(adapterRequests.length).toBeGreaterThan(0);
  84  |   expect(pageErrors).toEqual([]);
  85  |   await expect.poll(() => page.evaluate(() => localStorage.getItem('eventcert.demo.v1'))).toContain('Poisoned demo event');
  86  | });
  87  | 
  88  | test('API certificate workspace stays on API adapter and reports missing V2 endpoints without demo fallback', async ({ page }) => {
  89  |   const requests: string[] = [];
  90  |   const demoState = JSON.stringify({ version: 2, events: [{ id: 'poison', name: 'Poisoned demo event' }], participants: [], registrations: [], attendances: [], certificates: [], activity: [] });
  91  |   await page.addInitScript((state) => localStorage.setItem('eventcert.demo.v1', state), demoState);
  92  |   await page.route('**/api/v1/organizations', (route) => route.fulfill({ json: { data: [{ id: 'org-nusantara', slug: 'org-nusantara', name: 'API Workspace', initials: 'AW', accent: '#2563eb' }] } }));
  93  |   await page.route('**/api/v1/organizations/org-nusantara/certificates**', (route) => route.fulfill({ status: 404, json: { message: 'Not found' } }));
  94  |   page.on('request', (request) => { if (['xhr', 'fetch'].includes(request.resourceType())) requests.push(request.url()); });
  95  |   await mockApiSession(page, 'org-nusantara');
  96  |   await page.goto(`${process.env.API_MODE_ORIGIN!.replace(/\/$/, '')}/demo/certificates`);
> 97  |   await expect(page.getByText('Certificate V2 API belum tersedia pada backend Laravel.').first()).toBeVisible();
      |                                                                                                   ^ Error: expect(locator).toBeVisible() failed
  98  |   await expect(page.getByText('Poisoned demo event')).toHaveCount(0);
  99  |   expect(requests.some((url) => new URL(url).pathname.endsWith('/organizations/org-nusantara/certificates'))).toBe(true);
  100 |   expect(requests.some((url) => new URL(url).pathname.endsWith('/organizations/org-nusantara/certificates/eligibility'))).toBe(true);
  101 |   await expect.poll(() => page.evaluate(() => localStorage.getItem('eventcert.demo.v1'))).toBe(demoState);
  102 | });
  103 | 
```