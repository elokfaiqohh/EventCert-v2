import { useEffect, useState } from 'react';
import { ArrowDownRight, ArrowRight, ArrowUpRight, Award, CalendarDays, MoreHorizontal, Plus, Users, UserRoundCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useServices, useWorkspace } from '../app/ServicesContext';
import { useResource } from '../app/useResource';
import { Badge } from '../components/Badge';
import { ErrorState, LoadingState } from '../components/DataState';

const money = (value: number) => new Intl.NumberFormat('id-ID').format(value);
const dateFormat = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
const dashboardDate = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }).format(new Date()).toUpperCase();

export function DashboardPage() {
  const { services } = useServices();
  const { organization, role, currentUser } = useWorkspace();
  const { data, loading, error, refresh } = useResource(() => services.dashboard.get(organization.id), [services, organization.id]);
  const [greeting, setGreeting] = useState('Good morning');
  useEffect(() => {
    const hour = new Date().getHours();
    setGreeting(hour >= 17 ? 'Good evening' : hour >= 12 ? 'Good afternoon' : 'Good morning');
  }, []);

  if (loading) return <LoadingState label="Memuat ringkasan workspaceâ€¦" />;
  if (error || !data) return <ErrorState message={error ?? 'Statistik belum tersedia.'} onRetry={refresh} />;

  const stats = [
    { label: 'Active events', value: money(data.events), note: 'Published and ongoing', icon: CalendarDays, tone: 'blue' },
    { label: 'Participants', value: money(data.participants), note: 'Across your events', icon: Users, tone: 'violet' },
    { label: 'Attendance rate', value: `${data.attendanceRate}%`, note: `${money(data.checkedIn)} checked in`, icon: UserRoundCheck, tone: 'green' },
    { label: 'Certificates issued', value: money(data.certificatesIssued), note: 'Verified credentials', icon: Award, tone: 'amber' },
  ];
  const maxTrend = Math.max(1, ...data.registrationTrend.map((item) => item.value));

  return <div className="page-stack">
    <div className="page-heading dashboard-heading"><div><div className="eyebrow">{dashboardDate}</div><h1>{greeting}, {currentUser?.name ?? 'Alya'} <span className="heading-wave">âœ¦</span></h1><p>Hereâ€™s whatâ€™s happening across {organization.name}.</p></div>{role === 'staff' ? <Link to="/demo/events" className="button button-secondary">View events</Link> : <Link to="/demo/events?create=1" className="button button-primary button-md"><Plus size={16} /> Create event</Link>}</div>
    <div className="stats-grid">{stats.map(({ label, value, note, icon: Icon, tone }) => <article className="stat-card" key={label}><div className="stat-top"><span>{label}</span><span className={`stat-icon stat-icon-${tone}`}><Icon size={18} /></span></div><strong className="stat-value">{value}</strong><div className="stat-note"><span className="stat-note-dot" />{note}</div></article>)}</div>

    <div className="dashboard-grid">
      <section className="panel trend-panel"><div className="panel-heading"><div><h2>Registration activity</h2><p>New registrations across the last six months</p></div><button className="select-quiet" aria-label="Periode enam bulan">Last 6 months <ArrowDownRight size={14} /></button></div><div className="chart-summary"><strong>{money(data.registrationsThisMonth)}</strong><span>registrations this month</span><span className={data.registrationsThisMonth >= data.previousMonthRegistrations ? 'trend-up' : 'trend-down'}>{data.registrationsThisMonth >= data.previousMonthRegistrations ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}{data.previousMonthRegistrations ? `${Math.round(Math.abs((data.registrationsThisMonth - data.previousMonthRegistrations) / data.previousMonthRegistrations) * 100)}%` : 'â€”'}</span></div><div className="bar-chart" role="img" aria-label="Grafik aktivitas pendaftaran enam bulan terakhir">{data.registrationTrend.map((item) => <div className="bar-column" key={item.label}><span className="bar-value">{item.value}</span><div className="bar-track"><i style={{ height: `${Math.max(5, (item.value / maxTrend) * 100)}%` }} /></div><small>{item.label}</small></div>)}</div></section>
      <section className="panel attendance-panel"><div className="panel-heading"><div><h2>Attendance</h2><p>Completed event check-ins</p></div><span className="panel-icon-soft"><UserRoundCheck size={17} /></span></div>{data.attendanceByEvent.length ? <div className="attendance-list">{data.attendanceByEvent.slice(0, 3).map((item) => <div className="attendance-item" key={item.eventId}><div className="attendance-item-copy"><span>{item.eventName}</span><small>{item.checkedIn} of {item.registered} participants</small></div><strong>{item.registered ? Math.round((item.checkedIn / item.registered) * 100) : 0}%</strong><div className="progress-track"><i style={{ width: `${item.registered ? (item.checkedIn / item.registered) * 100 : 0}%` }} /></div></div>)}</div> : <p className="muted-copy">Attendance akan muncul setelah event selesai.</p>}</section>
    </div>

    <div className="dashboard-grid lower-grid"><section className="panel events-panel"><div className="panel-heading"><div><h2>Upcoming events</h2><p>Keep an eye on whatâ€™s next</p></div><Link to="/demo/events" className="inline-link">View all <ArrowRight size={14} /></Link></div>{data.upcomingEvents.length ? <div className="upcoming-list">{data.upcomingEvents.map((event) => <article className="upcoming-row" key={event.id}><span className="event-date-tile"><b>{dateFormat.format(new Date(event.startsAt)).split(' ')[0]}</b><small>{dateFormat.format(new Date(event.startsAt)).split(' ')[1]?.toUpperCase()}</small></span><div className="upcoming-copy"><strong>{event.name}</strong><span>{event.location} <i /> Capacity {event.capacity}</span></div><Badge status={event.status} /><Link className="icon-button row-more" aria-label={`Detail ${event.name}`} to={`/demo/events/${event.id}`}><ArrowRight size={18} /></Link></article>)}</div> : <div className="inline-empty">No upcoming events yet.</div>}<Link to="/demo/events" className="panel-footer-link">Open event management <ArrowRight size={14} /></Link></section>
      <section className="panel activity-panel"><div className="panel-heading"><div><h2>Recent activity</h2><p>Latest workspace updates</p></div><span className="panel-icon-soft"><MoreHorizontal size={17} /></span></div>{data.recentActivity.length ? <div className="activity-list">{data.recentActivity.map((activity) => <article className="activity-item" key={activity.id}><span className={`activity-dot activity-${activity.kind}`} /><div><strong>{activity.title}</strong><p>{activity.detail}</p><small>{new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short' }).format(new Date(activity.createdAt))}</small></div></article>)}</div> : <div className="inline-empty">No recent activity.</div>}</section></div>
    <div className="dashboard-tip"><span><Award size={17} /></span><div><strong>Make every moment count.</strong><p>Manage attendees and credentials from one workspace.</p></div><Link to="/demo/participants">View participants <ArrowRight size={14} /></Link></div>
  </div>;
}
