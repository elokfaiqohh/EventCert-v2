import { useCallback, useEffect, useRef, useState } from 'react';
import QrScanner from 'qr-scanner';
import { ArrowLeft, Camera, CameraOff, Check, ImageUp, Search, Users } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { useServices, useWorkspace } from '../app/ServicesContext';
import { useResource } from '../app/useResource';
import { Badge } from '../components/Badge';
import { Button } from '../components/Button';
import { EmptyState, ErrorState, LoadingState } from '../components/DataState';
import type { AttendanceResult, EventRecord, ParticipantRow } from '../types';

type ScannerFeedback = { tone: 'success' | 'error' | 'info'; message: string };

const resultMessage = (result: AttendanceResult) => {
  switch (result.outcome) {
    case 'checked_in': return { tone: 'success' as const, message: `${result.participant?.name ?? 'Peserta'} berhasil check-in.` };
    case 'already_checked_in': return { tone: 'info' as const, message: `${result.participant?.name ?? 'Peserta'} sudah check-in sebelumnya.` };
    case 'wrong_event': return { tone: 'error' as const, message: 'QR ini terdaftar untuk event lain.' };
    case 'cancelled': return { tone: 'error' as const, message: 'Registration ini telah dibatalkan.' };
    case 'not_eligible': return { tone: 'error' as const, message: 'Registration tidak memenuhi syarat check-in atau token telah kedaluwarsa.' };
    case 'invalid_token': return { tone: 'error' as const, message: 'Token QR atau registration code tidak valid.' };
  }
};

function cameraErrorMessage(error: unknown) {
  const name = typeof error === 'object' && error !== null && 'name' in error ? String(error.name) : '';
  const message = error instanceof Error ? error.message : typeof error === 'string' ? error : '';
  const detail = `${name} ${message} ${String(error)}`;
  if (name === 'NotAllowedError' || name === 'SecurityError' || /notallowed|permission|denied|forbidden/i.test(detail)) return 'Izin kamera ditolak. Aktifkan izin kamera di pengaturan browser atau gunakan check-in manual.';
  if (name === 'NotFoundError' || name === 'OverconstrainedError' || /notfound|no camera|device not found/i.test(detail)) return 'Kamera tidak ditemukan pada perangkat ini. Gunakan check-in manual.';
  if (name === 'NotReadableError' || name === 'AbortError') return 'Kamera sedang digunakan aplikasi lain. Tutup aplikasi tersebut atau gunakan check-in manual.';
  return error instanceof Error ? error.message : 'Kamera tidak dapat dibuka. Gunakan check-in manual.';
}

export function AttendancePage() {
  const { eventId = '' } = useParams();
  const { services } = useServices();
  const { organization } = useWorkspace();
  const [search, setSearch] = useState('');
  const [code, setCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [cameraState, setCameraState] = useState<'idle' | 'starting' | 'running'>('idle');
  const [cameraError, setCameraError] = useState('');
  const [feedback, setFeedback] = useState<ScannerFeedback | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const scannerRef = useRef<QrScanner | null>(null);
  const processingRef = useRef(false);
  const cameraAttemptRef = useRef(false);

  const loadEvent = useCallback(() => services.events.get(eventId, organization.id), [services, eventId, organization.id]);
  const loadRows = useCallback(() => services.attendance.list(eventId, organization.id, search), [services, eventId, organization.id, search]);
  const loadStats = useCallback(() => services.attendance.list(eventId, organization.id), [services, eventId, organization.id]);
  const { data: event, loading: eventLoading, error: eventError } = useResource<EventRecord>(loadEvent, [loadEvent]);
  const { data: rowsData, loading, error, refresh: refreshRows } = useResource<ParticipantRow[]>(loadRows, [loadRows]);
  const { data: allRows, refresh: refreshStats } = useResource<ParticipantRow[]>(loadStats, [loadStats]);
  const refreshAttendance = () => { refreshRows(); refreshStats(); };
  const rows = rowsData ?? [];
  const eligible = (allRows ?? []).filter((row) => row.registrationStatus === 'registered');
  const checkedIn = eligible.filter((row) => row.attendanceStatus === 'checked_in').length;

  useEffect(() => () => { cameraAttemptRef.current = false; scannerRef.current?.destroy(); scannerRef.current = null; }, []);

  const processQrToken = async (token: string) => {
    if (processingRef.current) return;
    processingRef.current = true;
    cameraAttemptRef.current = false;
    scannerRef.current?.destroy();
    scannerRef.current = null;
    setCameraState('idle');
    setSubmitting(true);
    setFeedback(null);
    try {
      const result = await services.attendance.checkInWithToken(eventId, organization.id, token.trim());
      const next = resultMessage(result);
      setFeedback(next);
      if (result.outcome === 'checked_in') refreshAttendance();
    } catch (cause) {
      setFeedback({ tone: 'error', message: cause instanceof Error ? cause.message : 'QR gagal divalidasi.' });
    } finally {
      setSubmitting(false);
      processingRef.current = false;
    }
  };

  const submitManual = async (rawCode = code) => {
    if (!rawCode.trim()) { setFeedback({ tone: 'error', message: 'Masukkan registration code terlebih dahulu.' }); return; }
    cameraAttemptRef.current = false;
    scannerRef.current?.destroy();
    scannerRef.current = null;
    setCameraState('idle');
    setSubmitting(true);
    setFeedback(null);
    try {
      const result = await services.attendance.checkInManually(eventId, organization.id, rawCode);
      const next = resultMessage(result);
      setFeedback(next);
      if (result.outcome === 'checked_in') { setCode(''); refreshAttendance(); }
    } catch (cause) {
      setFeedback({ tone: 'error', message: cause instanceof Error ? cause.message : 'Check-in manual gagal diproses.' });
    } finally { setSubmitting(false); }
  };

  const startCamera = async () => {
    setCameraError('');
    setFeedback(null);
    if (!window.isSecureContext) { setCameraError('Akses kamera memerlukan HTTPS atau localhost. Gunakan check-in manual.'); return; }
    if (!navigator.mediaDevices?.getUserMedia) { setCameraError('Browser ini tidak menyediakan akses kamera. Gunakan check-in manual.'); return; }
    if (!videoRef.current) { setCameraError('Area kamera belum siap. Coba lagi.'); return; }
    cameraAttemptRef.current = true;
    setCameraState('starting');
    try {
      scannerRef.current?.destroy();
      // Request permission directly from the user gesture so browser-specific
      // scanner errors cannot hide permission-denied versus no-camera states.
      const accessStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
      if (!cameraAttemptRef.current) { accessStream.getTracks().forEach((track) => track.stop()); return; }
      const preferredDevice = accessStream.getVideoTracks()[0]?.getSettings().deviceId;
      accessStream.getTracks().forEach((track) => track.stop());
      const scanner = new QrScanner(videoRef.current, (result) => { void processQrToken(result.data); }, {
        preferredCamera: preferredDevice || 'environment', maxScansPerSecond: 8, highlightScanRegion: true,
        onDecodeError: () => undefined,
      });
      scannerRef.current = scanner;
      await scanner.start();
      if (!cameraAttemptRef.current) { scanner.destroy(); scannerRef.current = null; return; }
      setCameraState('running');
    } catch (cause) {
      scannerRef.current?.destroy();
      scannerRef.current = null;
      if (!cameraAttemptRef.current) return;
      cameraAttemptRef.current = false;
      setCameraState('idle');
      setCameraError(cameraErrorMessage(cause));
    }
  };

  const scanImage = async (file?: File) => {
    if (!file) return;
    setCameraError('');
    try {
      const decoded = await QrScanner.scanImage(file, { returnDetailedScanResult: true });
      await processQrToken(decoded.data);
    } catch {
      setFeedback({ tone: 'error', message: 'QR tidak dapat dibaca dari gambar ini. Pastikan gambar QR jelas dan tidak terpotong.' });
    }
  };

  if (eventLoading) return <LoadingState label="Memuat event…" />;
  if (eventError || !event) return <ErrorState message={eventError ?? 'Event tidak ditemukan.'} onRetry={() => window.location.reload()} />;
  return <div className="page-stack">
    <Link className="back-link" to={`/demo/events/${event.id}`}><ArrowLeft size={16} /> Kembali ke detail event</Link>
    <div className="page-heading"><div><div className="eyebrow">ATTENDANCE DESK · {event.name}</div><h1>Check-in</h1><p>Scan QR peserta atau gunakan registration code untuk mencatat kehadiran.</p></div><div className="attendance-count"><Users size={17} /><strong>{checkedIn}</strong><span>/ {eligible.length} hadir</span></div></div>

    <section className="attendance-tools"><div className="checkin-panel">
      <div className="checkin-heading"><span className="checkin-icon"><Camera size={19} /></span><div><h2>QR scanner</h2><p>Kamera belakang dipilih jika tersedia. Izin hanya diminta setelah Anda memulai scanner.</p></div></div>
      <div className="camera-frame"><video ref={videoRef} muted playsInline aria-label="Live camera QR scanner" />{cameraState !== 'running' && <div className="camera-placeholder"><CameraOff size={25} /><span>{cameraState === 'starting' ? 'Meminta izin dan membuka kamera…' : 'Kamera belum aktif'}</span></div>}</div>
      <div className="scanner-actions"><Button type="button" onClick={() => void startCamera()} disabled={cameraState !== 'idle' || submitting}><Camera size={15} />{cameraState === 'starting' ? 'Membuka kamera…' : cameraState === 'running' ? 'Scanner aktif' : 'Mulai kamera'}</Button><label className="button button-secondary button-md image-scan-button"><ImageUp size={15} />Scan QR dari gambar<input aria-label="Scan QR dari gambar" type="file" accept="image/*" onChange={(e) => { void scanImage(e.target.files?.[0]); e.currentTarget.value = ''; }} /></label></div>
      {cameraState === 'running' && <p className="camera-running" role="status">Arahkan kamera ke QR. Scanner berhenti setelah satu hasil diproses.</p>}
      {cameraError && <div className="scanner-feedback scanner-error" role="alert">{cameraError}</div>}
      {feedback && <div className={`scanner-feedback scanner-${feedback.tone}`} role={feedback.tone === 'error' ? 'alert' : 'status'}>{feedback.message}</div>}
      <form className="checkin-form manual-checkin-form" onSubmit={(e) => { e.preventDefault(); void submitManual(); }}><input value={code} onChange={(e) => setCode(e.target.value)} placeholder="Registration code peserta" aria-label="Registration code" /><Button type="submit" disabled={submitting}>{submitting ? 'Memvalidasi…' : 'Check-in manual'}</Button></form>
      <p className="manual-checkin-note">Manual check-in memakai registration code sebagai referensi. QR selalu memakai token acak yang berbeda.</p>
    </div><div className="checkin-side"><div className="side-stat"><span>Registration aktif</span><strong>{eligible.length}</strong></div><div className="side-stat"><span>Sudah hadir</span><strong>{checkedIn}</strong></div><div className="side-stat"><span>Attendance rate</span><strong>{eligible.length ? Math.round(checkedIn / eligible.length * 100) : 0}%</strong></div><div className="attendance-method-legend"><strong>Metode check-in</strong><span><Camera size={14} /> QR scan</span><span>Manual registration code</span></div></div></section>

    <section className="panel attendance-list"><div className="attendance-list-head"><div><h2>Registered participants</h2><p>Status, waktu, dan metode kehadiran untuk event ini.</p></div><div className="search-field"><Search size={16} /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari peserta atau registration code…" aria-label="Search participants" /></div></div>
      {loading ? <LoadingState label="Memuat attendance…" /> : error ? <ErrorState message={error} onRetry={refreshAttendance} /> : rows.length === 0 ? <EmptyState title="No registered participants" description="Try clearing your search or check another event." /> : <div className="table-scroll"><table className="participants-table attendance-table"><thead><tr><th>Participant</th><th>Registration code</th><th>Registration</th><th>Attendance</th><th>Check-in time</th><th>Method</th><th>Action</th></tr></thead><tbody>{rows.map((row) => <tr key={row.registrationId}>
        <td><div className="table-person"><span className="avatar" style={{ background: row.avatarColor }}>{row.name.split(' ').map((part) => part[0]).join('')}</span><span><strong>{row.name}</strong><small>{row.email}</small></span></div></td><td><code>{row.registrationCode}</code></td><td><Badge status={row.registrationStatus} /></td><td><Badge status={row.attendanceStatus} /></td><td>{row.checkedInAt ? new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(row.checkedInAt)) : '—'}</td><td>{row.checkInMethod === 'qr' ? 'QR scan' : row.checkInMethod === 'manual' ? 'Manual' : '—'}</td><td>{row.attendanceStatus === 'checked_in' ? <span className="checked-label"><Check size={15} /> Sudah hadir</span> : row.registrationStatus === 'registered' ? <Button size="sm" variant="secondary" disabled={submitting} onClick={() => void submitManual(row.registrationCode)}>Manual check-in</Button> : '—'}</td>
      </tr>)}</tbody></table></div>}
    </section>
    <p className="demo-disclaimer">Camera uses this browser's media stream. QR decoding runs locally in the browser; no scan image or camera frame is uploaded.</p>
  </div>;
}
