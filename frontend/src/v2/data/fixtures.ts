import type {
  ActivityRecord,
  CertificateRecord,
  DemoIdentity,
  EventRecord,
  Organization,
  ParticipantRecord,
  RegistrationRecord,
} from '../types';

export const organizations: Organization[] = [
  { id: 'org-nusantara', name: 'Nusantara Tech Community', slug: 'nusantara-tech', initials: 'NT', accent: '#2563eb' },
  { id: 'org-kreasi', name: 'Kreasi Digital Lab', slug: 'kreasi-digital', initials: 'KD', accent: '#7c3aed' },
];

export const identities: DemoIdentity[] = [
  { id: 'demo-admin', name: 'Alya Putri', title: 'Workspace administrator', role: 'org_admin', organizationId: 'org-nusantara' },
  { id: 'demo-organizer', name: 'Raka Pratama', title: 'Event organizer', role: 'organizer', organizationId: 'org-nusantara' },
  { id: 'demo-staff', name: 'Nadia Rahman', title: 'Event staff', role: 'staff', organizationId: 'org-nusantara' },
];

export const seedEvents: EventRecord[] = [
  { id: 'evt-summit', organizationId: 'org-nusantara', name: 'Nusantara Product Summit', slug: 'nusantara-product-summit', summary: 'A day of product strategy, design, and technology leadership.', status: 'published', startsAt: '2027-04-10T09:00:00+07:00', endsAt: '2027-04-10T16:00:00+07:00', registrationClosesAt: '2027-04-09T23:59:00+07:00', capacity: 250, location: 'Jakarta Convention Center', organizer: 'Alya Putri', category: 'Conference' },
  { id: 'evt-accessibility', organizationId: 'org-nusantara', name: 'Community Web Accessibility Day', slug: 'web-accessibility-day', summary: 'Practical workshops for building accessible digital products.', status: 'published', startsAt: '2027-02-18T09:00:00+07:00', endsAt: '2027-02-18T15:00:00+07:00', registrationClosesAt: '2027-02-17T18:00:00+07:00', capacity: 120, location: 'M Bloc Space, Jakarta', organizer: 'Raka Pratama', category: 'Workshop' },
  { id: 'evt-data', organizationId: 'org-nusantara', name: 'Jakarta Data Workshop', slug: 'jakarta-data-workshop', summary: 'A hands-on introduction to trustworthy analytics.', status: 'completed', startsAt: '2026-11-21T09:00:00+07:00', endsAt: '2026-11-21T14:00:00+07:00', registrationClosesAt: '2026-11-20T18:00:00+07:00', capacity: 100, location: 'GoWork Pacific Place', organizer: 'Alya Putri', category: 'Workshop' },
  { id: 'evt-design', organizationId: 'org-nusantara', name: 'Design Systems in Practice', slug: 'design-systems-practice', summary: 'Patterns and processes for consistent product interfaces.', status: 'completed', startsAt: '2026-10-08T10:00:00+07:00', endsAt: '2026-10-08T16:00:00+07:00', registrationClosesAt: '2026-10-07T18:00:00+07:00', capacity: 90, location: 'Bandung Creative Hub', organizer: 'Raka Pratama', category: 'Talk' },
  { id: 'evt-ai', organizationId: 'org-kreasi', name: 'Future Skills: AI for Teams', slug: 'future-skills-ai', summary: 'A practical introduction to responsible AI at work.', status: 'draft', startsAt: '2027-05-12T09:00:00+07:00', endsAt: '2027-05-12T13:00:00+07:00', registrationClosesAt: '2027-05-11T18:00:00+07:00', capacity: 80, location: 'Bandung Digital Valley', organizer: 'Alya Putri', category: 'Seminar' },
  { id: 'evt-community', organizationId: 'org-kreasi', name: 'Creative Community Meetup', slug: 'creative-community-meetup', summary: 'A relaxed gathering for local creative technologists.', status: 'cancelled', startsAt: '2026-12-04T13:00:00+07:00', endsAt: '2026-12-04T17:00:00+07:00', registrationClosesAt: '2026-12-03T18:00:00+07:00', capacity: 60, location: 'Lawangwangi Creative Space', organizer: 'Nadia Rahman', category: 'Meetup' },
];

const firstNames = ['Dimas', 'Nadia', 'Fajar', 'Intan', 'Rizky', 'Salsabila', 'Kevin', 'Maya', 'Adit', 'Citra', 'Bima', 'Ayu', 'Rafi', 'Dewi', 'Farhan', 'Laras', 'Hana', 'Bagas', 'Putri', 'Yoga'];
const lastNames = ['Pratama', 'Rahman', 'Wijaya', 'Saputra', 'Kusuma', 'Permata', 'Hidayat', 'Lestari', 'Santoso', 'Puspita', 'Mahendra', 'Nugroho'];
const companies = ['Ruang Digital', 'Karya Studio', 'Langkah Labs', 'Katalis Tech', 'Rintis Creative', 'Awan Data', 'Bumi Product', 'Satu Sistem'];
const avatarColors = ['#dbeafe', '#fce7f3', '#dcfce7', '#fef3c7', '#ede9fe', '#cffafe'];

export const seedParticipants: ParticipantRecord[] = Array.from({ length: 60 }, (_, index) => {
  const first = firstNames[index % firstNames.length];
  const last = lastNames[Math.floor(index / firstNames.length) % lastNames.length];
  return {
    id: `person-${String(index + 1).padStart(3, '0')}`,
    organizationId: index < 45 ? 'org-nusantara' : 'org-kreasi',
    name: `${first} ${last}`,
    email: `${first.toLowerCase()}.${last.toLowerCase()}${index + 1}@example.test`,
    organization: companies[index % companies.length],
    avatarColor: avatarColors[index % avatarColors.length],
  };
});

const eventRegistrationCounts = [18, 14, 15, 12, 6, 5];
export const seedRegistrations: RegistrationRecord[] = [];
const participantCursors: Record<string, number> = {};

seedEvents.forEach((event, eventIndex) => {
  const count = eventRegistrationCounts[eventIndex];
  for (let index = 0; index < count; index += 1) {
    const eligibleParticipants = seedParticipants.filter((participant) => participant.organizationId === event.organizationId);
    const cursor = participantCursors[event.organizationId] ?? 0;
    const participant = eligibleParticipants[cursor % eligibleParticipants.length];
    participantCursors[event.organizationId] = cursor + 1;
    const isWaitlisted = index === count - 1 && event.id === 'evt-summit';
    const isCancelled = index === 1 && event.id === 'evt-community';
    const hasCheckedIn = event.status === 'completed' && index < Math.floor(count * 0.78);
    const registeredAt = ['published', 'draft'].includes(event.status)
      ? new Date(2026, 11, 1 + (index % 12), 10).toISOString()
      : new Date(new Date(event.startsAt).getTime() - (5 + (index % 18)) * 86400000).toISOString();
    seedRegistrations.push({
      id: `reg-${event.id}-${String(index + 1).padStart(2, '0')}`,
      organizationId: event.organizationId,
      eventId: event.id,
      participantId: participant.id,
      status: isCancelled ? 'cancelled' : isWaitlisted ? 'waitlisted' : 'registered',
      registeredAt,
      checkedInAt: hasCheckedIn ? `${event.startsAt.slice(0, 10)}T09:1${index % 10}:00+07:00` : null,
      qrCode: `EVTC-DEMO-${event.id.toUpperCase()}-${String(index + 1).padStart(3, '0')}`,
    });
  }
});

const certificateRegistrationIds = seedRegistrations.filter((registration) => {
  const event = seedEvents.find((item) => item.id === registration.eventId);
  return event?.status === 'completed' && registration.checkedInAt;
}).slice(0, 24);

export const seedCertificates: CertificateRecord[] = certificateRegistrationIds.map((registration, index) => {
  const event = seedEvents.find((item) => item.id === registration.eventId)!;
  const participant = seedParticipants.find((item) => item.id === registration.participantId)!;
  const status = index === 3 ? 'revoked' : index > 15 ? 'pending' : 'issued';
  return {
    id: `cert-${String(index + 1).padStart(3, '0')}`,
    organizationId: registration.organizationId,
    registrationId: registration.id,
    eventId: event.id,
    participantName: participant.name,
    eventName: event.name,
    certificateNumber: `EC-${event.startsAt.slice(0, 4)}-${String(index + 101).padStart(5, '0')}`,
    verificationCode: `ECV-${crypto.randomUUID()}`,
    status,
    issuedAt: status === 'issued' || status === 'revoked' ? event.endsAt : null,
    revokedReason: status === 'revoked' ? 'Issued against the wrong participant record.' : undefined,
    revokedAt: status === 'revoked' ? event.endsAt : null,
  };
});

export const seedActivity: ActivityRecord[] = [
  { id: 'act-1', organizationId: 'org-nusantara', title: 'Certificate batch issued', detail: '15 certificates for Jakarta Data Workshop', createdAt: '2026-11-22T09:30:00+07:00', kind: 'certificate' },
  { id: 'act-2', organizationId: 'org-nusantara', title: 'Attendance completed', detail: 'Design Systems in Practice · 59 participants checked in', createdAt: '2026-10-08T16:15:00+07:00', kind: 'attendance' },
  { id: 'act-3', organizationId: 'org-nusantara', title: 'New event published', detail: 'Nusantara Product Summit is open for registration', createdAt: '2026-12-05T14:00:00+07:00', kind: 'event' },
  { id: 'act-4', organizationId: 'org-nusantara', title: 'Registrations growing', detail: 'Community Web Accessibility Day · 14 registered', createdAt: '2026-12-10T11:20:00+07:00', kind: 'registration' },
  { id: 'act-5', organizationId: 'org-kreasi', title: 'Event draft updated', detail: 'Future Skills: AI for Teams', createdAt: '2026-12-11T10:00:00+07:00', kind: 'event' },
];

