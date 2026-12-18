import type { CertificateView } from '../types';

export interface CertificateTemplateData {
  participantName: string;
  eventName: string;
  organizerName: string;
  organizationName: string;
  eventDate: string;
  certificateNumber: string;
  issuedDate: string;
  verificationCode: string;
  revoked: boolean;
}

const formatDate = (value: string) => new Intl.DateTimeFormat('en', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(value));

/** One normalized data model is consumed by both the preview and PDF renderer. */
export function buildCertificateTemplate(certificate: CertificateView): CertificateTemplateData {
  const start = formatDate(certificate.eventStartsAt);
  const end = formatDate(certificate.eventEndsAt);
  return {
    participantName: certificate.participantName,
    eventName: certificate.eventName,
    organizerName: certificate.organizerName,
    organizationName: certificate.organizationName,
    eventDate: start === end ? start : `${start} – ${end}`,
    certificateNumber: certificate.certificateNumber,
    issuedDate: certificate.issuedAt ? formatDate(certificate.issuedAt) : 'Not issued',
    verificationCode: certificate.verificationCode,
    revoked: certificate.status === 'revoked',
  };
}

export function escapeXml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[character]!);
}

function organizationInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  return words.slice(0, 2).map((word) => word[0]).join('').toUpperCase() || 'EC';
}

function wrapToLines(text: string, maxWidth: number, fontSize: number): string[] {
  const maxChars = Math.max(6, Math.floor(maxWidth / (fontSize * 0.58)));
  const words = text.trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';
  const pushToken = (token: string) => {
    let rest = token;
    while (rest.length > maxChars) {
      lines.push(rest.slice(0, maxChars));
      rest = rest.slice(maxChars);
    }
    current = rest;
  };
  for (const word of words) {
    if (!current) {
      if (word.length > maxChars) pushToken(word);
      else current = word;
    } else if (`${current} ${word}`.length <= maxChars) current = `${current} ${word}`;
    else {
      lines.push(current);
      current = '';
      if (word.length > maxChars) pushToken(word);
      else current = word;
    }
  }
  if (current) lines.push(current);
  return lines.length ? lines : [text];
}

function fitText(text: string, maxWidth: number, sizes: number[], maxLinesFor: (size: number) => number): { fontSize: number; lines: string[] } {
  for (const size of sizes) {
    const lines = wrapToLines(text, maxWidth, size);
    if (lines.length <= maxLinesFor(size)) return { fontSize: size, lines };
  }
  const size = sizes[sizes.length - 1];
  return { fontSize: size, lines: wrapToLines(text, maxWidth, size) };
}

/** Shared vector artwork; this SVG is the visual source for preview and PDF. */
export function renderCertificateSvg(data: CertificateTemplateData): string {
  const name = fitText(data.participantName, 880, [58, 50, 44, 38, 33, 29, 25, 22], (size) => (size >= 29 ? 2 : 3));
  const event = fitText(data.eventName, 880, [30, 27, 24, 21, 18], (size) => (size >= 24 ? 1 : 2));
  const nameLineHeight = name.fontSize * 1.12;
  const nameBaselines = name.lines.map((_, index) => 410 - ((name.lines.length - 1) * nameLineHeight) / 2 + index * nameLineHeight);
  const underlineY = Math.min(460, nameBaselines[nameBaselines.length - 1] + 24);
  const eventLineHeight = event.fontSize * 1.1;
  const eventBaselines = event.lines.map((_, index) => 526 - ((event.lines.length - 1) * eventLineHeight) / 2 + index * eventLineHeight);
  const organizerY = Math.max(562, eventBaselines[eventBaselines.length - 1] + 20);
  const nameText = name.lines.map((line, index) => `<text x="600" y="${nameBaselines[index].toFixed(1)}" text-anchor="middle" fill="#172b4d" font-family="Georgia,serif" font-size="${name.fontSize}" font-weight="700">${escapeXml(line)}</text>`).join('');
  const eventText = event.lines.map((line, index) => `<text x="600" y="${eventBaselines[index].toFixed(1)}" text-anchor="middle" fill="#253957" font-family="Georgia,serif" font-size="${event.fontSize}" font-weight="700">${escapeXml(line)}</text>`).join('');
  const stamp = data.revoked ? '<text x="600" y="440" text-anchor="middle" fill="#b42318" opacity=".22" font-size="90" font-weight="700" transform="rotate(-18 600 440)">REVOKED</text>' : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="848" viewBox="0 0 1200 848"><rect width="1200" height="848" fill="#fbfaf5"/><rect x="28" y="28" width="1144" height="792" rx="8" fill="none" stroke="#c69a43" stroke-width="3"/><rect x="42" y="42" width="1116" height="764" rx="4" fill="none" stroke="#e5d5ad" stroke-width="1"/><circle cx="600" cy="108" r="33" fill="#1d3557"/><text x="600" y="117" text-anchor="middle" fill="#e9cf87" font-family="Arial,sans-serif" font-size="22" font-weight="700" letter-spacing="1">${escapeXml(organizationInitials(data.organizationName))}</text><text x="600" y="166" text-anchor="middle" fill="#1d3557" font-family="Georgia,serif" font-size="${data.organizationName.length > 36 ? 19 : 23}" letter-spacing="2">${escapeXml(data.organizationName)}</text><text x="600" y="220" text-anchor="middle" fill="#9a7428" font-family="Arial,sans-serif" font-size="17" letter-spacing="5">CERTIFICATE OF PARTICIPATION</text><text x="600" y="276" text-anchor="middle" fill="#253957" font-family="Georgia,serif" font-size="41">Certificate of Achievement</text><text x="600" y="334" text-anchor="middle" fill="#667085" font-family="Georgia,serif" font-size="20" font-style="italic">This certificate is proudly presented to</text>${nameText}<path d="M410 ${underlineY.toFixed(1)}h380" stroke="#c69a43" stroke-width="2"/><text x="600" y="486" text-anchor="middle" fill="#475467" font-family="Arial,sans-serif" font-size="20">For attending</text>${eventText}<text x="600" y="${organizerY.toFixed(1)}" text-anchor="middle" fill="#667085" font-family="Arial,sans-serif" font-size="17">Organized by ${escapeXml(data.organizerName)} · ${escapeXml(data.eventDate)}</text><line x1="145" y1="626" x2="1055" y2="626" stroke="#e5d5ad"/><text x="150" y="674" fill="#8a6b2e" font-family="Arial,sans-serif" font-size="13" letter-spacing="2">CERTIFICATE NUMBER</text><text x="150" y="702" fill="#253957" font-family="Arial,sans-serif" font-size="18">${escapeXml(data.certificateNumber)}</text><text x="600" y="674" fill="#8a6b2e" font-family="Arial,sans-serif" font-size="13" letter-spacing="2">ISSUED</text><text x="600" y="702" fill="#253957" font-family="Arial,sans-serif" font-size="18">${escapeXml(data.issuedDate)}</text><text x="1050" y="674" text-anchor="end" fill="#8a6b2e" font-family="Arial,sans-serif" font-size="13" letter-spacing="2">VERIFICATION CODE</text><text x="1050" y="702" text-anchor="end" fill="#253957" font-family="Arial,sans-serif" font-size="17">${escapeXml(data.verificationCode)}</text><text x="600" y="768" text-anchor="middle" fill="#667085" font-family="Arial,sans-serif" font-size="13">Verify at EventCert · Digital credential</text>${stamp}</svg>`;
}
