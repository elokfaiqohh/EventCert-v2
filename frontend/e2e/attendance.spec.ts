import { expect, test } from '@playwright/test';
import QRCode from 'qrcode';
import { seedActivity, seedCertificates, seedEvents, seedParticipants, seedRegistrations } from '../src/v2/data/fixtures';

const watchDemoNetwork = (page: import('@playwright/test').Page) => {
  const appRequests: string[] = [];
  const errors: string[] = [];
  page.on('request', (request) => {
    const url = new URL(request.url());
    if (request.resourceType() === 'xhr' || request.resourceType() === 'fetch' || /\/api(?:\/|$)/.test(url.pathname)) appRequests.push(request.url());
  });
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  return { appRequests, errors };
};

async function uploadQr(page: import('@playwright/test').Page, dataUrl: string) {
  const buffer = Buffer.from(dataUrl.slice(dataUrl.indexOf(',') + 1), 'base64');
  await page.getByLabel('Scan QR dari gambar').setInputFiles({ name: 'check-in-qr.png', mimeType: 'image/png', buffer });
}

async function publicRegistrationQr(page: import('@playwright/test').Page, name: string, email: string) {
  await page.goto('/events/nusantara-product-summit/register');
  await page.getByLabel('Nama peserta').fill(name);
  await page.getByLabel('Email').fill(email);
  await page.getByRole('button', { name: 'Konfirmasi pendaftaran' }).click();
  const qr = page.getByTestId('checkin-qr');
  await expect(qr).toBeVisible();
  const image = await qr.getAttribute('src');
  expect(image).toMatch(/^data:image\/png;base64,/);
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('link', { name: 'Simpan QR' }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/^eventcert-checkin-.*\.png$/);
  await page.getByRole('button', { name: 'Perbesar QR check-in' }).click();
  await expect(page.getByRole('dialog', { name: /QR check-in/ })).toBeVisible();
  await page.getByRole('button', { name: 'Tutup QR' }).click();
  return image!;
}

test('generated QR decodes to a private token, checks in the right registration, and persists attendance', async ({ page }) => {
  const runtime = watchDemoNetwork(page);
  const personName = 'QR Scanner Participant';
  const email = 'qr-scanner.phase2@example.test';
  const qrImage = await publicRegistrationQr(page, personName, email);
  const receiptCode = await page.locator('.confirmation-card dl code').textContent();
  const state = await page.evaluate(() => JSON.parse(localStorage.getItem('eventcert.demo.v1')!));
  const participant = state.participants.find((item: { email: string }) => item.email === email);
  const registration = state.registrations.find((item: { publicCode: string }) => item.publicCode === receiptCode);
  expect(registration.checkInToken).toMatch(/^[0-9a-f-]{36}$/i);
  expect(registration.checkInToken).not.toBe(receiptCode);
  expect(registration.checkInToken).not.toContain(personName.toLowerCase());
  expect(registration.checkInToken).not.toContain(email);
  expect(participant.email).toBe(email);

  await page.goto('/demo/events/evt-summit/attendance');
  await uploadQr(page, qrImage);
  await expect(page.getByRole('status').filter({ hasText: 'QR Scanner Participant berhasil check-in.' })).toBeVisible();
  const attendeeRow = page.locator('tbody tr').filter({ hasText: receiptCode! });
  await expect(attendeeRow).toContainText('QR scan');
  await expect(attendeeRow).toContainText('Sudah hadir');
  await expect(page.locator('.attendance-count')).toContainText(/1\s*\/\s*18 hadir/);
  const checkedState = await page.evaluate(() => JSON.parse(localStorage.getItem('eventcert.demo.v1')!));
  const attendance = checkedState.attendances.find((item: { registrationId: string }) => item.registrationId === registration.id);
  expect(attendance).toMatchObject({ eventId: 'evt-summit', registrationId: registration.id, method: 'qr' });
  expect(attendance.checkedInAt).toBeTruthy();

  await uploadQr(page, qrImage);
  await expect(page.getByRole('status').filter({ hasText: 'sudah check-in sebelumnya' })).toBeVisible();
  await page.reload();
  await expect(page.locator('tbody tr').filter({ hasText: receiptCode! })).toContainText('QR scan');
  expect(runtime.appRequests).toEqual([]);
  expect(runtime.errors).toEqual([]);
});

test('QR for another event is rejected without recording attendance', async ({ page }) => {
  const runtime = watchDemoNetwork(page);
  const qrImage = await publicRegistrationQr(page, 'Wrong Event Candidate', 'wrong-event.phase2@example.test');
  await page.goto('/demo/events/evt-accessibility/attendance');
  await uploadQr(page, qrImage);
  await expect(page.getByRole('alert')).toHaveText('QR ini terdaftar untuk event lain.');
  const state = await page.evaluate(() => JSON.parse(localStorage.getItem('eventcert.demo.v1')!));
  expect(state.attendances.some((item: { eventId: string; registrationId: string }) => item.eventId === 'evt-accessibility' && item.registrationId.startsWith('reg-'))).toBe(false);
  expect(runtime.appRequests).toEqual([]);
  expect(runtime.errors).toEqual([]);
});

test('invalid QR payload is rejected by the decoder-backed scanner flow', async ({ page }) => {
  const runtime = watchDemoNetwork(page);
  const qrImage = await QRCode.toDataURL('not-a-valid-check-in-token', { errorCorrectionLevel: 'Q', width: 360 });
  await page.goto('/demo/events/evt-summit/attendance');
  await uploadQr(page, qrImage);
  await expect(page.getByRole('alert')).toHaveText('Token QR atau registration code tidak valid.');
  const state = await page.evaluate(() => JSON.parse(localStorage.getItem('eventcert.demo.v1')!));
  expect(state.attendances).toHaveLength(seedRegistrations.filter((item) => item.checkedInAt).length);
  expect(runtime.appRequests).toEqual([]);
  expect(runtime.errors).toEqual([]);
});

test('cancelled registration QR is rejected', async ({ page }) => {
  const runtime = watchDemoNetwork(page);
  const registrations = structuredClone(seedRegistrations);
  const registration = registrations.find((item) => item.eventId === 'evt-summit' && item.status === 'registered')!;
  const token = '3d0d4d3a-45d2-4cd5-aacf-170504701cb5';
  registration.checkInToken = token;
  registration.checkInTokenExpiresAt = '2027-04-10T16:00:00+07:00';
  registration.checkInTokenRevokedAt = new Date().toISOString();
  registration.status = 'cancelled';
  registration.cancelledAt = new Date().toISOString();
  await page.addInitScript((state) => localStorage.setItem('eventcert.demo.v1', JSON.stringify(state)), {
    version: 1, events: structuredClone(seedEvents), participants: structuredClone(seedParticipants), registrations,
    certificates: structuredClone(seedCertificates), activity: structuredClone(seedActivity),
  });
  const qrImage = await QRCode.toDataURL(token, { errorCorrectionLevel: 'Q', width: 360 });
  await page.goto('/demo/events/evt-summit/attendance');
  await uploadQr(page, qrImage);
  await expect(page.getByRole('alert')).toHaveText('Registration ini telah dibatalkan.');
  expect(runtime.appRequests).toEqual([]);
  expect(runtime.errors).toEqual([]);
});

test('waitlisted registration is not eligible for check-in', async ({ page }) => {
  const runtime = watchDemoNetwork(page);
  await page.goto('/demo/events/evt-summit/attendance');
  await expect.poll(() => page.evaluate(() => Boolean(localStorage.getItem('eventcert.demo.v1')))).toBe(true);
  const state = await page.evaluate(() => JSON.parse(localStorage.getItem('eventcert.demo.v1')!));
  const registration = state.registrations.find((item: { eventId: string; status: string }) => item.eventId === 'evt-summit' && item.status === 'waitlisted');
  const qrImage = await QRCode.toDataURL(registration.checkInToken, { errorCorrectionLevel: 'Q', width: 360 });
  await uploadQr(page, qrImage);
  await expect(page.getByRole('alert')).toContainText('tidak memenuhi syarat check-in');
  expect(runtime.appRequests).toEqual([]);
  expect(runtime.errors).toEqual([]);
});

test('manual registration-code check-in creates an attendance record with manual method', async ({ page }) => {
  const runtime = watchDemoNetwork(page);
  await page.goto('/demo/events/evt-summit/attendance');
  await expect.poll(() => page.evaluate(() => Boolean(localStorage.getItem('eventcert.demo.v1')))).toBe(true);
  const state = await page.evaluate(() => JSON.parse(localStorage.getItem('eventcert.demo.v1')!));
  const registration = state.registrations.find((item: { eventId: string; status: string }) => item.eventId === 'evt-summit' && item.status === 'registered' && !item.checkedInAt);
  await page.getByLabel('Registration code').fill(registration.publicCode);
  await page.getByRole('button', { name: 'Check-in manual' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'berhasil check-in' })).toBeVisible();
  const row = page.locator('tbody tr').filter({ hasText: registration.publicCode });
  await expect(row).toContainText('Manual');
  await expect(page.locator('.attendance-count')).toContainText(/1\s*\/\s*17 hadir/);
  const updated = await page.evaluate(() => JSON.parse(localStorage.getItem('eventcert.demo.v1')!));
  expect(updated.attendances.find((item: { registrationId: string }) => item.registrationId === registration.id)).toMatchObject({ registrationId: registration.id, eventId: 'evt-summit', method: 'manual' });
  expect(runtime.appRequests).toEqual([]);
  expect(runtime.errors).toEqual([]);
});

test('camera permission denial offers manual fallback', async ({ page }) => {
  const runtime = watchDemoNetwork(page);
  await page.addInitScript(() => Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: {
    enumerateDevices: () => Promise.resolve([{ kind: 'videoinput', deviceId: 'test-camera', label: 'Test camera', groupId: 'test' }]),
    getUserMedia: () => Promise.reject(new DOMException('Permission denied', 'NotAllowedError')),
  } }));
  await page.goto('/demo/events/evt-summit/attendance');
  await page.getByRole('button', { name: 'Mulai kamera' }).click();
  await expect(page.getByRole('alert')).toContainText('Izin kamera ditolak');
  await expect(page.getByLabel('Registration code')).toBeVisible();
  expect(runtime.appRequests).toEqual([]);
  expect(runtime.errors).toEqual([]);
});

test('missing camera is reported with manual fallback', async ({ page }) => {
  const runtime = watchDemoNetwork(page);
  await page.addInitScript(() => Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: {
    enumerateDevices: () => Promise.resolve([{ kind: 'videoinput', deviceId: 'test-camera', label: 'Test camera', groupId: 'test' }]),
    getUserMedia: () => Promise.reject(new DOMException('No camera', 'NotFoundError')),
  } }));
  await page.goto('/demo/events/evt-summit/attendance');
  await page.getByRole('button', { name: 'Mulai kamera' }).click();
  await expect(page.getByRole('alert')).toContainText('Kamera tidak ditemukan');
  expect(runtime.appRequests).toEqual([]);
  expect(runtime.errors).toEqual([]);
});

test('camera scanner requires a secure context', async ({ page }) => {
  const runtime = watchDemoNetwork(page);
  await page.addInitScript(() => Object.defineProperty(window, 'isSecureContext', { configurable: true, value: false }));
  await page.goto('/demo/events/evt-summit/attendance');
  await page.getByRole('button', { name: 'Mulai kamera' }).click();
  await expect(page.getByRole('alert')).toContainText('memerlukan HTTPS atau localhost');
  expect(runtime.appRequests).toEqual([]);
  expect(runtime.errors).toEqual([]);
});
