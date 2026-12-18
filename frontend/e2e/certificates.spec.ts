import { expect, test } from '@playwright/test';
import { seedActivity, seedCertificates, seedEvents, seedParticipants, seedRegistrations } from '../src/v2/data/fixtures';

function monitor(page: import('@playwright/test').Page) {
  const appRequests: string[] = [];
  const errors: string[] = [];
  page.on('request', (request) => {
    if (['xhr', 'fetch'].includes(request.resourceType())) appRequests.push(request.url());
  });
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  return { appRequests, errors };
}

const demoState = () => ({ version: 1, events: structuredClone(seedEvents), participants: structuredClone(seedParticipants), registrations: structuredClone(seedRegistrations), certificates: structuredClone(seedCertificates), activity: structuredClone(seedActivity) });

test('eligible participant receives a persistent, searchable PDF certificate and revocation persists', async ({ page }) => {
  const runtime = monitor(page);
  const pending = seedCertificates.find((certificate) => certificate.organizationId === 'org-nusantara' && certificate.status === 'pending')!;
  await page.addInitScript((state) => { if (!localStorage.getItem('eventcert.demo.v1')) localStorage.setItem('eventcert.demo.v1', JSON.stringify(state)); }, demoState());
  await page.goto('/demo/certificates');
  await expect(page.getByRole('heading', { name: 'Certificates' })).toBeVisible();
  const eligibilityRow = page.locator('tbody tr').filter({ hasText: pending.participantName }).filter({ hasText: pending.eventName }).first();
  await eligibilityRow.getByRole('button', { name: 'Issue certificate' }).click();
  const preview = page.getByRole('dialog', { name: /Certificate preview/ });
  await expect(preview).toBeVisible();
  const previewImage = preview.getByRole('img', { name: `Certificate for ${pending.participantName}` });
  await expect(previewImage).toBeVisible();
  const previewSvg = decodeURIComponent((await previewImage.getAttribute('src'))!.split(',')[1]);
  expect(previewSvg).toContain(pending.participantName);
  expect(previewSvg).toContain(pending.eventName);
  expect(previewSvg).toContain(certificateCodePattern);
  await page.getByRole('button', { name: 'Tutup dialog' }).click();

  const issuedState = await page.evaluate(() => JSON.parse(localStorage.getItem('eventcert.demo.v1')!));
  const certificate = issuedState.certificates.find((item: { registrationId: string }) => item.registrationId === pending.registrationId);
  expect(certificate.status).toBe('issued');
  expect(certificate.issuedAt).toBeTruthy();
  expect(certificate.verificationCode).toMatch(/^ECV-[0-9a-f]{8}-[0-9a-f-]{27}$/i);
  expect(certificate.certificateNumber).not.toMatch(/-\d{5}$/);
  expect(issuedState.activity[0].title).toBe('Certificate issued');

  const recordRow = page.locator('tbody tr').filter({ hasText: certificate.certificateNumber });
  const downloadPromise = page.waitForEvent('download');
  await recordRow.getByRole('button', { name: 'PDF' }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe(`eventcert-${certificate.certificateNumber}.pdf`);
  const stream = await download.createReadStream();
  const chunks: Buffer[] = [];
  for await (const chunk of stream) chunks.push(Buffer.from(chunk));
  const bytes = Buffer.concat(chunks);
  expect(bytes.subarray(0, 5).toString()).toBe('%PDF-');
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const document = await pdfjs.getDocument({ data: new Uint8Array(bytes), disableFontFace: true, useSystemFonts: true }).promise;
  expect(document.numPages).toBe(1);
  const pdfPage = await document.getPage(1);
  const viewport = pdfPage.getViewport({ scale: 1 });
  expect(viewport.width).toBeGreaterThan(viewport.height);
  const text = (await pdfPage.getTextContent()).items.map((item) => 'str' in item ? item.str : '').join(' ');
  for (const value of [certificate.participantName, certificate.eventName, certificate.certificateNumber, certificate.verificationCode]) expect(text).toContain(value);

  await page.reload();
  await expect(page.locator('tbody tr').filter({ hasText: certificate.certificateNumber }).getByRole('button', { name: 'PDF' })).toBeVisible();
  const persistedState = await page.evaluate(() => JSON.parse(localStorage.getItem('eventcert.demo.v1')!));
  expect(persistedState.certificates.filter((item: { registrationId: string }) => item.registrationId === pending.registrationId)).toHaveLength(1);

  await recordRow.getByRole('button', { name: 'Revoke' }).click();
  const revokeDialog = page.getByRole('dialog', { name: 'Revoke certificate' });
  await expect(revokeDialog.getByRole('button', { name: 'Revoke certificate' })).toBeDisabled();
  await revokeDialog.getByLabel('Reason (minimum 5 characters)').fill('Duplicate record');
  await revokeDialog.getByRole('button', { name: 'Revoke certificate' }).click();
  await expect(recordRow.getByText('Revoked', { exact: true })).toBeVisible();
  const revokedState = await page.evaluate(() => JSON.parse(localStorage.getItem('eventcert.demo.v1')!));
  const revoked = revokedState.certificates.find((item: { id: string }) => item.id === certificate.id);
  expect(revoked.status).toBe('revoked');
  expect(revoked.revokedAt).toBeTruthy();
  expect(revoked.revokedReason).toBe('Duplicate record');
  expect(revokedState.activity[0].title).toBe('Certificate revoked');
  await recordRow.getByRole('link', { name: 'Verify status' }).click();
  await expect(page.getByText('Revoked', { exact: true })).toBeVisible();
  await expect(page.getByText(certificate.participantName)).toBeVisible();
  await expect(page.getByText(certificate.eventName)).toBeVisible();
  await expect(page.getByRole('button', { name: 'PDF' })).toHaveCount(0);
  await page.reload();
  await expect(page.getByText('Revoked', { exact: true })).toBeVisible();
  expect(runtime.appRequests).toEqual([]);
  expect(runtime.errors).toEqual([]);
});

test('service eligibility rejects missing attendance and incomplete events with clear reasons', async ({ page }) => {
  const runtime = monitor(page);
  const state = demoState();
  const missingAttendance = state.registrations.find((item) => item.eventId === 'evt-data' && item.status === 'registered')!;
  missingAttendance.checkedInAt = null;
  state.certificates = state.certificates.filter((item) => item.registrationId !== missingAttendance.id);
  const incompleteEventRegistration = state.registrations.find((item) => item.eventId === 'evt-summit' && item.status === 'registered')!;
  incompleteEventRegistration.checkedInAt = '2027-04-10T10:00:00+07:00';
  await page.addInitScript((value) => localStorage.setItem('eventcert.demo.v1', JSON.stringify(value)), state);
  await page.goto('/demo/certificates');
  const missingParticipant = seedParticipants.find((item) => item.id === missingAttendance.participantId)!;
  const noAttendanceRow = page.locator('tbody tr').filter({ hasText: missingParticipant.name }).filter({ hasText: 'Jakarta Data Workshop' });
  await expect(noAttendanceRow).toContainText('Peserta belum memiliki catatan kehadiran');
  await expect(noAttendanceRow.getByRole('button', { name: 'Issue certificate' })).toHaveCount(0);
  const incompleteParticipant = seedParticipants.find((item) => item.id === incompleteEventRegistration.participantId)!;
  const incompleteRow = page.locator('tbody tr').filter({ hasText: incompleteParticipant.name }).filter({ hasText: 'Nusantara Product Summit' });
  await expect(incompleteRow).toContainText('Event belum berstatus completed');
  expect(runtime.appRequests).toEqual([]);
  expect(runtime.errors).toEqual([]);
});

test('long participant names fit the preview and stay complete in the PDF', async ({ page }) => {
  const runtime = monitor(page);
  const state = demoState();
  const pending = state.certificates.find((certificate) => certificate.organizationId === 'org-nusantara' && certificate.status === 'pending')!;
  const registration = state.registrations.find((item) => item.id === pending.registrationId)!;
  const participant = state.participants.find((item) => item.id === registration.participantId)!;
  const longName = 'Dr. Raden Ajeng Salsabila Kusumawardhani Prameswari, S.Kom., M.T.';
  participant.name = longName;
  await page.addInitScript((value) => { if (!localStorage.getItem('eventcert.demo.v1')) localStorage.setItem('eventcert.demo.v1', JSON.stringify(value)); }, state);
  await page.goto('/demo/certificates');
  const eligibilityRow = page.locator('tbody tr').filter({ hasText: longName }).filter({ hasText: pending.eventName }).first();
  await eligibilityRow.getByRole('button', { name: 'Issue certificate' }).click();
  const preview = page.getByRole('dialog', { name: /Certificate preview/ });
  const previewImage = preview.getByRole('img', { name: `Certificate for ${longName}` });
  await expect(previewImage).toBeVisible();
  const previewSvg = decodeURIComponent((await previewImage.getAttribute('src'))!.split(',')[1]);
  expect(previewSvg).toContain('Dr. Raden Ajeng Salsabila');
  expect(previewSvg).toContain('Kusumawardhani');
  expect(previewSvg).toContain('Prameswari');
  expect(previewSvg.match(/<text[^>]*>Dr\./g)?.length).toBeGreaterThan(0);
  expect(previewSvg).not.toContain('REVOKED');
  await page.getByRole('button', { name: 'Tutup dialog' }).click();

  const issuedState = await page.evaluate(() => JSON.parse(localStorage.getItem('eventcert.demo.v1')!));
  const certificate = issuedState.certificates.find((item: { registrationId: string }) => item.registrationId === pending.registrationId);
  const recordRow = page.locator('tbody tr').filter({ hasText: certificate.certificateNumber });
  const downloadPromise = page.waitForEvent('download');
  await recordRow.getByRole('button', { name: 'PDF' }).click();
  const download = await downloadPromise;
  const stream = await download.createReadStream();
  const chunks: Buffer[] = [];
  for await (const chunk of stream) chunks.push(Buffer.from(chunk));
  const bytes = Buffer.concat(chunks);
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const document = await pdfjs.getDocument({ data: new Uint8Array(bytes), disableFontFace: true, useSystemFonts: true }).promise;
  expect(document.numPages).toBe(1);
  const pdfPage = await document.getPage(1);
  const viewport = pdfPage.getViewport({ scale: 1 });
  expect(viewport.width).toBeGreaterThan(viewport.height);
  const text = (await pdfPage.getTextContent()).items.map((item) => 'str' in item ? item.str : '').join(' ');
  expect(text).toContain(longName);
  expect(text).toContain(certificate.certificateNumber);
  expect(runtime.appRequests).toEqual([]);
  expect(runtime.errors).toEqual([]);
});

const certificateCodePattern = 'VERIFICATION CODE';

test('public verification distinguishes issued and unknown codes without exposing participant contact details', async ({ page }) => {
  const runtime = monitor(page);
  const issued = seedCertificates.find((item) => item.status === 'issued')!;
  await page.addInitScript((state) => localStorage.setItem('eventcert.demo.v1', JSON.stringify(state)), demoState());
  await page.goto(`/verify?code=${encodeURIComponent(issued.verificationCode)}`);
  await expect(page.getByText('Valid · issued')).toBeVisible();
  const publicText = await page.locator('.verify-card').innerText();
  expect(publicText).toContain(issued.participantName);
  expect(publicText).toContain(issued.eventName);
  expect(publicText).not.toContain(seedParticipants.find((item) => item.id === seedRegistrations.find((registration) => registration.id === issued.registrationId)!.participantId)!.email);
  await page.getByLabel('Verification code').fill('ECV-00000000-0000-4000-8000-000000000000');
  await page.getByRole('button', { name: 'Verify' }).click();
  await expect(page.getByText('Invalid or unissued certificate')).toBeVisible();
  expect(runtime.appRequests).toEqual([]);
  expect(runtime.errors).toEqual([]);
});

