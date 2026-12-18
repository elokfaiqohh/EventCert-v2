import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import type { CertificateTemplateData } from './template';
import { renderCertificateSvg } from './template';

async function svgToPng(svg: string): Promise<Uint8Array> {
  const image = new Image();
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }));
  try {
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error('Template sertifikat gagal dirender untuk PDF.'));
      image.src = url;
    });
    const canvas = document.createElement('canvas');
    canvas.width = 2400;
    canvas.height = 1696;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas tidak tersedia untuk membuat PDF.');
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((result) => result ? resolve(result) : reject(new Error('Gambar PDF gagal dibuat.')), 'image/png'));
    return new Uint8Array(await blob.arrayBuffer());
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function generateCertificatePdf(data: CertificateTemplateData): Promise<Blob> {
  if (data.revoked) throw new Error('Sertifikat yang dicabut tidak dapat diunduh sebagai dokumen valid.');
  const pdf = await PDFDocument.create();
  pdf.setTitle(`Certificate ${data.certificateNumber}`);
  pdf.setSubject(`Public verification code ${data.verificationCode}`);
  pdf.setKeywords([data.verificationCode, data.certificateNumber]);
  const page = pdf.addPage([841.89, 595.28]);
  const png = await pdf.embedPng(await svgToPng(renderCertificateSvg(data)));
  page.drawImage(png, { x: 0, y: 0, width: page.getWidth(), height: page.getHeight() });
  // Keep an accessible/searchable text layer in the PDF while the visible artwork
  // is rendered from the exact SVG used for the browser preview.
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const searchableText = [data.participantName, data.eventName, data.organizerName, data.organizationName, data.eventDate, data.certificateNumber, data.issuedDate, data.verificationCode].join(' · ');
  page.drawText(searchableText, { x: 1, y: 1, size: 1, font, color: rgb(1, 1, 1), opacity: 0 });
  const bytes = await pdf.save();
  return new Blob([bytes.slice().buffer as ArrayBuffer], { type: 'application/pdf' });
}
