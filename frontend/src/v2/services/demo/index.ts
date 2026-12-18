import { demoWorkspace, readDemoState, resetDemoState, updateDemoState } from './store';
import type {
  AppServices,
  AttendanceMethod,
  AttendanceRecord,
  AttendanceResult,
  CertificateEligibility,
  CertificateRecord,
  CheckInCredential,
  DashboardStats,
  EventInput,
  EventQuery,
  EventRecord,
  PageResult,
  ParticipantQuery,
  ParticipantRow,
  PublicCertificateVerification,
  PublicEventInformation,
  PublicRegistrationRequest,
  PublicRegistrationResult,
  RegistrationRecord,
} from '../../types';
import { PublicRegistrationError } from '../../types';

const publicRegistrationError = (code: ConstructorParameters<typeof PublicRegistrationError>[0], message: string): never => { throw new PublicRegistrationError(code, message); };
const normalizedEmail = (email: string) => email.trim().toLocaleLowerCase();
const registrationErrors = (request: PublicRegistrationRequest) => {
  const errors: Record<string, string> = {};
  if (!request.name.trim()) errors.name = 'Masukkan nama peserta.';
  else if (request.name.trim().length > 180) errors.name = 'Nama maksimal 180 karakter.';
  if (!request.email.trim()) errors.email = 'Masukkan email.';
  else if (request.email.trim().length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(request.email.trim())) errors.email = 'Masukkan alamat email yang valid.';
  if (request.phone && request.phone.trim().length > 32) errors.phone = 'Nomor telepon maksimal 32 karakter.';
  return errors;
};
const publicEvent = (event: EventRecord, state = readDemoState()): PublicEventInformation => {
  const registered = state.registrations.filter((registration) => registration.eventId === event.id && registration.status === 'registered').length;
  const available = Math.max(0, event.capacity - registered);
  const now = Date.now();
  const opens = event.registrationOpensAt ? new Date(event.registrationOpensAt).getTime() : Number.NEGATIVE_INFINITY;
  const closes = new Date(event.registrationClosesAt).getTime();
  const isOpen = event.status === 'published' && now >= opens && now <= closes && available > 0;
  let reason: string | undefined;
  if (event.status !== 'published') reason = 'Event ini belum dipublikasikan.';
  else if (now < opens) reason = 'Pendaftaran belum dibuka.';
  else if (now > closes) reason = 'Periode pendaftaran telah berakhir.';
  else if (available === 0) reason = 'Kapasitas event telah penuh.';
  return {
    slug: event.slug, name: event.name, summary: event.summary, description: event.description,
    posterUrl: event.posterUrl, status: event.status, startsAt: event.startsAt, endsAt: event.endsAt,
    timezone: event.timezone, location: event.location, organizer: event.organizer, category: event.category,
    capacity: { capacity: event.capacity, registered, available, isFull: available === 0 },
    registration: { opensAt: event.registrationOpensAt, closesAt: event.registrationClosesAt, isOpen, reason },
    canRegister: isOpen,
  };
};

const pageItems = <T,>(items: T[], page = 1, perPage = 10): PageResult<T> => {
  const safeSize = Math.max(1, perPage);
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / safeSize));
  const currentPage = Math.min(Math.max(page, 1), totalPages);
  return {
    items: items.slice((currentPage - 1) * safeSize, currentPage * safeSize),
    page: currentPage,
    perPage: safeSize,
    total,
    totalPages,
  };
};

const getParticipantRows = (organizationId: string): ParticipantRow[] => {
  const state = readDemoState();
  return state.registrations
    .filter((registration) => registration.organizationId === organizationId)
    .flatMap((registration) => {
      const participant = state.participants.find((item) => item.id === registration.participantId);
      const event = state.events.find((item) => item.id === registration.eventId);
      const attendance = state.attendances.find((item) => item.registrationId === registration.id);
      if (!participant || !event) return [];
      return [{
        ...participant,
        registrationId: registration.id,
        registrationCode: registration.publicCode ?? registration.qrCode ?? registration.id,
        organizationId,
        eventId: event.id,
        eventName: event.name,
        registrationStatus: registration.status,
        attendanceStatus: attendance || registration.checkedInAt ? 'checked_in' as const : 'not_checked_in' as const,
        registeredAt: registration.registeredAt,
        checkedInAt: attendance?.checkedInAt ?? registration.checkedInAt,
        checkInMethod: attendance?.method,
      }];
    });
};

const sortEvents = (events: EventRecord[]) => [...events].sort((a, b) => a.startsAt.localeCompare(b.startsAt));

const certificateView = (certificate: CertificateRecord) => {
  const state = readDemoState();
  const registration = state.registrations.find((item) => item.id === certificate.registrationId);
  const organization = demoWorkspace.organizations.find((item) => item.id === certificate.organizationId);
  const event = state.events.find((item) => item.id === certificate.eventId);
  void registration;
  return { ...certificate, organizationName: organization?.name ?? 'EventCert Demo', organizerName: event?.organizer ?? organization?.name ?? 'EventCert Demo', eventStartsAt: event?.startsAt ?? certificate.issuedAt ?? new Date(0).toISOString(), eventEndsAt: event?.endsAt ?? certificate.issuedAt ?? new Date(0).toISOString() };
};

const eventService: AppServices['events'] = {
  async list(query: EventQuery) {
    const normalized = query.search?.trim().toLocaleLowerCase() ?? '';
    let events = readDemoState().events.filter((event) => event.organizationId === query.organizationId);
    if (query.status && query.status !== 'all') events = events.filter((event) => event.status === query.status);
    if (normalized) events = events.filter((event) => `${event.name} ${event.location} ${event.category}`.toLocaleLowerCase().includes(normalized));
    const enriched = sortEvents(events).map((event) => {
      const registrations = readDemoState().registrations.filter((registration) => registration.eventId === event.id && registration.status === 'registered');
      return { ...event, registrationCount: registrations.length, attendanceCount: registrations.filter((registration) => registration.checkedInAt).length };
    });
    return pageItems(enriched, query.page, query.perPage);
  },
  async get(id, organizationId) {
    const event = readDemoState().events.find((item) => item.id === id && item.organizationId === organizationId);
    if (!event) throw new Error('Event tidak ditemukan di workspace ini.');
    const registrations = readDemoState().registrations.filter((registration) => registration.eventId === event.id && registration.status === 'registered');
    return { ...event, registrationCount: registrations.length, attendanceCount: registrations.filter((registration) => registration.checkedInAt).length };
  },
  async create(input: EventInput) {
    const slug = input.slug?.trim() || input.name.toLocaleLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    const event: EventRecord = { ...input, id: `evt-${crypto.randomUUID()}`, slug };
    updateDemoState((current) => ({ ...current, events: [event, ...current.events] }));
    return event;
  },
  async update(id, input) {
    let updated: EventRecord | undefined;
    updateDemoState((state) => ({
      ...state,
      events: state.events.map((event) => {
        if (event.id !== id || event.organizationId !== input.organizationId) return event;
        updated = { ...event, ...input, id: event.id, slug: input.slug || event.slug };
        return updated;
      }),
    }));
    if (!updated) throw new Error('Event tidak ditemukan di workspace ini.');
    return updated;
  },
  async delete(id, organizationId) {
    const state = readDemoState();
    if (!state.events.some((event) => event.id === id && event.organizationId === organizationId)) {
      throw new Error('Event tidak ditemukan di workspace ini.');
    }
    const removedRegistrations = new Set(state.registrations.filter((registration) => registration.eventId === id).map((registration) => registration.id));
    updateDemoState((current) => ({
      ...current,
      events: current.events.filter((event) => event.id !== id),
      registrations: current.registrations.filter((registration) => registration.eventId !== id),
      certificates: current.certificates.filter((certificate) => !removedRegistrations.has(certificate.registrationId)),
    }));
  },
};

const participantService: AppServices['participants'] = {
  async list(query: ParticipantQuery) {
    let rows = getParticipantRows(query.organizationId);
    const search = query.search?.trim().toLocaleLowerCase() ?? '';
    if (search) rows = rows.filter((row) => `${row.name} ${row.email} ${row.organization} ${row.eventName}`.toLocaleLowerCase().includes(search));
    if (query.eventId && query.eventId !== 'all') rows = rows.filter((row) => row.eventId === query.eventId);
    if (query.registrationStatus && query.registrationStatus !== 'all') rows = rows.filter((row) => row.registrationStatus === query.registrationStatus);
    if (query.attendanceStatus && query.attendanceStatus !== 'all') rows = rows.filter((row) => row.attendanceStatus === query.attendanceStatus);
    rows.sort((a, b) => b.registeredAt.localeCompare(a.registeredAt));
    return pageItems(rows, query.page, query.perPage);
  },
};

const dashboardService: AppServices['dashboard'] = {
  async get(organizationId): Promise<DashboardStats> {
    const state = readDemoState();
    const events = state.events.filter((event) => event.organizationId === organizationId);
    const registrations = state.registrations.filter((registration) => registration.organizationId === organizationId && registration.status !== 'cancelled');
    const confirmedRegistrations = registrations.filter((registration) => registration.status === 'registered');
    const checkedIn = confirmedRegistrations.filter((registration) => registration.checkedInAt).length;
    const certificatesIssued = state.certificates.filter((certificate) => certificate.organizationId === organizationId && certificate.status === 'issued').length;
    const upcomingEvents = sortEvents(events.filter((event) => ['published', 'ongoing'].includes(event.status))).slice(0, 4).map((event) => {
      const eventRegistrations = registrations.filter((registration) => registration.eventId === event.id);
      return { ...event, registrationCount: eventRegistrations.length, attendanceCount: eventRegistrations.filter((registration) => registration.checkedInAt).length };
    });
    const activeEvents = events.filter((event) => event.status === 'published' || event.status === 'ongoing').length;
    const trend = Array.from({ length: 6 }, (_, index) => {
      const date = new Date();
      date.setDate(1);
      date.setMonth(date.getMonth() - (5 - index));
      const month = date.getMonth();
      const year = date.getFullYear();
      const value = registrations.filter((registration) => {
        const registeredAt = new Date(registration.registeredAt);
        return registeredAt.getMonth() === month && registeredAt.getFullYear() === year;
      }).length;
      return { label: new Intl.DateTimeFormat('id-ID', { month: 'short' }).format(date), value };
    });
    const completedEvents = events.filter((event) => event.status === 'completed');
    const attendanceByEvent = completedEvents.map((event) => {
      const eventRegistrations = registrations.filter((registration) => registration.eventId === event.id);
      return {
        eventId: event.id,
        eventName: event.name,
        checkedIn: eventRegistrations.filter((registration) => registration.checkedInAt).length,
        registered: eventRegistrations.length,
      };
    });
    const monthStart = new Date();
    monthStart.setDate(1);
    monthStart.setHours(0, 0, 0, 0);
    const previousStart = new Date(monthStart);
    previousStart.setMonth(previousStart.getMonth() - 1);
    const registrationsThisMonth = registrations.filter((item) => new Date(item.registeredAt) >= monthStart).length;
    const previousMonthRegistrations = registrations.filter((item) => {
      const date = new Date(item.registeredAt);
      return date >= previousStart && date < monthStart;
    }).length;
    const participants = new Set(registrations.map((registration) => registration.participantId)).size;
    const totalCapacity = events.filter((event) => event.status !== 'cancelled').reduce((sum, event) => sum + event.capacity, 0);
    return {
      events: activeEvents,
      participants,
      attendanceRate: confirmedRegistrations.length ? Math.round((checkedIn / confirmedRegistrations.length) * 100) : 0,
      certificatesIssued,
      registrationsThisMonth,
      previousMonthRegistrations,
      checkedIn,
      capacity: totalCapacity,
      registrationTrend: trend,
      attendanceByEvent,
      upcomingEvents,
      recentActivity: state.activity.filter((activity) => activity.organizationId === organizationId).slice(0, 5),
    };
  },
};

const demoActions: NonNullable<AppServices['demoActions']> = {
  async reset() {
    resetDemoState();
  },
};

const attendanceService: AppServices['attendance'] = {
  async list(eventId, organizationId, search = '') {
    const normalized = search.trim().toLocaleLowerCase();
    return getParticipantRows(organizationId)
      .filter((row) => row.eventId === eventId)
      .filter((row) => !normalized || `${row.name} ${row.email} ${row.registrationId} ${readDemoState().registrations.find((item) => item.id === row.registrationId)?.publicCode ?? readDemoState().registrations.find((item) => item.id === row.registrationId)?.qrCode ?? ''}`.toLocaleLowerCase().includes(normalized));
  },
  async getCredential(registrationId, organizationId): Promise<CheckInCredential> {
    const state = readDemoState();
    const registration = state.registrations.find((item) => item.id === registrationId && item.organizationId === organizationId);
    if (!registration || registration.status !== 'registered' || state.attendances.some((item) => item.registrationId === registration.id)) throw new Error('Registration tidak memenuhi syarat untuk QR check-in.');
    if (!registration.checkInToken || registration.checkInTokenRevokedAt || Date.parse(registration.checkInTokenExpiresAt ?? '') <= Date.now()) throw new Error('Token check-in tidak aktif atau telah kedaluwarsa.');
    return { registrationId, eventId: registration.eventId, token: registration.checkInToken, expiresAt: registration.checkInTokenExpiresAt! };
  },
  async checkInWithToken(eventId, organizationId, token) {
    return recordAttendance({ eventId, organizationId, method: 'qr', locate: (registration) => registration.checkInToken === token.trim() });
  },
  async checkInManually(eventId, organizationId, registrationCode) {
    const code = registrationCode.trim().toLocaleLowerCase();
    return recordAttendance({ eventId, organizationId, method: 'manual', locate: (registration) => (registration.publicCode ?? registration.qrCode ?? '').toLocaleLowerCase() === code });
  },
};

function recordAttendance({ eventId, organizationId, method, locate }: { eventId: string; organizationId: string; method: AttendanceMethod; locate: (registration: RegistrationRecord) => boolean }): AttendanceResult {
  let result: AttendanceResult = { outcome: 'invalid_token' };
  updateDemoState((state) => {
    const registration = state.registrations.find((item) => item.organizationId === organizationId && locate(item));
    if (!registration) { result = { outcome: 'invalid_token' }; return state; }
    if (registration.eventId !== eventId) { result = { outcome: 'wrong_event' }; return state; }
    if (registration.status === 'cancelled') { result = { outcome: 'cancelled' }; return state; }
    if (registration.status !== 'registered') { result = { outcome: 'not_eligible' }; return state; }
    if (!registration.checkInToken || registration.checkInTokenRevokedAt || Date.parse(registration.checkInTokenExpiresAt ?? '') <= Date.now()) {
      result = { outcome: 'not_eligible' }; return state;
    }
    const existingAttendance = state.attendances.find((attendance) => attendance.registrationId === registration.id);
    if (existingAttendance || registration.checkedInAt) {
      const participant = getParticipantRows(organizationId).find((row) => row.registrationId === registration.id);
      result = { outcome: 'already_checked_in', participant, attendance: existingAttendance };
      return state;
    }
    const checkedInAt = new Date().toISOString();
    const attendance: AttendanceRecord = { id: `attendance-${crypto.randomUUID()}`, organizationId, eventId, registrationId: registration.id, checkedInAt, method };
    const next = {
      ...state,
      registrations: state.registrations.map((item) => item.id === registration.id ? { ...item, checkedInAt } : item),
      attendances: [attendance, ...state.attendances],
      activity: [{ id: `act-${crypto.randomUUID()}`, organizationId, title: 'Participant checked in', detail: `Registration ${registration.publicCode ?? registration.id}`, createdAt: checkedInAt, kind: 'attendance' as const }, ...state.activity],
    };
    const participant = next.participants.find((item) => item.id === registration.participantId);
    const event = next.events.find((item) => item.id === eventId);
    if (!participant || !event) { result = { outcome: 'not_eligible' }; return state; }
    const row = getParticipantRowsFromState(next, registration);
    result = { outcome: 'checked_in', participant: row, attendance };
    return next;
  });
  return result;
}

function getParticipantRowsFromState(state: ReturnType<typeof readDemoState>, registration: RegistrationRecord): ParticipantRow {
  const participant = state.participants.find((item) => item.id === registration.participantId)!;
  const event = state.events.find((item) => item.id === registration.eventId)!;
  const attendance = state.attendances.find((item) => item.registrationId === registration.id);
  return { ...participant, registrationId: registration.id, registrationCode: registration.publicCode ?? registration.qrCode ?? registration.id, organizationId: registration.organizationId, eventId: event.id, eventName: event.name, registrationStatus: registration.status, attendanceStatus: attendance || registration.checkedInAt ? 'checked_in' : 'not_checked_in', registeredAt: registration.registeredAt, checkedInAt: attendance?.checkedInAt ?? registration.checkedInAt, checkInMethod: attendance?.method };
}

const certificateService: AppServices['certificates'] = {
  async list(organizationId, search = '') {
    const normalized = search.trim().toLocaleLowerCase();
    return readDemoState().certificates.filter((item) => item.organizationId === organizationId)
      .map(certificateView)
      .filter((item) => !normalized || `${item.participantName} ${item.eventName} ${item.certificateNumber} ${item.verificationCode}`.toLocaleLowerCase().includes(normalized));
  },
  async get(certificateId, organizationId) {
    const item = readDemoState().certificates.find((certificate) => certificate.id === certificateId && certificate.organizationId === organizationId);
    if (!item) throw new Error('Sertifikat tidak ditemukan di workspace ini.');
    return certificateView(item);
  },
  async eligibility(organizationId) {
    const state = readDemoState();
    return state.registrations.filter((registration) => registration.organizationId === organizationId).flatMap((registration): CertificateEligibility[] => {
      const participant = state.participants.find((item) => item.id === registration.participantId);
      const event = state.events.find((item) => item.id === registration.eventId);
      if (!participant || !event) return [];
      const attendance = state.attendances.find((item) => item.registrationId === registration.id);
      const certificate = state.certificates.find((item) => item.registrationId === registration.id);
      let reason: string | undefined;
      if (registration.organizationId !== event.organizationId || registration.organizationId !== participant.organizationId || (attendance && (attendance.organizationId !== registration.organizationId || attendance.eventId !== registration.eventId))) reason = 'Relasi organisasi atau event tidak konsisten.';
      else if (registration.status !== 'registered') reason = 'Pendaftaran tidak berstatus registered.';
      else if (!attendance) reason = 'Peserta belum memiliki catatan kehadiran.';
      else if (event.status !== 'completed') reason = 'Event belum berstatus completed.';
      else if (certificate?.status === 'issued') reason = 'Sertifikat sudah diterbitkan.';
      else if (certificate?.status === 'revoked') reason = 'Sertifikat yang dicabut tidak dapat diterbitkan ulang.';
      return [{ registrationId: registration.id, eventId: event.id, participantName: participant.name, eventName: event.name, eligible: !reason, reason, certificateStatus: certificate?.status }];
    });
  },
  async issue(registrationId, organizationId) {
    let created: CertificateRecord | undefined;
    updateDemoState((state) => {
      const registration = state.registrations.find((item) => item.id === registrationId && item.organizationId === organizationId);
      if (!registration) throw new Error('Pendaftaran tidak ditemukan di workspace ini.');
      const existing = state.certificates.find((item) => item.registrationId === registrationId && item.organizationId === organizationId);
      if (existing?.status === 'issued') { created = existing; return state; }
      if (existing?.status === 'revoked') throw new Error('Sertifikat yang dicabut tidak dapat diterbitkan ulang.');
      const attendance = state.attendances.find((item) => item.registrationId === registrationId);
      const event = state.events.find((item) => item.id === registration.eventId);
      const participant = state.participants.find((item) => item.id === registration.participantId);
      if (!event || !participant) throw new Error('Data event atau peserta tidak ditemukan.');
      if (registration.status !== 'registered') throw new Error('Pendaftaran tidak berstatus registered.');
      if (!attendance) throw new Error('Peserta belum memiliki catatan kehadiran.');
      if (registration.organizationId !== event.organizationId || registration.organizationId !== participant.organizationId || attendance.organizationId !== organizationId || attendance.eventId !== event.id) throw new Error('Relasi organisasi atau event tidak konsisten.');
      if (event.status !== 'completed') throw new Error('Event belum berstatus completed.');
      const issuedAt = new Date().toISOString();
      const uniqueId = crypto.randomUUID();
      created = existing ? { ...existing, status: 'issued', issuedAt, participantName: participant.name, eventName: event.name, eventId: event.id, certificateNumber: `EC-${new Date().getFullYear()}-${uniqueId.toUpperCase()}`, verificationCode: `ECV-${uniqueId}`, revokedAt: null, revokedReason: undefined } : {
        id: `cert-demo-${crypto.randomUUID()}`, organizationId, registrationId, eventId: event.id,
        participantName: participant.name, eventName: event.name,
        certificateNumber: `EC-${new Date().getFullYear()}-${uniqueId.toUpperCase()}`,
        verificationCode: `ECV-${uniqueId}`, status: 'issued', issuedAt,
      };
      return {
        ...state,
        certificates: existing ? state.certificates.map((item) => item.id === existing.id ? created! : item) : [created, ...state.certificates],
        activity: [{ id: `act-${crypto.randomUUID()}`, organizationId, title: 'Certificate issued', detail: `${created.participantName} · ${created.eventName}`, createdAt: new Date().toISOString(), kind: 'certificate' }, ...state.activity],
      };
    });
    if (!created) throw new Error('Sertifikat belum dapat diterbitkan.');
    return certificateView(created);
  },
  async revoke(certificateId, organizationId, reason) {
    if (reason.trim().length < 5) throw new Error('Alasan pencabutan wajib diisi minimal 5 karakter.');
    let updated: CertificateRecord | undefined;
    updateDemoState((state) => {
      const target = state.certificates.find((item) => item.id === certificateId && item.organizationId === organizationId);
      if (!target) throw new Error('Sertifikat tidak ditemukan.');
      if (target.status !== 'issued') throw new Error('Hanya sertifikat aktif yang dapat dicabut.');
      const revokedAt = new Date().toISOString();
      updated = { ...target, status: 'revoked', revokedReason: reason.trim(), revokedAt };
      return { ...state, certificates: state.certificates.map((item) => item.id === certificateId ? updated! : item), activity: [{ id: `act-${crypto.randomUUID()}`, organizationId, title: 'Certificate revoked', detail: `${target.certificateNumber} · ${reason.trim()}`, createdAt: new Date().toISOString(), kind: 'certificate' }, ...state.activity] };
    });
    if (!updated) throw new Error('Sertifikat tidak ditemukan.');
    return certificateView(updated);
  },
  async downloadPdf(certificateId, organizationId) {
    const item = readDemoState().certificates.find((certificate) => certificate.id === certificateId && certificate.organizationId === organizationId);
    if (!item) throw new Error('Sertifikat tidak ditemukan.');
    if (item.status !== 'issued') throw new Error('Sertifikat yang belum terbit atau telah dicabut tidak dapat diunduh sebagai dokumen valid.');
    const [{ buildCertificateTemplate }, { generateCertificatePdf }] = await Promise.all([import('../../certificates/template'), import('../../certificates/generatePdf')]);
    return generateCertificatePdf(buildCertificateTemplate(certificateView(item)));
  },
  async verify(code) {
    const normalized = code.trim();
    if (!/^ECV-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(normalized)) return undefined;
    const item = readDemoState().certificates.find((certificate) => certificate.verificationCode.toLocaleLowerCase() === normalized.toLocaleLowerCase() && certificate.status !== 'pending');
    if (!item || item.status === 'pending' || !item.issuedAt) return undefined;
    const organization = demoWorkspace.organizations.find((entry) => entry.id === item.organizationId);
    const view = certificateView(item);
    return {
      status: item.status,
      participantName: item.participantName,
      eventName: item.eventName,
      organizationName: organization?.name ?? 'EventCert Demo',
      organizerName: view.organizerName,
      certificateNumber: item.certificateNumber,
      eventStartsAt: view.eventStartsAt,
      eventEndsAt: view.eventEndsAt,
      issuedAt: item.issuedAt!,
    } satisfies PublicCertificateVerification;
  },
};

const publicRegistrationService: AppServices['publicRegistration'] = {
  async listEvents() {
    const state = readDemoState();
    return state.events.filter((event) => event.status === 'published').map((event) => publicEvent(event, state))
      .filter((event) => event.canRegister).sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  },
  async getEvent(slug) {
    const state = readDemoState();
    const event = state.events.find((item) => item.slug === slug && item.status === 'published');
    if (!event) return publicRegistrationError('event_not_found', 'Event publik tidak ditemukan.');
    return publicEvent(event, state);
  },
  async register(slug, request) {
    const errors = registrationErrors(request);
    if (Object.keys(errors).length) throw new PublicRegistrationError('validation', 'Periksa kembali data pendaftaran.', errors);
    let result: PublicRegistrationResult | undefined;
    updateDemoState((state) => {
      const event = state.events.find((item) => item.slug === slug && item.status === 'published');
      if (!event) throw new PublicRegistrationError('event_not_found', 'Event publik tidak ditemukan.');
      const publicInfo = publicEvent(event, state);
      if (!publicInfo.canRegister) publicRegistrationError(publicInfo.capacity.isFull ? 'event_full' : 'registration_closed', publicInfo.registration.reason ?? 'Pendaftaran tidak tersedia.');
      const email = normalizedEmail(request.email);
      const participant = state.participants.find((item) => item.organizationId === event.organizationId && normalizedEmail(item.email) === email);
      const existing = participant && state.registrations.find((item) => item.eventId === event.id && item.participantId === participant.id);
      if (existing?.status === 'registered' || existing?.status === 'waitlisted') publicRegistrationError('duplicate_registration', 'Email ini sudah terdaftar untuk event tersebut.');
      const now = new Date().toISOString();
      const code = crypto.randomUUID();
      const person = participant ?? {
        id: `person-${crypto.randomUUID()}`, organizationId: event.organizationId, name: request.name.trim(), email,
        phone: request.phone?.trim() || undefined, avatarColor: '#dbeafe',
      };
      const registration: RegistrationRecord = existing
        ? { ...existing, status: 'registered', publicCode: code, checkInToken: crypto.randomUUID(), checkInTokenExpiresAt: event.endsAt, checkInTokenRevokedAt: null, registeredAt: now, checkedInAt: null, cancelledAt: null }
        : { id: `reg-${crypto.randomUUID()}`, organizationId: event.organizationId, eventId: event.id, participantId: person.id, status: 'registered', registeredAt: now, checkedInAt: null, publicCode: code, checkInToken: crypto.randomUUID(), checkInTokenExpiresAt: event.endsAt, checkInTokenRevokedAt: null };
      result = {
        registrationCode: code, checkInToken: registration.checkInToken!, status: 'registered', registeredAt: now,
        participant: { name: person.name, email: person.email },
        event: { slug: event.slug, name: event.name, startsAt: event.startsAt, endsAt: event.endsAt, location: event.location },
      };
      return {
        ...state,
        participants: participant ? state.participants : [person, ...state.participants],
        registrations: existing ? state.registrations.map((item) => item.id === existing.id ? registration : item) : [registration, ...state.registrations],
        activity: [{ id: `act-${crypto.randomUUID()}`, organizationId: event.organizationId, title: 'Public registration received', detail: `${person.name} · ${event.name}`, createdAt: now, kind: 'registration' }, ...state.activity],
      };
    });
    if (!result) throw new Error('Pendaftaran gagal disimpan.');
    return result;
  },
  async getConfirmation(registrationCode) {
    const state = readDemoState();
    const registration = state.registrations.find((item) => item.publicCode === registrationCode && item.status === 'registered');
    if (!registration) return publicRegistrationError('event_not_found', 'Konfirmasi pendaftaran tidak ditemukan.');
    const event = state.events.find((item) => item.id === registration.eventId);
    const participant = state.participants.find((item) => item.id === registration.participantId);
    if (!event || !participant) return publicRegistrationError('event_not_found', 'Konfirmasi pendaftaran tidak ditemukan.');
    return { registrationCode, checkInToken: registration.checkInToken!, status: 'registered', registeredAt: registration.registeredAt, participant: { name: participant.name, email: participant.email }, event: { slug: event.slug, name: event.name, startsAt: event.startsAt, endsAt: event.endsAt, location: event.location } };
  },
};

export const createDemoServices = (): AppServices => ({
  events: eventService,
  participants: participantService,
  attendance: attendanceService,
  certificates: certificateService,
  dashboard: dashboardService,
  workspace: {
    async listOrganizations() { return demoWorkspace.organizations; },
  },
  auth: {
    async me() {
      return {
        id: 'demo-admin',
        name: 'Alya Putri',
        email: 'demo@eventcert.local',
        platformRole: null,
        organizations: demoWorkspace.organizations.map((organization) => ({ id: organization.id, slug: organization.slug, name: organization.name, role: 'org_admin' as const })),
      };
    },
    async login() { return this.me(); },
    async logout() { /* demo mode has no backend session */ },
  },
  publicRegistration: publicRegistrationService,
  demoActions,
});

export function getDemoCertificate(code: string): CertificateRecord | undefined {
  return readDemoState().certificates.find((certificate) => certificate.verificationCode.toLowerCase() === code.toLowerCase());
}
