import axios from 'axios';
import { AuthError, PublicRegistrationError, type AppServices, type AttendanceResult, type AuthUser, type CertificateEligibility, type CertificateView, type CheckInCredential, type DashboardStats, type EventInput, type EventQuery, type EventRecord, type Organization, type PageResult, type ParticipantQuery, type ParticipantRow, type PublicCertificateVerification, type PublicEventInformation, type PublicRegistrationRequest, type PublicRegistrationResult } from '../../types';

interface ApiEnvelope<T> { data: T; meta?: Record<string, unknown> }
interface ApiPage<T> { data: T[]; meta?: { current_page?: number; per_page?: number; total?: number; last_page?: number } }

const baseURL = import.meta.env.VITE_API_BASE_URL?.trim();
if (!baseURL) throw new Error('Mode API aktif, tetapi VITE_API_BASE_URL belum diatur.');

const csrfCookieUrl = (() => {
  try { return new URL('/sanctum/csrf-cookie', baseURL).toString(); } catch { return '/sanctum/csrf-cookie'; }
})();

const client = axios.create({
  baseURL: baseURL.replace(/\/$/, ''),
  withCredentials: true,
  withXSRFToken: true,
  headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
});

const toPage = <T,>(response: ApiPage<T>): PageResult<T> => {
  const page = response.meta?.current_page ?? 1;
  const perPage = response.meta?.per_page ?? 10;
  const total = response.meta?.total ?? response.data.length;
  return { items: response.data, page, perPage, total, totalPages: response.meta?.last_page ?? Math.max(1, Math.ceil(total / perPage)) };
};

const queryString = (query: Record<string, string | number | undefined>) => {
  const params = new URLSearchParams();
  Object.entries(query).forEach(([key, value]) => {
    if (value !== undefined && value !== '') params.set(key, String(value));
  });
  return params.toString();
};

export const createApiServices = (): AppServices => ({
  events: {
    async list(query: EventQuery) {
      const search = queryString({ search: query.search, status: query.status === 'all' ? undefined : query.status, page: query.page, per_page: query.perPage });
      const response = await client.get<ApiPage<EventRecord>>(`/organizations/${query.organizationId}/events?${search}`);
      return toPage(response.data);
    },
    async get(id, organizationId) {
      const response = await client.get<ApiEnvelope<EventRecord>>(`/organizations/${organizationId}/events/${id}`);
      return response.data.data;
    },
    async create(input: EventInput) {
      const { organizationId, ...payload } = input;
      const response = await client.post<ApiEnvelope<EventRecord>>(`/organizations/${organizationId}/events`, payload);
      return response.data.data;
    },
    async update(id, input) {
      if (!input.organizationId) throw new Error('Workspace aktif tidak ditemukan.');
      const { organizationId, ...payload } = input;
      const response = await client.patch<ApiEnvelope<EventRecord>>(`/organizations/${organizationId}/events/${id}`, payload);
      return response.data.data;
    },
    async delete(id, organizationId) {
      await client.delete(`/organizations/${organizationId}/events/${id}`);
    },
  },
  participants: {
    async list(query: ParticipantQuery) {
      const search = queryString({ search: query.search, event_id: query.eventId === 'all' ? undefined : query.eventId, registration_status: query.registrationStatus === 'all' ? undefined : query.registrationStatus, attendance_status: query.attendanceStatus === 'all' ? undefined : query.attendanceStatus, page: query.page, per_page: query.perPage });
      const response = await client.get<ApiPage<ParticipantRow>>(`/organizations/${query.organizationId}/participants?${search}`);
      return toPage(response.data);
    },
  },
  attendance: {
    async list(eventId, organizationId, search) {
      try {
        const response = await client.get<ApiEnvelope<ParticipantRow[]>>(`/organizations/${organizationId}/events/${eventId}/attendance`, { params: { search } });
        return response.data.data;
      } catch (error) { throw attendanceApiError(error); }
    },
    async getCredential(registrationId, organizationId) {
      try {
        const response = await client.get<ApiEnvelope<CheckInCredential>>(`/organizations/${organizationId}/registrations/${registrationId}/check-in-credential`);
        return response.data.data;
      } catch (error) { throw attendanceApiError(error); }
    },
    async checkInWithToken(eventId, organizationId, token) {
      try {
        const response = await client.post<ApiEnvelope<AttendanceResult>>(`/organizations/${organizationId}/events/${eventId}/attendance/check-in`, { token, method: 'qr' });
        return response.data.data;
      } catch (error) { throw attendanceApiError(error); }
    },
    async checkInManually(eventId, organizationId, registrationCode) {
      try {
        const response = await client.post<ApiEnvelope<AttendanceResult>>(`/organizations/${organizationId}/events/${eventId}/attendance/manual-check-in`, { registration_code: registrationCode });
        return response.data.data;
      } catch (error) { throw attendanceApiError(error); }
    },
  },
  certificates: {
    async list(organizationId, search) {
      try { const response = await client.get<ApiEnvelope<CertificateView[]>>(`/organizations/${organizationId}/certificates`, { params: { search } }); return response.data.data; }
      catch (error) { throw certificateApiError(error); }
    },
    async get(certificateId, organizationId) {
      try { const response = await client.get<ApiEnvelope<CertificateView>>(`/organizations/${organizationId}/certificates/${certificateId}`); return response.data.data; }
      catch (error) { throw certificateApiError(error); }
    },
    async eligibility(organizationId) {
      try {
        const response = await client.get<ApiEnvelope<CertificateEligibility[]>>(`/organizations/${organizationId}/certificates/eligibility`);
        return response.data.data;
      } catch (error) { throw certificateApiError(error); }
    },
    async issue(registrationId, organizationId) {
      try { const response = await client.post<ApiEnvelope<CertificateView>>(`/organizations/${organizationId}/registrations/${registrationId}/certificate`); return response.data.data; }
      catch (error) { throw certificateApiError(error); }
    },
    async revoke(certificateId, organizationId, reason) {
      try { const response = await client.post<ApiEnvelope<CertificateView>>(`/organizations/${organizationId}/certificates/${certificateId}/revoke`, { reason }); return response.data.data; }
      catch (error) { throw certificateApiError(error); }
    },
    async verify(code) {
      try {
        const response = await client.get<ApiEnvelope<PublicCertificateVerification | null>>('/public/certificates/verify', { params: { code } });
        return response.data.data ?? undefined;
      } catch (error) { throw certificateApiError(error); }
    },
    async downloadPdf(certificateId, organizationId) {
      try {
        const response = await client.get<Blob>(`/organizations/${organizationId}/certificates/${certificateId}/pdf`, { responseType: 'blob', headers: { Accept: 'application/pdf' } });
        return response.data;
      } catch (error) { throw certificateApiError(error); }
    },
  },
  dashboard: {
    async get(organizationId) {
      const response = await client.get<ApiEnvelope<DashboardStats>>(`/organizations/${organizationId}/dashboard`);
      return response.data.data;
    },
  },
  workspace: {
    async listOrganizations() {
      const response = await client.get<ApiEnvelope<Organization[]>>('/organizations');
      return response.data.data.map((organization) => ({ ...organization, id: organization.slug }));
    },
  },
  auth: {
    async me() {
      try {
        const response = await client.get<ApiEnvelope<AuthUser>>('/auth/me');
        return response.data.data;
      } catch (error) { throw authApiError(error); }
    },
    async login(email: string, password: string) {
      try {
        await client.get(csrfCookieUrl);
        const response = await client.post<ApiEnvelope<AuthUser>>('/auth/login', { email, password });
        return response.data.data;
      } catch (error) { throw authApiError(error); }
    },
    async logout() {
      try { await client.post('/auth/logout'); }
      catch (error) { throw authApiError(error); }
    },
  },
  publicRegistration: {
    async listEvents() {
      try { const response = await client.get<ApiEnvelope<PublicEventInformation[]>>('/public/events'); return response.data.data; }
      catch (error) { throw publicApiError(error); }
    },
    async getEvent(slug) {
      try { const response = await client.get<ApiEnvelope<PublicEventInformation>>(`/public/events/${encodeURIComponent(slug)}`); return response.data.data; }
      catch (error) { throw publicApiError(error); }
    },
    async register(slug, request: PublicRegistrationRequest) {
      try { const response = await client.post<ApiEnvelope<PublicRegistrationResult>>(`/public/events/${encodeURIComponent(slug)}/registrations`, request); return response.data.data; }
      catch (error) { throw publicApiError(error); }
    },
    async getConfirmation(registrationCode) {
      try { const response = await client.get<ApiEnvelope<PublicRegistrationResult>>(`/public/registrations/${encodeURIComponent(registrationCode)}`); return response.data.data; }
      catch (error) { throw publicApiError(error); }
    },
  },
});

interface ApiErrorBody {
  message?: string;
  code?: string;
  errors?: Record<string, string | string[]>;
}

function authApiError(error: unknown): Error {
  if (!axios.isAxiosError(error)) return error instanceof Error ? error : new Error('Permintaan autentikasi gagal.');
  const status = error.response?.status ?? 0;
  const body = error.response?.data as ApiErrorBody | undefined;
  if (status === 0) return new Error('Tidak dapat terhubung ke API Laravel. Pastikan backend berjalan.');
  if (status === 401) return new AuthError(body?.message || 'Email atau password tidak valid.', status);
  if (status === 403) return new AuthError(body?.message || 'Akun ini belum memiliki akses workspace aktif.', status);
  if (status === 419) return new AuthError('Sesi keamanan kedaluwarsa. Muat ulang halaman lalu coba lagi.', status);
  if (status === 422) return new AuthError(body?.message || 'Periksa kembali email dan password.', status);
  if (status === 429) return new AuthError(body?.message || 'Terlalu banyak percobaan login. Coba lagi beberapa saat lagi.', status);
  return new AuthError(body?.message || `Permintaan autentikasi gagal (HTTP ${status}).`, status);
}


function publicApiError(error: unknown): Error {
  if (!axios.isAxiosError(error)) return error instanceof Error ? error : new Error('Permintaan public registration gagal.');
  const status = error.response?.status;
  const body = error.response?.data as ApiErrorBody | undefined;
  const code = body?.code;
  if (status === 501 || (status === 404 && !code)) return new PublicRegistrationError('api_unavailable', 'Public registration API V2 belum tersedia pada backend.');
  if (status === 404 && code === 'event_not_found') return new PublicRegistrationError('event_not_found', body?.message ?? 'Event tidak ditemukan.');
  if (status === 404 && code === 'registration_not_found') return new PublicRegistrationError('registration_not_found', body?.message ?? 'Data pendaftaran tidak ditemukan.');
  if (status === 422) {
    const fieldErrors = Object.fromEntries(Object.entries(body?.errors ?? {}).map(([key, value]) => [key, Array.isArray(value) ? value[0] : value]));
    return new PublicRegistrationError('validation', body?.message ?? 'Periksa kembali data pendaftaran.', fieldErrors);
  }
  if (status === 409 && code === 'event_full') return new PublicRegistrationError('event_full', body?.message ?? 'Kapasitas event telah penuh.');
  if (status === 409 && code === 'registration_closed') return new PublicRegistrationError('registration_closed', body?.message ?? 'Pendaftaran sedang ditutup.');
  if (status === 409) return new PublicRegistrationError('duplicate_registration', body?.message ?? 'Pendaftaran bentrok dengan data yang sudah ada.');
  if (status === 429) return new Error(body?.message ?? 'Terlalu banyak percobaan. Silakan coba lagi beberapa saat lagi.');
  return new Error(body?.message ?? `Public registration gagal${status ? ` (HTTP ${status})` : ' karena koneksi API tidak tersedia'}.`);
}

function attendanceApiError(error: unknown): Error {
  if (!axios.isAxiosError(error)) return error instanceof Error ? error : new Error('Permintaan attendance API gagal.');
  const status = error.response?.status ?? 0;
  const body = error.response?.data as ApiErrorBody | undefined;
  if (status === 501 || (status === 404 && !body?.code)) {
    return new Error('Attendance V2 API belum tersedia pada backend.');
  }
  if (status === 401) return new Error(body?.message || 'Sesi Anda telah berakhir. Silakan masuk kembali.');
  if (status === 403) return new Error(body?.message || 'Anda tidak memiliki izin untuk akses attendance.');
  if (status === 404) return new Error(body?.message || 'Data attendance tidak ditemukan.');
  return new Error(body?.message || `Permintaan attendance gagal${status ? ` (HTTP ${status})` : ' karena koneksi API tidak tersedia'}.`);
}

function certificateApiError(error: unknown): Error {
  if (!axios.isAxiosError(error)) return error instanceof Error ? error : new Error('Permintaan certificate API gagal.');
  const status = error.response?.status ?? 0;
  const body = error.response?.data as ApiErrorBody | undefined;
  if (status === 501 || (status === 404 && !body?.code)) {
    return new Error('Certificate V2 API belum tersedia pada backend Laravel.');
  }
  if (status === 401) return new Error(body?.message || 'Sesi Anda telah berakhir. Silakan masuk kembali.');
  if (status === 403) return new Error(body?.message || 'Anda tidak memiliki izin untuk mengelola sertifikat.');
  if (status === 404) return new Error(body?.message || 'Sertifikat atau registrasi tidak ditemukan.');
  if (status === 422) return new Error(body?.message || 'Data yang dikirim tidak valid.');
  return new Error(body?.message || `Permintaan certificate gagal${status ? ` (HTTP ${status})` : ' karena koneksi API tidak tersedia'}.`);
}
