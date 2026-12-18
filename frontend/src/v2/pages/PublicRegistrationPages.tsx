import { useCallback, useState, type FormEvent } from 'react';
import { ArrowLeft, ArrowRight, CalendarDays, MapPin, Users, CheckCircle2, Ticket } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useServices } from '../app/ServicesContext';
import { useResource } from '../app/useResource';
import { Button } from '../components/Button';
import { ErrorState, LoadingState } from '../components/DataState';
import { CheckInQrCode } from '../components/CheckInQrCode';
import { PublicRegistrationError, type PublicEventInformation, type PublicRegistrationRequest } from '../types';

const dateTime = (value: string, timezone?: string) => new Intl.DateTimeFormat('id-ID', { dateStyle: 'long', timeStyle: 'short', timeZone: timezone || 'Asia/Jakarta' }).format(new Date(value));
const dateRange = (event: { startsAt: string; endsAt: string; timezone?: string }) => `${dateTime(event.startsAt, event.timezone)} – ${dateTime(event.endsAt, event.timezone)}`;
const registrationPath = (slug: string) => `/events/${encodeURIComponent(slug)}/register`;

function PublicEventCard({ event }: { event: PublicEventInformation }) {
  return <article className="public-event-card">
    <div className="public-event-art"><CalendarDays size={26} /><span>{event.category}</span></div>
    <div className="public-event-card-body"><p className="eyebrow">{dateTime(event.startsAt, event.timezone)}</p><h2><Link to={`/events/${encodeURIComponent(event.slug)}`}>{event.name}</Link></h2><p>{event.summary}</p>
      <div className="public-event-meta"><span><MapPin size={15} />{event.location}</span><span><Users size={15} />{event.capacity.available} tempat tersedia</span></div>
      <Link className="button button-primary button-sm" to={`/events/${encodeURIComponent(event.slug)}`}>Lihat detail <ArrowRight size={15} /></Link>
    </div>
  </article>;
}

export function PublicEventsPage() {
  const { services } = useServices();
  const load = useCallback(() => services.publicRegistration.listEvents(), [services]);
  const { data, loading, error, refresh } = useResource(load, [load]);
  return <main className="public-content">
    <div className="public-page-heading"><div className="eyebrow">EVENT TERBUKA</div><h1>Temukan event berikutnya.</h1><p>Pilih event yang sesuai, lalu amankan tempat dengan pendaftaran singkat.</p></div>
    {loading ? <LoadingState label="Memuat event publik…" /> : error ? <ErrorState message={error} onRetry={refresh} /> : data?.length ? <div className="public-events-grid">{data.map((event) => <PublicEventCard key={event.slug} event={event} />)}</div> : <div className="public-empty"><CalendarDays size={24} /><h2>Belum ada pendaftaran terbuka</h2><p>Event yang dipublikasikan dan sedang menerima peserta akan muncul di sini.</p></div>}
  </main>;
}

export function PublicEventDetailPage() {
  const { services } = useServices();
  const { slug = '' } = useParams();
  const load = useCallback(() => services.publicRegistration.getEvent(slug), [services, slug]);
  const { data, loading, error, refresh } = useResource(load, [load]);
  if (loading) return <main className="public-content"><LoadingState label="Memuat detail event…" /></main>;
  if (error || !data) return <main className="public-content"><ErrorState message={error ?? 'Event tidak ditemukan.'} onRetry={refresh} /><Link className="back-link" to="/events"><ArrowLeft size={15} /> Kembali ke daftar event</Link></main>;
  return <main className="public-content">
    <Link className="back-link" to="/events"><ArrowLeft size={15} /> Semua event</Link>
    <section className="public-detail-hero"><div><div className="eyebrow">{data.category} · {data.status === 'published' ? 'DIPUBLIKASIKAN' : data.status.toUpperCase()}</div><h1>{data.name}</h1><p>{data.summary}</p></div><div className="public-detail-capacity"><Users size={19} /><strong>{data.capacity.available}</strong><span>dari {data.capacity.capacity} tempat tersedia</span></div></section>
    <div className="public-detail-grid"><section className="public-detail-panel"><h2>Tentang event</h2><p>{data.description || data.summary}</p><dl>
      <div><dt>Jadwal</dt><dd>{dateRange(data)}</dd></div><div><dt>Tempat</dt><dd>{data.location}</dd></div><div><dt>Penyelenggara</dt><dd>{data.organizer}</dd></div>
      <div><dt>Periode pendaftaran</dt><dd>{data.registration.opensAt ? `Mulai ${dateTime(data.registration.opensAt, data.timezone)} · ` : ''}sampai ${dateTime(data.registration.closesAt, data.timezone)}</dd></div>
      <div><dt>Status publikasi</dt><dd>{data.status === 'published' ? 'Dipublikasikan' : data.status}</dd></div>
    </dl></section><aside className="public-register-panel"><Ticket size={21} /><h2>Amankan tempat Anda</h2><p>{data.registration.reason || `${data.capacity.available} tempat masih tersedia.`}</p>{data.canRegister ? <Link className="button button-primary button-lg" to={registrationPath(data.slug)}>Daftar sekarang <ArrowRight size={16} /></Link> : <Button disabled title={data.registration.reason}>Pendaftaran tidak tersedia</Button>}<small>Pendaftaran tidak memerlukan akun.</small></aside></div>
  </main>;
}

const validate = (values: PublicRegistrationRequest) => {
  const errors: Partial<Record<keyof PublicRegistrationRequest, string>> = {};
  if (!values.name.trim()) errors.name = 'Masukkan nama peserta.';
  else if (values.name.trim().length > 180) errors.name = 'Nama maksimal 180 karakter.';
  if (!values.email.trim()) errors.email = 'Masukkan email.';
  else if (values.email.trim().length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) errors.email = 'Masukkan alamat email yang valid.';
  if (values.phone && values.phone.trim().length > 32) errors.phone = 'Nomor telepon maksimal 32 karakter.';
  return errors;
};

export function PublicRegistrationPage() {
  const { services } = useServices();
  const { slug = '' } = useParams();
  const navigate = useNavigate();
  const load = useCallback(() => services.publicRegistration.getEvent(slug), [services, slug]);
  const { data: event, loading, error: eventError } = useResource(load, [load]);
  const [values, setValues] = useState<PublicRegistrationRequest>({ name: '', email: '', phone: '' });
  const [errors, setErrors] = useState<Partial<Record<keyof PublicRegistrationRequest, string>>>({});
  const [requestError, setRequestError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const submit = async (formEvent: FormEvent) => {
    formEvent.preventDefault();
    const nextErrors = validate(values);
    setErrors(nextErrors);
    setRequestError('');
    if (Object.keys(nextErrors).length || !event?.canRegister) return;
    setSubmitting(true);
    try {
      const receipt = await services.publicRegistration.register(slug, { name: values.name.trim(), email: values.email.trim().toLocaleLowerCase(), phone: values.phone?.trim() || undefined });
      navigate(`/registration/confirmation/${encodeURIComponent(receipt.registrationCode)}`);
    } catch (cause) {
      if (cause instanceof PublicRegistrationError) { setErrors(cause.fieldErrors); setRequestError(cause.message); }
      else setRequestError(cause instanceof Error ? cause.message : 'Pendaftaran gagal. Silakan coba lagi.');
    } finally { setSubmitting(false); }
  };
  if (loading) return <main className="public-content"><LoadingState label="Memuat event…" /></main>;
  if (eventError || !event) return <main className="public-content"><ErrorState message={eventError ?? 'Event tidak ditemukan.'} onRetry={() => window.location.reload()} /></main>;
  if (!event.canRegister) return <main className="public-content"><Link className="back-link" to={`/events/${encodeURIComponent(slug)}`}><ArrowLeft size={15} /> Kembali ke detail event</Link><div className="public-empty"><h1>Pendaftaran tidak tersedia</h1><p>{event.registration.reason}</p></div></main>;
  return <main className="public-content"><Link className="back-link" to={`/events/${encodeURIComponent(slug)}`}><ArrowLeft size={15} /> Kembali ke detail event</Link>
    <div className="public-registration-layout"><section className="public-registration-intro"><div className="eyebrow">PENDAFTARAN PESERTA</div><h1>Daftar untuk<br />{event.name}</h1><p>{event.summary}</p><div className="public-event-meta"><span><CalendarDays size={15} />{dateRange(event)}</span><span><MapPin size={15} />{event.location}</span></div><div className="public-capacity-note"><Users size={17} /> {event.capacity.available} tempat masih tersedia</div></section>
      <form className="public-registration-form" onSubmit={submit} noValidate><h2>Informasi peserta</h2><p>Isi data yang akan digunakan untuk catatan pendaftaran Anda.</p>
        <label>Nama peserta<input autoComplete="name" maxLength={180} value={values.name} aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? 'registration-name-error' : undefined} onChange={(e) => setValues({ ...values, name: e.target.value })} />{errors.name && <small id="registration-name-error" className="field-error">{errors.name}</small>}</label>
        <label>Email<input type="email" autoComplete="email" maxLength={254} value={values.email} aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? 'registration-email-error' : undefined} onChange={(e) => setValues({ ...values, email: e.target.value })} />{errors.email && <small id="registration-email-error" className="field-error">{errors.email}</small>}</label>
        <label>Nomor telepon <span>(opsional)</span><input type="tel" autoComplete="tel" maxLength={32} value={values.phone} aria-invalid={Boolean(errors.phone)} aria-describedby={errors.phone ? 'registration-phone-error' : undefined} onChange={(e) => setValues({ ...values, phone: e.target.value })} />{errors.phone && <small id="registration-phone-error" className="field-error">{errors.phone}</small>}</label>
        {requestError && <div className="public-form-error" role="alert">{requestError}</div>}
        <Button type="submit" size="md" disabled={submitting}>{submitting ? 'Menyimpan…' : 'Konfirmasi pendaftaran'} <ArrowRight size={16} /></Button><small className="form-privacy-note">Data Anda digunakan untuk mengelola pendaftaran event ini.</small>
      </form></div>
  </main>;
}

export function RegistrationConfirmationPage() {
  const { services } = useServices();
  const { registrationCode = '' } = useParams();
  const load = useCallback(() => services.publicRegistration.getConfirmation(registrationCode), [services, registrationCode]);
  const { data, loading, error, refresh } = useResource(load, [load]);
  if (loading) return <main className="public-content"><LoadingState label="Memuat konfirmasi pendaftaran…" /></main>;
  if (error || !data) return <main className="public-content"><ErrorState message={error ?? 'Konfirmasi tidak ditemukan.'} onRetry={refresh} /></main>;
  return <main className="public-content confirmation-wrap"><section className="confirmation-card"><div className="confirmation-icon"><CheckCircle2 size={30} /></div><div className="eyebrow">PENDAFTARAN BERHASIL</div><h1>Tempat Anda sudah diamankan, {data.participant.name}.</h1><p>Konfirmasi ini tersimpan. Anda dapat membuka kembali halaman ini menggunakan tautan yang sama.</p>
    <dl><div><dt>Event</dt><dd>{data.event.name}</dd></div><div><dt>Peserta</dt><dd>{data.participant.name} · {data.participant.email}</dd></div><div><dt>Jadwal</dt><dd>{dateRange(data.event)}</dd></div><div><dt>Lokasi</dt><dd>{data.event.location}</dd></div><div><dt>Status</dt><dd><span className="confirmation-status">Terdaftar</span></dd></div><div><dt>Kode pendaftaran</dt><dd><code>{data.registrationCode}</code></dd></div></dl>
    <CheckInQrCode token={data.checkInToken} eventName={data.event.name} eventSlug={data.event.slug} />
    <p className="qr-next-step">QR memuat token check-in terpisah dari kode receipt pendaftaran. Tunjukkan QR ini kepada petugas saat hadir.</p><div className="confirmation-actions"><Link className="button button-primary button-md" to={`/events/${encodeURIComponent(data.event.slug)}`}>Lihat detail event</Link><Link className="text-link" to="/events">Jelajahi event lain</Link></div>
  </section></main>;
}
