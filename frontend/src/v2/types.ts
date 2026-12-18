export type EventStatus = 'draft' | 'published' | 'ongoing' | 'completed' | 'cancelled';
export type RegistrationStatus = 'registered' | 'waitlisted' | 'cancelled';
export type AttendanceStatus = 'checked_in' | 'not_checked_in';
export type CertificateStatus = 'pending' | 'issued' | 'revoked';
export type DemoRole = 'org_admin' | 'organizer' | 'staff';

export interface Organization {
  id: string;
  name: string;
  slug: string;
  initials: string;
  accent: string;
}

export interface DemoIdentity {
  id: string;
  name: string;
  title: string;
  role: DemoRole;
  organizationId: string;
}

export interface EventRecord {
  id: string;
  organizationId: string;
  name: string;
  slug: string;
  summary: string;
  status: EventStatus;
  startsAt: string;
  endsAt: string;
  registrationOpensAt?: string;
  registrationClosesAt: string;
  capacity: number;
  location: string;
  organizer: string;
  category: string;
  description?: string;
  posterUrl?: string;
  timezone?: string;
  registrationCount?: number;
  attendanceCount?: number;
}

export interface ParticipantRecord {
  id: string;
  organizationId: string;
  name: string;
  email: string;
  organization?: string;
  phone?: string;
  avatarColor: string;
}

export interface RegistrationRecord {
  id: string;
  organizationId: string;
  eventId: string;
  participantId: string;
  status: RegistrationStatus;
  registeredAt: string;
  checkedInAt: string | null;
  publicCode?: string;
  checkInToken?: string;
  checkInTokenExpiresAt?: string;
  checkInTokenRevokedAt?: string | null;
  /** Legacy demo sample value, retained for old browser data. */
  qrCode?: string;
  cancelledAt?: string | null;
}

export interface CapacityInformation {
  capacity: number;
  registered: number;
  available: number;
  isFull: boolean;
}

export interface PublicRegistrationWindow {
  opensAt?: string;
  closesAt: string;
  isOpen: boolean;
  reason?: string;
}

/** Public-safe event shape. It deliberately omits tenant identifiers and internal settings. */
export interface PublicEventInformation {
  slug: string;
  name: string;
  summary: string;
  description?: string;
  posterUrl?: string;
  status: EventStatus;
  startsAt: string;
  endsAt: string;
  timezone?: string;
  location: string;
  organizer: string;
  category: string;
  capacity: CapacityInformation;
  registration: PublicRegistrationWindow;
  canRegister: boolean;
}

export interface PublicRegistrationRequest {
  name: string;
  email: string;
  phone?: string;
}

export type PublicRegistrationField = keyof PublicRegistrationRequest;
export type PublicRegistrationValidationErrors = Partial<Record<PublicRegistrationField, string>>;

export type PublicRegistrationErrorCode =
  | 'validation'
  | 'duplicate_registration'
  | 'event_full'
  | 'registration_closed'
  | 'event_not_found'
  | 'registration_not_found'
  | 'api_unavailable';

export class PublicRegistrationError extends Error {
  constructor(
    public readonly code: PublicRegistrationErrorCode,
    message: string,
    public readonly fieldErrors: PublicRegistrationValidationErrors = {},
  ) {
    super(message);
    this.name = 'PublicRegistrationError';
  }
}

/** Receipt is retrievable only by the unguessable public registration code. */
export interface PublicRegistrationResult {
  registrationCode: string;
  checkInToken: string;
  status: Extract<RegistrationStatus, 'registered'>;
  registeredAt: string;
  participant: { name: string; email: string };
  event: { slug: string; name: string; startsAt: string; endsAt: string; location: string };
}

export interface ParticipantRow extends ParticipantRecord {
  registrationId: string;
  registrationCode: string;
  organizationId: string;
  eventId: string;
  eventName: string;
  registrationStatus: RegistrationStatus;
  attendanceStatus: AttendanceStatus;
  registeredAt: string;
  checkedInAt: string | null;
  checkInMethod?: AttendanceMethod;
}

export interface CertificateRecord {
  id: string;
  organizationId: string;
  registrationId: string;
  eventId: string;
  participantName: string;
  eventName: string;
  certificateNumber: string;
  verificationCode: string;
  status: CertificateStatus;
  issuedAt: string | null;
  revokedReason?: string;
  revokedAt?: string | null;
}

export interface CertificateView extends CertificateRecord {
  organizationName: string;
  organizerName: string;
  eventStartsAt: string;
  eventEndsAt: string;
}

export interface PublicCertificateVerification {
  status: 'issued' | 'revoked';
  participantName: string;
  eventName: string;
  organizationName: string;
  organizerName: string;
  certificateNumber: string;
  eventStartsAt: string;
  eventEndsAt: string;
  issuedAt: string;
}

export interface CertificateEligibility {
  registrationId: string;
  eventId: string;
  participantName: string;
  eventName: string;
  eligible: boolean;
  reason?: string;
  certificateStatus?: CertificateStatus;
}

export interface AttendanceResult {
  outcome: 'checked_in' | 'already_checked_in' | 'invalid_token' | 'wrong_event' | 'cancelled' | 'not_eligible';
  participant?: ParticipantRow;
  attendance?: AttendanceRecord;
}

export type AttendanceMethod = 'qr' | 'manual';

export interface AttendanceRecord {
  id: string;
  organizationId: string;
  eventId: string;
  registrationId: string;
  checkedInAt: string;
  method: AttendanceMethod;
}

export interface CheckInCredential {
  registrationId: string;
  eventId: string;
  token: string;
  expiresAt: string;
}

export interface ActivityRecord {
  id: string;
  organizationId: string;
  title: string;
  detail: string;
  createdAt: string;
  kind: 'registration' | 'attendance' | 'certificate' | 'event';
}

export interface DashboardStats {
  events: number;
  participants: number;
  attendanceRate: number;
  certificatesIssued: number;
  registrationsThisMonth: number;
  previousMonthRegistrations: number;
  checkedIn: number;
  capacity: number;
  registrationTrend: Array<{ label: string; value: number }>;
  attendanceByEvent: Array<{ eventId: string; eventName: string; checkedIn: number; registered: number }>;
  upcomingEvents: EventRecord[];
  recentActivity: ActivityRecord[];
}

export interface PageResult<T> {
  items: T[];
  page: number;
  perPage: number;
  total: number;
  totalPages: number;
}

export interface EventQuery {
  organizationId: string;
  search?: string;
  status?: EventStatus | 'all';
  page?: number;
  perPage?: number;
}

export interface ParticipantQuery {
  organizationId: string;
  search?: string;
  eventId?: string;
  registrationStatus?: RegistrationStatus | 'all';
  attendanceStatus?: AttendanceStatus | 'all';
  page?: number;
  perPage?: number;
}

export type EventInput = Omit<EventRecord, 'id' | 'slug'> & { slug?: string };

export interface EventService {
  list(query: EventQuery): Promise<PageResult<EventRecord>>;
  get(id: string, organizationId: string): Promise<EventRecord>;
  create(input: EventInput): Promise<EventRecord>;
  update(id: string, input: Partial<EventInput>): Promise<EventRecord>;
  delete(id: string, organizationId: string): Promise<void>;
}

export interface ParticipantService {
  list(query: ParticipantQuery): Promise<PageResult<ParticipantRow>>;
}

export interface AttendanceService {
  list(eventId: string, organizationId: string, search?: string): Promise<ParticipantRow[]>;
  getCredential(registrationId: string, organizationId: string): Promise<CheckInCredential>;
  checkInWithToken(eventId: string, organizationId: string, token: string): Promise<AttendanceResult>;
  checkInManually(eventId: string, organizationId: string, registrationCode: string): Promise<AttendanceResult>;
}

export interface CertificateService {
  list(organizationId: string, search?: string): Promise<CertificateView[]>;
  get(certificateId: string, organizationId: string): Promise<CertificateView>;
  eligibility(organizationId: string): Promise<CertificateEligibility[]>;
  issue(registrationId: string, organizationId: string): Promise<CertificateView>;
  revoke(certificateId: string, organizationId: string, reason: string): Promise<CertificateView>;
  downloadPdf(certificateId: string, organizationId: string): Promise<Blob>;
  verify(code: string): Promise<PublicCertificateVerification | undefined>;
}

export interface DashboardService {
  get(organizationId: string): Promise<DashboardStats>;
}

export interface WorkspaceService {
  listOrganizations(): Promise<Organization[]>;
}

export interface PublicRegistrationService {
  listEvents(): Promise<PublicEventInformation[]>;
  getEvent(slug: string): Promise<PublicEventInformation>;
  register(slug: string, request: PublicRegistrationRequest): Promise<PublicRegistrationResult>;
  getConfirmation(registrationCode: string): Promise<PublicRegistrationResult>;
}

export interface AuthOrganization {
  id: string;
  slug: string;
  name: string;
  role: DemoRole;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  platformRole: string | null;
  organizations: AuthOrganization[];
}

export interface AuthService {
  me(): Promise<AuthUser>;
  login(email: string, password: string): Promise<AuthUser>;
  logout(): Promise<void>;
}

export class AuthError extends Error {
  constructor(message: string, public readonly status: number) {
    super(message);
    this.name = 'AuthError';
  }
}

export interface DemoActions {
  reset(): Promise<void>;
}

export interface AppServices {
  events: EventService;
  participants: ParticipantService;
  attendance: AttendanceService;
  certificates: CertificateService;
  dashboard: DashboardService;
  workspace: WorkspaceService;
  auth: AuthService;
  publicRegistration: PublicRegistrationService;
  demoActions?: DemoActions;
}
