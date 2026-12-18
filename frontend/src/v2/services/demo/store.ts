import {
  identities,
  organizations,
  seedActivity,
  seedCertificates,
  seedEvents,
  seedParticipants,
  seedRegistrations,
} from '../../data/fixtures';
import type {
  ActivityRecord,
  AttendanceRecord,
  CertificateRecord,
  EventRecord,
  ParticipantRecord,
  RegistrationRecord,
} from '../../types';

const STORAGE_KEY = 'eventcert.demo.v1';
const CURRENT_VERSION = 2;

export interface DemoState {
  version: number;
  events: EventRecord[];
  participants: ParticipantRecord[];
  registrations: RegistrationRecord[];
  attendances: AttendanceRecord[];
  certificates: CertificateRecord[];
  activity: ActivityRecord[];
}

const seededState = (): DemoState => upgradeState({
  version: 1,
  events: structuredClone(seedEvents),
  participants: structuredClone(seedParticipants),
  registrations: structuredClone(seedRegistrations),
  attendances: [],
  certificates: structuredClone(seedCertificates),
  activity: structuredClone(seedActivity),
});

function upgradeState(input: Omit<DemoState, 'attendances'> & { attendances?: AttendanceRecord[] }): DemoState {
  const attendances = [...(input.attendances ?? [])];
  const registrations = input.registrations.map((registration) => {
    const event = input.events.find((item) => item.id === registration.eventId);
    const checkedInAt = registration.checkedInAt;
    if (checkedInAt && !attendances.some((attendance) => attendance.registrationId === registration.id)) {
      attendances.push({
        id: `attendance-${crypto.randomUUID()}`,
        organizationId: registration.organizationId,
        eventId: registration.eventId,
        registrationId: registration.id,
        checkedInAt,
        method: 'manual',
      });
    }
    const cancelledAt = registration.cancelledAt ?? null;
    return {
      ...registration,
      publicCode: registration.publicCode ?? crypto.randomUUID(),
      checkInToken: registration.checkInToken ?? crypto.randomUUID(),
      checkInTokenExpiresAt: registration.checkInTokenExpiresAt ?? event?.endsAt ?? new Date(Date.now() + 365 * 86400000).toISOString(),
      checkInTokenRevokedAt: registration.checkInTokenRevokedAt ?? (registration.status === 'cancelled' ? cancelledAt ?? new Date().toISOString() : null),
    };
  });
  return { ...input, version: CURRENT_VERSION, registrations, attendances };
}

let memoryState: DemoState | null = null;

export function readDemoState(): DemoState {
  if (memoryState) return memoryState;
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved) as DemoState;
      const valid = (parsed.version === 1 || parsed.version === CURRENT_VERSION)
        && Array.isArray(parsed.events)
        && Array.isArray(parsed.registrations)
        && Array.isArray(parsed.participants)
        && Array.isArray(parsed.certificates);
      if (valid) {
        memoryState = upgradeState(parsed);
        if (parsed.version !== CURRENT_VERSION || !Array.isArray(parsed.attendances) || parsed.registrations.some((registration) => !registration.checkInToken || !registration.publicCode || !registration.checkInTokenExpiresAt || registration.checkInTokenRevokedAt === undefined)) {
          persistDemoState(memoryState);
        }
        return memoryState;
      }
    }
  } catch {
    // Corrupt or unavailable browser storage falls back to in-memory demo data.
  }
  memoryState = seededState();
  persistDemoState(memoryState);
  return memoryState;
}

export function persistDemoState(state: DemoState): void {
  memoryState = state;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // The demo remains usable for the current tab if browser storage is blocked.
  }
}

export function updateDemoState(mutator: (state: DemoState) => DemoState): DemoState {
  const next = mutator(structuredClone(readDemoState()));
  persistDemoState(next);
  return next;
}

export function resetDemoState(): DemoState {
  memoryState = seededState();
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Memory state is reset even when storage access is denied.
  }
  persistDemoState(memoryState);
  return memoryState;
}

export const demoWorkspace = {
  organizations,
  identities,
};
