import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

const origin = process.env.API_E2E_ORIGIN;
const apiUrl = process.env.API_E2E_API_URL;
const email = process.env.API_E2E_EMAIL;
const password = process.env.API_E2E_PASSWORD;

test.skip(!origin || !apiUrl || !email || !password, 'Set API_E2E_ORIGIN, API_E2E_API_URL, API_E2E_EMAIL, and API_E2E_PASSWORD to run against a real Laravel backend.');
test.setTimeout(120_000);

async function login(page: Page) {
  await page.goto(`${origin}/login`);
  await expect(page.getByRole('heading', { name: /Masuk ke/ })).toBeVisible();
  await page.getByLabel('Email').fill(email!);
  await page.getByLabel('Password').fill(password!);
  await page.getByRole('button', { name: 'Masuk ke workspace' }).click();
  await expect(page).toHaveURL(/\/demo\/dashboard$/);
  await expect(page.getByRole('heading', { name: /Integration Admin/ })).toBeVisible();
  await expect(page.locator('.workspace-mini strong')).toHaveText('Integration Org');
}

test('real Laravel API login, workspace navigation, and public registration flow', async ({ page }) => {
  const unauthorized = await page.request.get(`${apiUrl}/organizations`, { headers: { Accept: 'application/json' } });
  expect(unauthorized.status()).toBe(401);

  await login(page);

  await page.getByRole('link', { name: 'Events', exact: true }).click();
  await expect(page.getByText('Integration Open Event').first()).toBeVisible();

  await page.goto(`${origin}/events`);
  await expect(page.getByRole('link', { name: 'Integration Open Event' }).first()).toBeVisible();
  await page.getByRole('link', { name: 'Integration Open Event' }).first().click();
  await page.getByRole('link', { name: /Daftar sekarang/ }).click();

  const participantEmail = `citra-${Date.now()}@integration.test`;
  await page.getByLabel('Nama peserta').fill('Citra Integration');
  await page.getByLabel('Email').fill(participantEmail);
  const registrationResponse = page.waitForResponse((response) => response.url().includes('/public/events/integration-open-event/registrations') && response.request().method() === 'POST');
  await page.getByRole('button', { name: /Konfirmasi pendaftaran/ }).click();
  const response = await registrationResponse;
  expect(response.status()).toBe(201);
  const registration = (await response.json()).data;
  expect(registration.participant).toMatchObject({ name: 'Citra Integration', email: participantEmail });
  expect(registration.checkInToken).toBeTruthy();

  await expect(page.getByRole('heading', { name: 'Tempat Anda sudah diamankan, Citra Integration.' })).toBeVisible();
  await expect(page.getByText(/QR memuat token check-in terpisah/)).toBeVisible();
  await page.goto(`${origin}/registration/confirmation/${encodeURIComponent(registration.registrationCode)}`);
  await expect(page.getByRole('heading', { name: 'Tempat Anda sudah diamankan, Citra Integration.' })).toBeVisible();
  await expect(page.getByText(registration.registrationCode)).toBeVisible();
});

test('real Laravel API attendance, certificate PDF, revocation, and public verification flow', async ({ page }) => {
  await login(page);

  const lookup = await page.evaluate(async (base) => {
    const response = await fetch(`${base}/organizations/integration-org/events?search=Integration%20Open%20Event`, { headers: { Accept: 'application/json' }, credentials: 'include' });
    return { status: response.status, body: await response.json() };
  }, apiUrl!);
  expect(lookup.status).toBe(200);
  const openEvent = lookup.body.data.find((event: { slug: string }) => event.slug === 'integration-open-event');
  expect(openEvent).toBeTruthy();

  const registrationResponse = await page.request.post(`${apiUrl}/public/events/integration-open-event/registrations`, {
    headers: { Accept: 'application/json' },
    data: { name: 'Citra Attendance', email: `attendance-${Date.now()}@integration.test` },
  });
  expect(registrationResponse.status()).toBe(201);
  const registration = (await registrationResponse.json()).data;

  await page.goto(`${origin}/demo/events/${openEvent.id}/attendance`);
  await expect(page.getByRole('heading', { name: 'Check-in' })).toBeVisible({ timeout: 20_000 });
  await page.getByLabel('Registration code').fill(registration.registrationCode);
  const checkInResponse = page.waitForResponse((response) => response.url().endsWith('/attendance/manual-check-in') && response.request().method() === 'POST');
  await page.getByRole('button', { name: 'Check-in manual' }).click();
  expect((await checkInResponse).status()).toBe(200);
  await expect(page.getByText('Citra Attendance berhasil check-in.')).toBeVisible();
  await expect(page.getByText('Sudah hadir').first()).toBeVisible();

  await page.goto(`${origin}/demo/certificates`);
  await expect(page.getByText('Budi Integration').first()).toBeVisible({ timeout: 20_000 });
  const issueResponse = page.waitForResponse((response) => response.url().includes('/organizations/integration-org/registrations/') && response.url().endsWith('/certificate') && response.request().method() === 'POST');
  await page.getByRole('button', { name: 'Issue certificate' }).click();
  const issue = await issueResponse;
  expect([200, 201]).toContain(issue.status());
  const certificate = (await issue.json()).data;
  expect(certificate.status).toBe('issued');
  await expect(page.getByRole('dialog', { name: /Certificate preview/ })).toBeVisible();

  await page.goto(`${origin}/demo/certificates`);
  const row = page.locator('tr', { hasText: certificate.certificateNumber });
  await expect(row).toBeVisible();
  const downloadPromise = page.waitForEvent('download');
  await row.getByRole('button', { name: /PDF/ }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe(`eventcert-${certificate.certificateNumber}.pdf`);
  const downloadPath = await download.path();
  expect(downloadPath).toBeTruthy();
  expect(readFileSync(downloadPath!).subarray(0, 5).toString()).toBe('%PDF-');

  await page.goto(`${origin}/verify?code=${encodeURIComponent(certificate.verificationCode)}`);
  await expect(page.getByText(/Valid/).first()).toBeVisible();
  await expect(page.getByText('Budi Integration').first()).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText('budi@integration.test')).toHaveCount(0);

  await page.goto(`${origin}/demo/certificates`);
  const issuedRow = page.locator('tr', { hasText: certificate.certificateNumber });
  await issuedRow.getByRole('button', { name: 'Revoke' }).click();
  const dialog = page.getByRole('dialog', { name: 'Revoke certificate' });
  await dialog.getByLabel(/Reason/).fill('Integration revocation reason');
  const revokeResponse = page.waitForResponse((response) => response.url().endsWith('/revoke') && response.request().method() === 'POST');
  await dialog.getByRole('button', { name: 'Revoke certificate' }).click();
  expect((await revokeResponse).status()).toBe(200);
  await expect(page.getByText('Sertifikat dicabut.')).toBeVisible();
  await expect(issuedRow.getByText('Revoked')).toBeVisible();

  await page.goto(`${origin}/verify?code=${encodeURIComponent(certificate.verificationCode)}`);
  await expect(page.getByText('Revoked').first()).toBeVisible();
  await expect(page.getByText('Budi Integration').first()).toBeVisible({ timeout: 20_000 });
});
