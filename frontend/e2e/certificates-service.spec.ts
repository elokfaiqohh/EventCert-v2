import { expect, test } from '@playwright/test';
import { seedCertificates } from '../src/v2/data/fixtures';
import { createDemoServices } from '../src/v2/services/demo';
import { updateDemoState } from '../src/v2/services/demo/store';

const ORG = 'org-nusantara';

test('service prevents duplicate issuance, enforces eligibility relations, and blocks revoked PDF downloads', async () => {
  const services = createDemoServices();
  await services.demoActions?.reset();

  const pending = seedCertificates.find((certificate) => certificate.organizationId === ORG && certificate.status === 'pending')!;
  const first = await services.certificates.issue(pending.registrationId, ORG);
  const second = await services.certificates.issue(pending.registrationId, ORG);
  expect(second.id).toBe(first.id);
  expect(second.certificateNumber).toBe(first.certificateNumber);
  expect(second.verificationCode).toBe(first.verificationCode);
  const records = await services.certificates.list(ORG);
  expect(records.filter((certificate) => certificate.registrationId === pending.registrationId)).toHaveLength(1);

  const issuedEligibility = (await services.certificates.eligibility(ORG)).find((item) => item.registrationId === pending.registrationId)!;
  expect(issuedEligibility.eligible).toBe(false);
  expect(issuedEligibility.reason).toBe('Sertifikat sudah diterbitkan.');

  const missingAttendance = (await services.certificates.eligibility(ORG)).find((item) => item.reason === 'Peserta belum memiliki catatan kehadiran.')!;
  expect(missingAttendance).toBeTruthy();
  await expect(services.certificates.issue(missingAttendance.registrationId, ORG)).rejects.toThrow('Peserta belum memiliki catatan kehadiran.');

  const incompleteRegistration = (await services.certificates.eligibility(ORG)).find((item) => item.eventName === 'Nusantara Product Summit' && item.reason === 'Peserta belum memiliki catatan kehadiran.')!;
  updateDemoState((state) => ({
    ...state,
    attendances: [{ id: 'attendance-incomplete-test', organizationId: ORG, eventId: 'evt-summit', registrationId: incompleteRegistration.registrationId, checkedInAt: '2027-04-10T10:00:00+07:00', method: 'manual' }, ...state.attendances],
  }));
  const incompleteRow = (await services.certificates.eligibility(ORG)).find((item) => item.registrationId === incompleteRegistration.registrationId)!;
  expect(incompleteRow.reason).toBe('Event belum berstatus completed.');
  await expect(services.certificates.issue(incompleteRegistration.registrationId, ORG)).rejects.toThrow('Event belum berstatus completed.');

  const unrelatedPending = seedCertificates.find((certificate) => certificate.organizationId === ORG && certificate.status === 'pending' && certificate.registrationId !== pending.registrationId)!;
  updateDemoState((state) => ({
    ...state,
    attendances: state.attendances.map((attendance) => attendance.registrationId === unrelatedPending.registrationId ? { ...attendance, organizationId: 'org-kreasi' } : attendance),
  }));
  const inconsistentRow = (await services.certificates.eligibility(ORG)).find((item) => item.registrationId === unrelatedPending.registrationId)!;
  expect(inconsistentRow.eligible).toBe(false);
  expect(inconsistentRow.reason).toBe('Relasi organisasi atau event tidak konsisten.');
  await expect(services.certificates.issue(unrelatedPending.registrationId, ORG)).rejects.toThrow('Relasi organisasi atau event tidak konsisten.');

  await expect(services.certificates.revoke(first.id, ORG, 'abc')).rejects.toThrow(/minimal 5 karakter/i);
  const revoked = await services.certificates.revoke(first.id, ORG, 'Duplicate participant record');
  expect(revoked.status).toBe('revoked');
  expect(revoked.revokedAt).toBeTruthy();
  expect(revoked.revokedReason).toBe('Duplicate participant record');
  expect((await services.certificates.list(ORG)).some((certificate) => certificate.id === first.id && certificate.status === 'revoked')).toBe(true);
  await expect(services.certificates.downloadPdf(first.id, ORG)).rejects.toThrow(/tidak dapat diunduh sebagai dokumen valid/i);
  await expect(services.certificates.issue(pending.registrationId, ORG)).rejects.toThrow(/dicabut tidak dapat diterbitkan ulang/i);
  expect((await services.certificates.verify(first.verificationCode))?.status).toBe('revoked');
});
