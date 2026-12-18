import { expect, test } from '@playwright/test';
import { seedActivity, seedCertificates, seedEvents, seedParticipants, seedRegistrations } from '../src/v2/data/fixtures';

const watchDemoNetwork = (page: import('@playwright/test').Page) => {
  const apiRequests: string[] = [];
  const apiAdapterRequests: string[] = [];
  const errors: string[] = [];
  page.on('request', (request) => {
    const url = new URL(request.url());
    if (request.resourceType() === 'xhr' || request.resourceType() === 'fetch' || /\/api(?:\/|$)/.test(url.pathname)) apiRequests.push(request.url());
    if (url.pathname.includes('/services/api/') || /\/assets\/api-[^/]+\.js$/.test(url.pathname)) apiAdapterRequests.push(request.url());
  });
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  return { apiRequests, apiAdapterRequests, errors };
};

async function seedState(page: import('@playwright/test').Page, overrides: { capacity?: number; opensAt?: string; closesAt?: string; status?: string; cancelledEmail?: string } = {}) {
  const events = structuredClone(seedEvents);
  const summit = events.find((event) => event.slug === 'nusantara-product-summit')!;
  if (overrides.capacity !== undefined) summit.capacity = overrides.capacity;
  if (overrides.opensAt !== undefined) summit.registrationOpensAt = overrides.opensAt;
  if (overrides.closesAt !== undefined) summit.registrationClosesAt = overrides.closesAt;
  if (overrides.status !== undefined) summit.status = overrides.status as typeof summit.status;
  const participants = structuredClone(seedParticipants);
  const registrations = structuredClone(seedRegistrations);
  if (overrides.cancelledEmail) {
    const cancelled = registrations.find((registration) => registration.eventId === summit.id && registration.status === 'registered')!;
    const participant = participants.find((item) => item.id === cancelled.participantId)!;
    participant.email = overrides.cancelledEmail;
    cancelled.status = 'cancelled';
    cancelled.cancelledAt = new Date().toISOString();
  }
  await page.addInitScript((state) => localStorage.setItem('eventcert.demo.v1', JSON.stringify(state)), {
    version: 1, events, participants, registrations,
    certificates: structuredClone(seedCertificates), activity: structuredClone(seedActivity),
  });
}

test('public registration completes, persists, and appears in the organizer workspace with zero API traffic', async ({ page }) => {
  const runtime = watchDemoNetwork(page);
  const email = 'Browser.Registration+phase1@example.test';
  await page.goto('/events');
  await expect(page.getByRole('heading', { name: 'Temukan event berikutnya.' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Nusantara Product Summit' })).toBeVisible();
  await page.getByRole('link', { name: 'Nusantara Product Summit' }).click();
  await expect(page.getByRole('heading', { name: 'Nusantara Product Summit' })).toBeVisible();
  await page.getByRole('link', { name: 'Daftar sekarang' }).click();
  await page.getByLabel('Nama peserta').fill('Phase One Browser Participant');
  await page.getByLabel('Email').fill(`  ${email.toUpperCase()}  `);
  await page.getByRole('button', { name: 'Konfirmasi pendaftaran' }).click();
  await expect(page.getByText('PENDAFTARAN BERHASIL')).toBeVisible();
  await expect(page.getByRole('heading', { name: /Tempat Anda sudah diamankan, Phase One Browser Participant/ })).toBeVisible();
  await expect(page.getByText(email.toLowerCase())).toBeVisible();
  const code = await page.locator('.confirmation-card code').textContent();
  expect(code).toMatch(/^[0-9a-f-]{36}$/i);
  await expect(page.getByTestId('checkin-qr')).toBeVisible();
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('eventcert.demo.v1')!));
  const savedRegistration = stored.registrations.find((registration: { publicCode: string }) => registration.publicCode === code);
  expect(savedRegistration.checkInToken).toMatch(/^[0-9a-f-]{36}$/i);
  expect(savedRegistration.checkInToken).not.toBe(code);
  expect(savedRegistration.checkInToken).not.toContain(email.toLowerCase());
  await page.reload();
  await expect(page.getByText('PENDAFTARAN BERHASIL')).toBeVisible();
  await expect(page.locator('.confirmation-card code')).toHaveText(code!);
  await page.goto('/demo/participants');
  await page.getByRole('textbox', { name: 'Search participants' }).fill(email.toLowerCase());
  await expect(page.getByText(email.toLowerCase(), { exact: true })).toBeVisible();
  const organizerRow = page.locator('tbody tr').filter({ hasText: email.toLowerCase() });
  await organizerRow.getByRole('button', { name: /View Phase One Browser Participant/ }).click();
  await expect(page.getByTestId('checkin-qr')).toBeVisible();
  expect(runtime.apiRequests, 'demo registration must never send application/API HTTP requests').toEqual([]);
  expect(runtime.apiAdapterRequests, 'demo must not dynamically load the API adapter').toEqual([]);
  expect(runtime.errors).toEqual([]);
});

test('registration form shows required field and malformed email errors accessibly', async ({ page }) => {
  const runtime = watchDemoNetwork(page);
  await page.goto('/events/nusantara-product-summit/register');
  await page.getByRole('button', { name: 'Konfirmasi pendaftaran' }).click();
  await expect(page.getByText('Masukkan nama peserta.')).toBeVisible();
  await expect(page.getByText('Masukkan email.')).toBeVisible();
  await page.getByLabel('Nama peserta').fill('Valid Name');
  await page.getByLabel('Email').fill('invalid-email');
  await page.getByRole('button', { name: 'Konfirmasi pendaftaran' }).click();
  await expect(page.getByText('Masukkan alamat email yang valid.')).toBeVisible();
  expect(runtime.apiRequests).toEqual([]);
  expect(runtime.apiAdapterRequests).toEqual([]);
  expect(runtime.errors).toEqual([]);
});

test('duplicate registration is rejected', async ({ page }) => {
  const runtime = watchDemoNetwork(page);
  await page.goto('/events/nusantara-product-summit/register');
  await page.getByLabel('Nama peserta').fill('Duplicate Candidate');
  await page.getByLabel('Email').fill('duplicate.phase1@example.test');
  await page.getByRole('button', { name: 'Konfirmasi pendaftaran' }).click();
  await expect(page.getByText('PENDAFTARAN BERHASIL')).toBeVisible();
  await page.goto('/events/nusantara-product-summit/register');
  await page.getByLabel('Nama peserta').fill('Duplicate Candidate');
  await page.getByLabel('Email').fill(' DUPLICATE.PHASE1@EXAMPLE.TEST ');
  await page.getByRole('button', { name: 'Konfirmasi pendaftaran' }).click();
  await expect(page.getByRole('alert')).toHaveText('Email ini sudah terdaftar untuk event tersebut.');
  expect(runtime.apiRequests).toEqual([]);
  expect(runtime.apiAdapterRequests).toEqual([]);
  expect(runtime.errors).toEqual([]);
});

test('a canceled registration is reactivated without adding a duplicate row', async ({ page }) => {
  const runtime = watchDemoNetwork(page);
  const email = 'reactivate.phase1@example.test';
  await seedState(page, { cancelledEmail: email });
  await page.goto('/events/nusantara-product-summit/register');
  await page.getByLabel('Nama peserta').fill('Reactivated Participant');
  await page.getByLabel('Email').fill(email);
  await page.getByRole('button', { name: 'Konfirmasi pendaftaran' }).click();
  await expect(page.getByText('PENDAFTARAN BERHASIL')).toBeVisible();
  const state = await page.evaluate(() => JSON.parse(localStorage.getItem('eventcert.demo.v1')!));
  const matchingParticipant = state.participants.find((participant: { email: string }) => participant.email === email);
  const matchingRegistrations = state.registrations.filter((registration: { participantId: string; eventId: string }) => registration.participantId === matchingParticipant.id && registration.eventId === 'evt-summit');
  expect(matchingRegistrations).toHaveLength(1);
  expect(matchingRegistrations[0].status).toBe('registered');
  expect(matchingRegistrations[0].publicCode).toMatch(/^[0-9a-f-]{36}$/i);
  expect(runtime.apiRequests).toEqual([]);
  expect(runtime.apiAdapterRequests).toEqual([]);
  expect(runtime.errors).toEqual([]);
});

test('public visibility, event period, and event capacity are enforced', async ({ page }) => {
  const runtime = watchDemoNetwork(page);
  const activeCount = seedRegistrations.filter((item) => item.eventId === 'evt-summit' && item.status === 'registered').length;
  await seedState(page, { capacity: activeCount });
  await page.goto('/events');
  await expect(page.getByRole('link', { name: 'Nusantara Product Summit' })).toHaveCount(0);
  await page.goto('/events/nusantara-product-summit');
  await expect(page.getByText('Kapasitas event telah penuh.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Pendaftaran tidak tersedia' })).toBeDisabled();
  await page.goto('/events/future-skills-ai');
  await expect(page.getByRole('alert')).toContainText('Event publik tidak ditemukan.');
  await seedState(page, { opensAt: '2028-01-01T00:00:00+07:00' });
  await page.goto('/events/nusantara-product-summit');
  await expect(page.getByText('Pendaftaran belum dibuka.')).toBeVisible();
  await seedState(page, { closesAt: '2020-01-01T00:00:00+07:00' });
  await page.goto('/events/nusantara-product-summit');
  await expect(page.getByText('Periode pendaftaran telah berakhir.')).toBeVisible();
  expect(runtime.apiRequests).toEqual([]);
  expect(runtime.apiAdapterRequests).toEqual([]);
  expect(runtime.errors).toEqual([]);
});

test('public event discovery and registration remain usable at mobile width', async ({ page }) => {
  const runtime = watchDemoNetwork(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/events');
  await expect(page.getByRole('heading', { name: 'Temukan event berikutnya.' })).toBeVisible();
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.goto('/events/nusantara-product-summit/register');
  await expect(page.getByLabel('Nama peserta')).toBeVisible();
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  expect(runtime.apiRequests).toEqual([]);
  expect(runtime.apiAdapterRequests).toEqual([]);
  expect(runtime.errors).toEqual([]);
});
