import { useCallback, useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Download, Search, UserRound, Users } from 'lucide-react';
import { useServices, useWorkspace } from '../app/ServicesContext';
import { useResource } from '../app/useResource';
import { Badge } from '../components/Badge';
import { Button } from '../components/Button';
import { Dialog } from '../components/Dialog';
import { EmptyState, ErrorState, LoadingState } from '../components/DataState';
import { CheckInQrCode } from '../components/CheckInQrCode';
import type { AttendanceStatus, ParticipantQuery, ParticipantRow, RegistrationStatus } from '../types';

export function ParticipantsPage() {
  const { services } = useServices();
  const { organization, role } = useWorkspace();
  const [search, setSearch] = useState('');
  const [eventId, setEventId] = useState('all');
  const [registrationStatus, setRegistrationStatus] = useState<RegistrationStatus | 'all'>('all');
  const [attendanceStatus, setAttendanceStatus] = useState<AttendanceStatus | 'all'>('all');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<ParticipantRow | null>(null);
  const loadParticipants = useCallback(() => services.participants.list({ organizationId: organization.id, search, eventId, registrationStatus, attendanceStatus, page, perPage: 10 } satisfies ParticipantQuery), [services, organization.id, search, eventId, registrationStatus, attendanceStatus, page]);
  const { data, loading, error, refresh } = useResource(loadParticipants, [loadParticipants]);
  const { data: events } = useResource(() => services.events.list({ organizationId: organization.id, perPage: 100 }), [services, organization.id]);
  const loadCredential = useCallback(() => selected && selected.registrationStatus === 'registered' && selected.attendanceStatus !== 'checked_in'
    ? services.attendance.getCredential(selected.registrationId, organization.id)
    : Promise.resolve(null), [services, organization.id, selected]);
  const { data: credential, loading: credentialLoading, error: credentialError } = useResource(loadCredential, [loadCredential]);
  useEffect(() => setPage(1), [search, eventId, registrationStatus, attendanceStatus, organization.id]);
  const rows = useMemo(() => data?.items ?? [], [data]);

  return <div className="page-stack">
    <div className="page-heading"><div><div className="eyebrow">COMMUNITY DIRECTORY</div><h1>Participants</h1><p>Every registration, organized around the people behind it.</p></div><Button variant="secondary" icon={<Download size={16} />} disabled title="CSV export is planned for a later phase">Export CSV</Button></div>
    <div className="participant-summary"><span className="summary-icon"><Users size={18} /></span><span><strong>{data?.total ?? 0}</strong><small>matching registrations in this view</small></span><span className="summary-separator" /><span><strong>{role === 'staff' ? 'Event-scoped' : organization.name}</strong><small>Current workspace</small></span></div>
    <section className="panel participant-toolbar"><div className="search-field"><Search size={17} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search people, email, or event…" aria-label="Search participants" /></div><label className="filter-select"><span className="sr-only">Filter by event</span><select value={eventId} onChange={(event) => setEventId(event.target.value)}><option value="all">All events</option>{events?.items.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label><label className="filter-select"><span className="sr-only">Filter registration status</span><select value={registrationStatus} onChange={(event) => setRegistrationStatus(event.target.value as RegistrationStatus | 'all')}><option value="all">All registrations</option><option value="registered">Registered</option><option value="waitlisted">Waitlisted</option><option value="cancelled">Cancelled</option></select></label><label className="filter-select"><span className="sr-only">Filter attendance</span><select value={attendanceStatus} onChange={(event) => setAttendanceStatus(event.target.value as AttendanceStatus | 'all')}><option value="all">All attendance</option><option value="checked_in">Checked in</option><option value="not_checked_in">Not checked in</option></select></label></section>
    <section className="panel participant-panel"><div className="table-heading"><div><h2>Registration directory</h2><p>Participant records for {organization.name}</p></div><span className="table-count">{data?.total ?? 0} records</span></div>
      {loading ? <LoadingState label="Loading participants…" /> : error ? <ErrorState message={error} onRetry={refresh} /> : rows.length === 0 ? <EmptyState title="No participants match" description="Try changing your search or filters." /> : <>
        <div className="table-scroll"><table className="participants-table"><thead><tr><th>Participant</th><th>Event</th><th>Registration</th><th>Attendance</th><th>Registered</th><th><span className="sr-only">Details</span></th></tr></thead><tbody>{rows.map((participant) => <tr key={participant.registrationId}>
          <td><button className="participant-person" onClick={() => setSelected(participant)}><span className="avatar participant-avatar" style={{ background: participant.avatarColor, color: '#334155' }}>{participant.name.split(' ').map((part) => part[0]).slice(0, 2).join('')}</span><span><strong>{participant.name}</strong><small>{role === 'staff' ? 'Participant' : participant.email}</small></span></button></td>
          <td><span className="event-cell">{participant.eventName}</span></td><td><Badge status={participant.registrationStatus} /></td><td><Badge status={participant.attendanceStatus} /></td><td><span className="date-cell">{new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(participant.registeredAt))}</span></td><td><button className="table-detail-button" onClick={() => setSelected(participant)} aria-label={`View ${participant.name}`}>View</button></td>
        </tr>)}</tbody></table></div>
        {data && <div className="pagination table-pagination"><span>Showing {data.total ? (data.page - 1) * data.perPage + 1 : 0}–{Math.min(data.page * data.perPage, data.total)} of {data.total}</span><div><Button variant="secondary" size="sm" disabled={data.page <= 1} aria-label="Previous page" onClick={() => setPage(data.page - 1)}><ChevronLeft size={16} /></Button><span className="page-number">{data.page} / {data.totalPages}</span><Button variant="secondary" size="sm" disabled={data.page >= data.totalPages} aria-label="Next page" onClick={() => setPage(data.page + 1)}><ChevronRight size={16} /></Button></div></div>}
      </>}
    </section>
    <Dialog open={Boolean(selected)} title="Participant registration" onClose={() => setSelected(null)}>
      {selected && <div className="participant-detail"><div className="detail-person"><span className="avatar detail-avatar" style={{ background: selected.avatarColor }}>{selected.name.split(' ').map((part) => part[0]).slice(0, 2).join('')}</span><div><h3>{selected.name}</h3><p>{role === 'staff' ? 'Participant details are limited in this demo role.' : selected.email}</p></div></div><dl><div><dt>Event</dt><dd>{selected.eventName}</dd></div><div><dt>Organization</dt><dd>{role === 'staff' ? '—' : selected.organization}</dd></div><div><dt>Registration</dt><dd><Badge status={selected.registrationStatus} /></dd></div><div><dt>Attendance</dt><dd><Badge status={selected.attendanceStatus} /></dd></div><div><dt>Registration date</dt><dd>{new Intl.DateTimeFormat('en-US', { dateStyle: 'long' }).format(new Date(selected.registeredAt))}</dd></div><div><dt>Registration code</dt><dd className="mono-text">{selected.registrationCode}</dd></div>{selected.checkInMethod && <div><dt>Check-in</dt><dd>{selected.checkInMethod === 'qr' ? 'QR scan' : 'Manual'} · {selected.checkedInAt && new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(selected.checkedInAt))}</dd></div>}</dl>{credentialLoading && <LoadingState label="Memuat QR check-in…" />}{credentialError && <p role="status" className="muted-copy">{credentialError}</p>}{credential && selected.attendanceStatus !== 'checked_in' && <CheckInQrCode token={credential.token} eventName={selected.eventName} eventSlug={selected.eventId} />}<div className="detail-footnote"><UserRound size={15} /> Registration peserta · akses sesuai workspace aktif</div></div>}
    </Dialog>
  </div>;
}
