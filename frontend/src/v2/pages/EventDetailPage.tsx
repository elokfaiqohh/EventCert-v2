import { useCallback, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, CalendarDays, Clock3, MapPin, QrCode, Users } from 'lucide-react';
import { useServices, useWorkspace } from '../app/ServicesContext';
import { useResource } from '../app/useResource';
import { Badge } from '../components/Badge';
import { Button } from '../components/Button';
import { ConfirmDialog } from '../components/Dialog';
import { ErrorState, LoadingState } from '../components/DataState';
import { useToast } from '../components/Toast';
import type { EventRecord } from '../types';

const dateTime = (value: string) => new Intl.DateTimeFormat('id-ID', { dateStyle: 'long', timeStyle: 'short' }).format(new Date(value));

export function EventDetailPage() {
  const { eventId = '' } = useParams();
  const { services } = useServices();
  const { organization, role } = useWorkspace();
  const navigate = useNavigate();
  const { notify } = useToast();
  const [confirm, setConfirm] = useState<'cancel' | 'delete' | null>(null);
  const load = useCallback(() => services.events.get(eventId, organization.id), [services, eventId, organization.id]);
  const { data: event, loading, error, refresh } = useResource<EventRecord>(load, [load]);

  const transition = async (status: EventRecord['status']) => {
    if (!event) return;
    try { await services.events.update(event.id, { organizationId: organization.id, status }); notify(`Status event diubah menjadi ${status}.`); refresh(); }
    catch (cause) { notify(cause instanceof Error ? cause.message : 'Status event gagal diperbarui.', 'error'); }
  };
  const remove = async () => {
    if (!event) return;
    try { await services.events.delete(event.id, organization.id); notify('Event dan data turunannya dihapus.', 'info'); navigate('/demo/events'); }
    catch (cause) { notify(cause instanceof Error ? cause.message : 'Event gagal dihapus.', 'error'); }
  };

  if (loading) return <LoadingState label="Memuat detail event…" />;
  if (error || !event) return <ErrorState message={error ?? 'Event tidak ditemukan.'} onRetry={refresh} />;
  const canManage = role !== 'staff';
  return <div className="page-stack">
    <Link className="back-link" to="/demo/events"><ArrowLeft size={16} /> Kembali ke events</Link>
    <section className="event-detail-hero"><div className="event-detail-copy"><div className="eyebrow">{event.category} · EVENT DETAIL</div><div className="event-detail-title"><h1>{event.name}</h1><Badge status={event.status} /></div><p>{event.summary}</p><div className="event-detail-actions"><Link className="button button-secondary button-md" to={`/demo/events/${event.id}/attendance`}><QrCode size={16} /> Attendance</Link>{canManage && <>
      <Link className="button button-secondary button-md" to={`/demo/events?edit=${event.id}`}>Edit event</Link>
      {event.status === 'draft' && <Button onClick={() => void transition('published')}>Publish event</Button>}
      {event.status === 'published' && <Button variant="secondary" onClick={() => void transition('ongoing')}>Mark as ongoing</Button>}
      {event.status === 'ongoing' && <Button variant="secondary" onClick={() => void transition('completed')}>Mark completed</Button>}
      {!['cancelled', 'completed'].includes(event.status) && <Button variant="ghost" onClick={() => setConfirm('cancel')}>Cancel event</Button>}
      <Button variant="danger" onClick={() => setConfirm('delete')}>Delete</Button>
    </>}</div></div><div className="detail-stat"><span><Users size={18} /></span><strong>{event.registrationCount ?? 0}<small> / {event.capacity}</small></strong><small>Registrations</small><div className="capacity-track"><i style={{ width: `${Math.min(100, Math.round(((event.registrationCount ?? 0) / event.capacity) * 100))}%` }} /></div><p>{event.attendanceCount ?? 0} checked in</p></div></section>
    <div className="detail-grid"><section className="panel detail-panel"><div className="section-heading"><h2>Event information</h2><span>DEMO DATA</span></div><p className="detail-summary">{event.summary}</p><dl className="detail-list"><div><dt><CalendarDays size={16} /> Schedule</dt><dd>{dateTime(event.startsAt)}<br />to {dateTime(event.endsAt)}</dd></div><div><dt><MapPin size={16} /> Location</dt><dd>{event.location}</dd></div><div><dt><Clock3 size={16} /> Registration closes</dt><dd>{dateTime(event.registrationClosesAt)}</dd></div><div><dt><Users size={16} /> Capacity</dt><dd>{event.capacity} participants</dd></div></dl></section><section className="panel detail-panel"><div className="section-heading"><h2>Registration & attendance</h2><span>LIVE FROM DEMO STORE</span></div><p>Data ini dihitung dari pendaftaran event pada workspace aktif.</p><div className="detail-metric-row"><div><strong>{event.registrationCount ?? 0}</strong><span>Registered</span></div><div><strong>{event.attendanceCount ?? 0}</strong><span>Checked in</span></div><div><strong>{event.registrationCount ? Math.round(((event.attendanceCount ?? 0) / event.registrationCount) * 100) : 0}%</strong><span>Attendance</span></div></div><Link className="text-action" to={`/demo/events/${event.id}/attendance`}>Open attendance desk →</Link></section></div>
    <ConfirmDialog open={confirm === 'cancel'} title="Cancel event?" description="Status event menjadi cancelled. Data pendaftaran tetap tersimpan untuk riwayat demo." confirmLabel="Cancel event" onClose={() => setConfirm(null)} onConfirm={() => { setConfirm(null); void transition('cancelled'); }} />
    <ConfirmDialog open={confirm === 'delete'} title="Delete event and related data?" description="Event, registrations, attendance, dan sertifikat terkait akan dihapus dari demo browser ini." confirmLabel="Delete event" onClose={() => setConfirm(null)} onConfirm={() => { setConfirm(null); void remove(); }} />
  </div>;
}
