import { useCallback, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { BadgeCheck, Search, ShieldAlert, ShieldCheck, ShieldX } from 'lucide-react';
import { useServices } from '../app/ServicesContext';
import { useResource } from '../app/useResource';
import { Button } from '../components/Button';
import { useToast } from '../components/Toast';
import type { PublicCertificateVerification } from '../types';

export function CertificateVerifyPage() {
  const [params, setParams] = useSearchParams();
  const initialCode = params.get('code') ?? '';
  const [input, setInput] = useState(initialCode);
  const [code, setCode] = useState(initialCode);
  const { services } = useServices();
  const { notify } = useToast();
  const load = useCallback(() => code ? services.certificates.verify(code) : Promise.resolve(undefined), [services, code]);
  const { data: certificate, loading, error } = useResource<PublicCertificateVerification | undefined>(load, [load]);

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!input.trim()) { notify('Masukkan verification code.', 'error'); return; }
    setParams({ code: input.trim() });
    setCode(input.trim());
  };

  const result = loading ? null : certificate?.status === 'issued' ? 'valid' : certificate?.status === 'revoked' ? 'revoked' : certificate ? 'invalid' : code ? 'invalid' : null;
  return <main className="verify-page"><div className="verify-brand"><span className="brand-mark"><BadgeCheck size={20} /></span> EventCert <span>PUBLIC VERIFICATION</span></div><section className="verify-card"><div className="verify-icon"><ShieldCheck size={22} /></div><div className="eyebrow">TRUST, MADE VERIFIABLE</div><h1>Verify a certificate</h1><p>Enter the unique verification code printed on the certificate.</p><form className="verify-form" onSubmit={submit}><label htmlFor="verification-code">Verification code</label><div><Search size={17} /><input id="verification-code" value={input} onChange={(event) => setInput(event.target.value)} placeholder="ECV-xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx" autoCapitalize="characters" /><Button type="submit" disabled={loading}>{loading ? 'Checking…' : 'Verify'}</Button></div></form>
    {error && <div className="verify-result verify-invalid"><ShieldAlert size={20} /><div><strong>Unable to verify</strong><p>{error}</p></div></div>}
    {!error && result === 'valid' && certificate && <div className="verify-result verify-valid"><ShieldCheck size={21} /><div><strong>Valid · issued</strong><p>This credential was issued by the organization shown below.</p><dl><div><dt>Participant</dt><dd>{certificate.participantName}</dd></div><div><dt>Event</dt><dd>{certificate.eventName}</dd></div><div><dt>Organizer</dt><dd>{certificate.organizerName}</dd></div><div><dt>Event date</dt><dd>{new Intl.DateTimeFormat('en', { dateStyle: 'long' }).format(new Date(certificate.eventStartsAt))}</dd></div><div><dt>Issued</dt><dd>{new Intl.DateTimeFormat('en', { dateStyle: 'long' }).format(new Date(certificate.issuedAt))}</dd></div><div><dt>Certificate no.</dt><dd>{certificate.certificateNumber}</dd></div></dl></div></div>}
    {!error && result === 'revoked' && certificate && <div className="verify-result verify-revoked"><ShieldX size={21} /><div><strong>Revoked</strong><p>This certificate is no longer valid.</p><dl><div><dt>Participant</dt><dd>{certificate.participantName}</dd></div><div><dt>Event</dt><dd>{certificate.eventName}</dd></div><div><dt>Organizer</dt><dd>{certificate.organizerName}</dd></div><div><dt>Event date</dt><dd>{new Intl.DateTimeFormat('en', { dateStyle: 'long' }).format(new Date(certificate.eventStartsAt))}</dd></div><div><dt>Issued</dt><dd>{new Intl.DateTimeFormat('en', { dateStyle: 'long' }).format(new Date(certificate.issuedAt))}</dd></div><div><dt>Certificate no.</dt><dd>{certificate.certificateNumber}</dd></div></dl></div></div>}
    {!error && result === 'invalid' && <div className="verify-result verify-invalid"><ShieldAlert size={21} /><div><strong>Invalid or unissued certificate</strong><p>No active credential matches this code. Check the code and try again.</p></div></div>}
    <div className="verify-footnote"><ShieldCheck size={15} /> Verification shows public certificate status only. Private contact and registration details are never displayed.</div>
  </section><footer>EventCert 2.0 Â· Digital credential demonstration</footer></main>;
}

