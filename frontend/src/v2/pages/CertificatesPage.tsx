import { useCallback, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, Download, Eye, ExternalLink, Search, ShieldCheck } from 'lucide-react';
import { useServices, useWorkspace } from '../app/ServicesContext';
import { useResource } from '../app/useResource';
import { Badge } from '../components/Badge';
import { Button } from '../components/Button';
import { Dialog } from '../components/Dialog';
import { EmptyState, ErrorState, LoadingState } from '../components/DataState';
import { useToast } from '../components/Toast';
import { buildCertificateTemplate, renderCertificateSvg } from '../certificates/template';
import type { CertificateView } from '../types';

export function CertificatesPage() {
  const { services } = useServices();
  const { organization } = useWorkspace();
  const { notify } = useToast();
  const [search, setSearch] = useState('');
  const [preview, setPreview] = useState<CertificateView | null>(null);
  const [revokeTarget, setRevokeTarget] = useState<CertificateView | null>(null);
  const [reason, setReason] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const load = useCallback(() => services.certificates.list(organization.id, search), [services, organization.id, search]);
  const loadEligibility = useCallback(() => services.certificates.eligibility(organization.id), [services, organization.id]);
  const { data: certificatesData, loading, error, refresh } = useResource<CertificateView[]>(load, [load]);
  const { data: eligibilityData, loading: eligibilityLoading, error: eligibilityError, refresh: refreshEligibility } = useResource(loadEligibility, [loadEligibility]);
  const certificates = certificatesData ?? [];
  const eligible = (eligibilityData ?? []).filter((item) => item.eligible);
  const refreshAll = () => { refresh(); refreshEligibility(); };

  const issue = async (registrationId: string) => {
    setBusyId(registrationId);
    try {
      const certificate = await services.certificates.issue(registrationId, organization.id);
      notify('Sertifikat berhasil diterbitkan.');
      setPreview(certificate);
      refreshAll();
    } catch (cause) { notify(cause instanceof Error ? cause.message : 'Sertifikat gagal diterbitkan.', 'error'); }
    finally { setBusyId(null); }
  };
  const revoke = async () => {
    if (!revokeTarget || reason.trim().length < 5) return;
    try { await services.certificates.revoke(revokeTarget.id, organization.id, reason); notify('Sertifikat dicabut.', 'info'); setRevokeTarget(null); setReason(''); refreshAll(); }
    catch (cause) { notify(cause instanceof Error ? cause.message : 'Sertifikat gagal dicabut.', 'error'); }
  };
  const download = async (certificate: CertificateView) => {
    setBusyId(certificate.id);
    try {
      const file = await services.certificates.downloadPdf(certificate.id, organization.id);
      const url = URL.createObjectURL(file);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `eventcert-${certificate.certificateNumber}.pdf`;
      anchor.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (cause) { notify(cause instanceof Error ? cause.message : 'PDF gagal dibuat.', 'error'); }
    finally { setBusyId(null); }
  };

  return <div className="page-stack">
    <div className="page-heading"><div><div className="eyebrow">CREDENTIALS & TRUST</div><h1>Certificates</h1><p>Check attendance eligibility, issue credentials, download PDFs, and manage revocation.</p></div><Link className="button button-secondary button-md" to="/verify"><ExternalLink size={16} /> Public verification</Link></div>
    <section className="certificate-summary"><div><span className="certificate-summary-icon"><Award size={19} /></span><span><small>ISSUED IN WORKSPACE</small><strong>{certificates.filter((item) => item.status === 'issued').length}</strong></span></div><div><span className="certificate-summary-icon pending"><ShieldCheck size={19} /></span><span><small>ELIGIBLE TO ISSUE</small><strong>{eligible.length}</strong></span></div><p>PDF dibuat lokal di browser dalam demo mode.</p></section>
    <section className="panel certificate-panel"><div className="certificate-toolbar"><div><h2>Issuance eligibility</h2><p>Eligibility memerlukan registration aktif, attendance record yang cocok, dan event completed.</p></div></div>
      {eligibilityLoading ? <LoadingState label="Memeriksa eligibility…" /> : eligibilityError ? <ErrorState message={eligibilityError} onRetry={refreshEligibility} /> : (eligibilityData ?? []).length === 0 ? <EmptyState title="Belum ada registration" description="Data pendaftaran pada workspace ini akan muncul di sini." /> : <div className="table-scroll"><table className="participants-table certificate-table"><thead><tr><th>Participant</th><th>Event</th><th>Eligibility</th><th>Action</th></tr></thead><tbody>{eligibilityData!.map((item) => <tr key={item.registrationId}><td><strong>{item.participantName}</strong></td><td>{item.eventName}</td><td>{item.eligible ? <Badge status="issued" /> : <span className="muted-copy">{item.reason}</span>}</td><td>{item.eligible ? <Button size="sm" disabled={busyId === item.registrationId} onClick={() => void issue(item.registrationId)}>{busyId === item.registrationId ? 'Issuing…' : 'Issue certificate'}</Button> : <span className="muted-copy">—</span>}</td></tr>)}</tbody></table></div>}
    </section>
    <section className="panel certificate-panel"><div className="certificate-toolbar"><div><h2>Certificate records</h2><p>Issued credentials remain available in this workspace; revoked records are retained.</p></div><div className="search-field"><Search size={16} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search participant, event, or number…" aria-label="Search certificates" /></div></div>
      {loading ? <LoadingState label="Loading certificates…" /> : error ? <ErrorState message={error} onRetry={refresh} /> : certificates.length === 0 ? <EmptyState title="No certificates found" description="Certificates you issue will appear here." /> : <div className="table-scroll"><table className="participants-table certificate-table"><thead><tr><th>Participant</th><th>Event</th><th>Certificate number</th><th>Issue date</th><th>Status</th><th>Actions</th></tr></thead><tbody>{certificates.map((item) => <tr key={item.id}><td><strong>{item.participantName}</strong></td><td>{item.eventName}</td><td><code>{item.certificateNumber}</code></td><td>{item.issuedAt ? new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium' }).format(new Date(item.issuedAt)) : '—'}</td><td><Badge status={item.status} /></td><td><div className="table-actions"><button className="icon-button" aria-label={`Preview ${item.certificateNumber}`} onClick={() => setPreview(item)}><Eye size={17} /></button>{item.status === 'issued' && <><Button size="sm" variant="secondary" disabled={busyId === item.id} onClick={() => void download(item)}><Download size={14} /> PDF</Button><Button size="sm" variant="danger" onClick={() => { setRevokeTarget(item); setReason(''); }}>Revoke</Button></>}{item.status === 'revoked' && <Link to={`/verify?code=${encodeURIComponent(item.verificationCode)}`} className="text-link">Verify status</Link>}</div></td></tr>)}</tbody></table></div>}
    </section>
    <Dialog open={Boolean(revokeTarget)} title="Revoke certificate" onClose={() => setRevokeTarget(null)}><div className="dialog-body"><p className="confirm-copy">Certificate {revokeTarget?.certificateNumber} akan ditandai revoked pada verifikasi publik. Record tidak dihapus.</p><label className="form-field"><span>Reason (minimum 5 characters)</span><textarea rows={3} value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Explain why this certificate is being revoked" /></label><div className="dialog-actions"><Button variant="secondary" onClick={() => setRevokeTarget(null)}>Keep certificate</Button><Button variant="danger" disabled={reason.trim().length < 5} onClick={() => void revoke()}>Revoke certificate</Button></div></div></Dialog>
    <Dialog open={Boolean(preview)} title={`Certificate preview${preview?.status === 'revoked' ? ' · REVOKED' : ''}`} wide onClose={() => setPreview(null)}>{preview && <div className="certificate-preview-wrap"><img className="certificate-svg-preview" src={`data:image/svg+xml,${encodeURIComponent(renderCertificateSvg(buildCertificateTemplate(preview)))}`} alt={`Certificate for ${preview.participantName}`} />{preview.status === 'issued' && <div className="dialog-actions"><Link className="button button-secondary button-md" to={`/verify?code=${encodeURIComponent(preview.verificationCode)}`} onClick={() => setPreview(null)}>Public verification</Link><Button disabled={busyId === preview.id} onClick={() => void download(preview)}><Download size={15} /> Download PDF</Button></div>}{preview.status === 'revoked' && <p className="verify-result verify-revoked">This certificate has been revoked and cannot be downloaded as valid.</p>}</div>}</Dialog>
  </div>;
}
