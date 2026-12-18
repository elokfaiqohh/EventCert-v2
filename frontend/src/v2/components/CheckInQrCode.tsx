import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Download, Maximize2, X } from 'lucide-react';

export function CheckInQrCode({ token, eventName, eventSlug }: { token: string; eventName: string; eventSlug: string }) {
  const [image, setImage] = useState('');
  const [error, setError] = useState('');
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setImage('');
    setError('');
    QRCode.toDataURL(token, { errorCorrectionLevel: 'Q', margin: 2, width: 360, color: { dark: '#172033', light: '#ffffff' } })
      .then((dataUrl) => { if (!cancelled) setImage(dataUrl); })
      .catch(() => { if (!cancelled) setError('QR check-in gagal dibuat. Muat ulang halaman untuk mencoba lagi.'); });
    return () => { cancelled = true; };
  }, [token]);

  if (error) return <p className="qr-error" role="alert">{error}</p>;
  return <section className="checkin-qr-card" aria-label={`QR check-in untuk ${eventName}`}>
    <div className="checkin-qr-heading"><div><strong>QR check-in</strong><small>Tunjukkan kode ini kepada petugas event.</small></div><span>PRIVATE TOKEN</span></div>
    {image ? <button className="checkin-qr-image-button" type="button" aria-label="Perbesar QR check-in" onClick={() => setExpanded(true)}><img data-testid="checkin-qr" src={image} alt={`QR check-in ${eventName}`} /></button> : <div className="checkin-qr-loading" role="status">Membuat QR…</div>}
    <a className="button button-secondary button-sm qr-download" href={image || undefined} download={`eventcert-checkin-${eventSlug}.png`} aria-disabled={!image}><Download size={14} /> Simpan QR</a>
    {expanded && <div className="checkin-qr-lightbox" role="dialog" aria-modal="true" aria-label={`QR check-in ${eventName}`} onClick={() => setExpanded(false)}><button type="button" className="icon-button" aria-label="Tutup QR" onClick={() => setExpanded(false)}><X size={20} /></button><img src={image} alt={`QR check-in ${eventName}`} /><span>{eventName}</span><small>QR check-in · token privat</small></div>}
    <small className="qr-private-note"><Maximize2 size={13} /> Token acak; tidak memuat informasi pribadi. Jangan bagikan QR ini.</small>
  </section>;
}
