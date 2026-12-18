import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CalendarDays, ChevronLeft, ChevronRight, Clock3, MapPin, MoreHorizontal, Plus, Search, Users } from 'lucide-react';
import { useServices, useWorkspace } from '../app/ServicesContext';
import { useResource } from '../app/useResource';
import { Badge } from '../components/Badge';
import { Button } from '../components/Button';
import { Dialog, ConfirmDialog } from '../components/Dialog';
import { EmptyState, ErrorState, LoadingState } from '../components/DataState';
import { useToast } from '../components/Toast';
import type { EventInput, EventRecord, EventStatus } from '../types';

const statuses: Array<{ value: EventStatus | 'all'; label: string }> = [
  { value: 'all', label: 'All statuses' }, { value: 'published', label: 'Published' }, { value: 'draft', label: 'Draft' },
  { value: 'ongoing', label: 'Ongoing' }, { value: 'completed', label: 'Completed' }, { value: 'cancelled', label: 'Cancelled' },
];

const formatDate = (value: string) => new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(value));

function EventForm({ event, organizationId, onSave, onClose }: { event?: EventRecord; organizationId: string; onSave: (input: EventInput) => Promise<void>; onClose: () => void }) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [name, setName] = useState(event?.name ?? '');
  const [summary, setSummary] = useState(event?.summary ?? '');
  const [status, setStatus] = useState<EventStatus>(event?.status ?? 'draft');
  const [startsAt, setStartsAt] = useState(event?.startsAt.slice(0, 16) ?? '2027-03-20T09:00');
  const [endsAt, setEndsAt] = useState(event?.endsAt.slice(0, 16) ?? '2027-03-20T15:00');
  const [closesAt, setClosesAt] = useState(event?.registrationClosesAt.slice(0, 16) ?? '2027-03-19T18:00');
  const [capacity, setCapacity] = useState(String(event?.capacity ?? 100));
  const [location, setLocation] = useState(event?.location ?? 'Jakarta');
  const [category, setCategory] = useState(event?.category ?? 'Conference');

  const submit = async (formEvent: React.FormEvent<HTMLFormElement>) => {
    formEvent.preventDefault();
    setError('');
    if (new Date(endsAt) <= new Date(startsAt)) { setError('Waktu selesai harus setelah waktu mulai.'); return; }
    setSaving(true);
    try {
      await onSave({
        organizationId, name: name.trim(), summary: summary.trim(), status,
        startsAt: new Date(startsAt).toISOString(), endsAt: new Date(endsAt).toISOString(),
        registrationClosesAt: new Date(closesAt).toISOString(), capacity: Number(capacity),
        location: location.trim(), category, organizer: 'Alya Putri',
      });
      onClose();
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Event belum dapat disimpan.'); }
    finally { setSaving(false); }
  };

  return <form className="event-form" onSubmit={submit}>
    <div className="form-grid"><label className="form-field form-span-2"><span>Event name</span><input value={name} onChange={(eventValue) => setName(eventValue.target.value)} required maxLength={120} placeholder="e.g. Product Design Forum" /></label>
      <label className="form-field form-span-2"><span>Short description</span><textarea value={summary} onChange={(eventValue) => setSummary(eventValue.target.value)} rows={3} required placeholder="What will participants learn?" /></label>
      <label className="form-field"><span>Status</span><select value={status} onChange={(eventValue) => setStatus(eventValue.target.value as EventStatus)}>{statuses.filter((item) => item.value !== 'all').map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label>
      <label className="form-field"><span>Category</span><select value={category} onChange={(eventValue) => setCategory(eventValue.target.value)}><option>Conference</option><option>Workshop</option><option>Seminar</option><option>Meetup</option><option>Talk</option></select></label>
      <label className="form-field"><span>Starts at</span><input type="datetime-local" value={startsAt} onChange={(eventValue) => setStartsAt(eventValue.target.value)} required /></label>
      <label className="form-field"><span>Ends at</span><input type="datetime-local" value={endsAt} onChange={(eventValue) => setEndsAt(eventValue.target.value)} required /></label>
      <label className="form-field"><span>Registration closes</span><input type="datetime-local" value={closesAt} onChange={(eventValue) => setClosesAt(eventValue.target.value)} required /></label>
      <label className="form-field"><span>Capacity</span><input type="number" min="1" max="10000" value={capacity} onChange={(eventValue) => setCapacity(eventValue.target.value)} required /></label>
      <label className="form-field form-span-2"><span>Location</span><input value={location} onChange={(eventValue) => setLocation(eventValue.target.value)} required /></label>
    </div>
    {error && <div className="form-error" role="alert">{error}</div>}
    <div className="dialog-actions"><Button variant="secondary" type="button" onClick={onClose}>Cancel</Button><Button type="submit" disabled={saving}>{saving ? 'Savingâ€¦' : event ? 'Save changes' : 'Create event'}</Button></div>
  </form>;
}

export function EventsPage() {
  const { services } = useServices();
  const { organization, role } = useWorkspace();
  const { notify } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<EventStatus | 'all'>('all');
  const [page, setPage] = useState(1);
  const [formOpen, setFormOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<EventRecord | undefined>();
  const [deletingEvent, setDeletingEvent] = useState<EventRecord | null>(null);
  const canManage = role !== 'staff';
  const loadEvents = useCallback(() => services.events.list({ organizationId: organization.id, search, status, page, perPage: 6 }), [services, organization.id, search, status, page]);
  const { data, loading, error, refresh } = useResource(loadEvents, [loadEvents]);
  useEffect(() => setPage(1), [search, status, organization.id]);
  const rows = useMemo(() => data?.items ?? [], [data]);

  useEffect(() => {
    const editId = searchParams.get('edit');
    const createRequested = searchParams.get('create') === '1';
    if (!data) return;
    if (createRequested) {
      setEditingEvent(undefined);
      setFormOpen(true);
      const next = new URLSearchParams(searchParams);
      next.delete('create');
      setSearchParams(next, { replace: true });
      return;
    }
    if (!editId) return;
    let cancelled = false;
    const openRequestedEvent = async () => {
      let target = data.items.find((event) => event.id === editId);
      if (!target) {
        try { target = await services.events.get(editId, organization.id); } catch { /* Event may have been removed. */ }
      }
      if (!cancelled && target) { setEditingEvent(target); setFormOpen(true); }
      const next = new URLSearchParams(searchParams);
      next.delete('edit');
      if (!cancelled) setSearchParams(next, { replace: true });
    };
    void openRequestedEvent();
    return () => { cancelled = true; };
  }, [data, searchParams, setSearchParams, services, organization.id]);

  const openCreate = () => { setEditingEvent(undefined); setFormOpen(true); };
  const openEdit = (event: EventRecord) => { setEditingEvent(event); setFormOpen(true); };
  const saveEvent = async (input: EventInput) => {
    if (editingEvent) await services.events.update(editingEvent.id, input);
    else await services.events.create(input);
    notify(editingEvent ? 'Event updated.' : 'Event created.');
    refresh();
  };
  const confirmDelete = async () => {
    if (!deletingEvent) return;
    try {
      await services.events.delete(deletingEvent.id, organization.id);
      setDeletingEvent(null);
      notify('Event and its related registrations were removed.', 'info');
      refresh();
    } catch (cause) {
      notify(cause instanceof Error ? cause.message : 'Event belum dapat dihapus.', 'error');
    }
  };

  return <div className="page-stack">
    <div className="page-heading"><div><div className="eyebrow">EVENT OPERATIONS</div><h1>Events</h1><p>Plan, publish, and track the moments your community gathers for.</p></div>{canManage && <Button icon={<Plus size={17} />} onClick={openCreate}>Create event</Button>}</div>
    <section className="panel event-toolbar"><div className="search-field"><Search size={17} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search events or locationsâ€¦" aria-label="Search events" /></div><label className="filter-select"><span className="sr-only">Filter event status</span><select value={status} onChange={(event) => setStatus(event.target.value as EventStatus | 'all')}>{statuses.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label><span className="result-count">{data?.total ?? 0} events</span></section>
    {loading ? <LoadingState label="Loading eventsâ€¦" /> : error ? <ErrorState message={error} onRetry={refresh} /> : rows.length === 0 ? <EmptyState title="No events found" description={search || status !== 'all' ? 'Try another search or status filter.' : 'Create your first demo event to get started.'} action={canManage ? <Button icon={<Plus size={16} />} onClick={openCreate}>Create event</Button> : undefined} /> : <>
      <div className="events-grid">{rows.map((event, index) => {
        const registered = Math.min(event.capacity, event.registrationCount ?? 0);
        const fill = Math.round((registered / event.capacity) * 100);
        return <article className="event-card" key={event.id}><div className={`event-card-cover cover-${index % 4}`}><span className="cover-category">{event.category}</span><span className="cover-pattern"><CalendarDays size={46} /></span><Badge status={event.status} /></div><div className="event-card-content"><div className="event-title-line"><h2><Link to={`/demo/events/${event.id}`}>{event.name}</Link></h2>{canManage && <button className="icon-button" aria-label={`Edit ${event.name}`} onClick={() => openEdit(event)}><MoreHorizontal size={19} /></button>}</div><p className="event-summary">{event.summary}</p><div className="event-meta"><span><CalendarDays size={15} />{formatDate(event.startsAt)}</span><span><MapPin size={15} />{event.location}</span><span><Clock3 size={15} />Registration closes {formatDate(event.registrationClosesAt)}</span></div><div className="capacity-row"><span><Users size={15} />{registered} <small>/ {event.capacity} registered</small></span><strong>{fill}%</strong></div><div className="capacity-track"><i style={{ width: `${fill}%` }} /></div><div className="event-card-actions"><span className="organizer-label"><span className="avatar avatar-tiny">{event.organizer.split(' ').map((part) => part[0]).join('')}</span> {event.organizer}</span><span className="event-actions"><Link className="text-action" to={`/demo/events/${event.id}`}>Details</Link>{canManage && <><button className="text-action" onClick={() => openEdit(event)}>Edit</button><button className="text-action text-danger" onClick={() => setDeletingEvent(event)}>Delete</button></>}</span></div></div></article>;
      })}</div>
      {data && data.totalPages > 1 && <div className="pagination"><span>Showing {(data.page - 1) * data.perPage + 1}â€“{Math.min(data.page * data.perPage, data.total)} of {data.total}</span><div><Button variant="secondary" size="sm" aria-label="Previous page" disabled={data.page <= 1} onClick={() => setPage(data.page - 1)}><ChevronLeft size={16} /></Button><span className="page-number">{data.page} / {data.totalPages}</span><Button variant="secondary" size="sm" aria-label="Next page" disabled={data.page >= data.totalPages} onClick={() => setPage(data.page + 1)}><ChevronRight size={16} /></Button></div></div>}
    </>}
    <Dialog open={formOpen} title={editingEvent ? 'Edit event' : 'Create an event'} onClose={() => setFormOpen(false)} wide><EventForm event={editingEvent} organizationId={organization.id} onSave={saveEvent} onClose={() => setFormOpen(false)} /></Dialog>
    <ConfirmDialog open={Boolean(deletingEvent)} title="Delete this demo event?" description="This removes the event and its related demo registrations and certificates from this browser. You can restore the original sample data with Reset demo data." onClose={() => setDeletingEvent(null)} onConfirm={confirmDelete} />
  </div>;
}



