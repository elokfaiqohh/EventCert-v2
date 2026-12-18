<?php

namespace App\Services\V2;

use App\Models\V2\Certificate;
use Illuminate\Support\Str;

/**
 * Generates a minimal, dependency-free single-page landscape A4 PDF from the
 * stored certificate data. The content stream is intentionally uncompressed so
 * it remains inspectable in tests and easy to audit.
 */
class CertificatePdfGenerator
{
    public function generate(Certificate $certificate): string
    {
        $certificate->loadMissing(['organization', 'event.creator', 'registration.participant']);

        $participantName = $certificate->registration?->participant?->name ?? '';
        $eventName = $certificate->event?->name ?? '';
        $organizationName = $certificate->organization?->name ?? '';
        $organizer = $certificate->event?->settings['organizer']
            ?? $certificate->event?->creator?->name
            ?? '';
        $startsAt = $certificate->event?->starts_at?->format('d M Y') ?? '';
        $endsAt = $certificate->event?->ends_at?->format('d M Y') ?? '';
        $issuedAt = $certificate->issued_at?->format('d M Y') ?? '';
        $location = $certificate->event?->location ?? '';

        $content = $this->contentStream([
            'organization' => $organizationName,
            'participant' => $participantName,
            'event' => $eventName,
            'organizer' => $organizer,
            'dateRange' => $startsAt === $endsAt ? $startsAt : $startsAt.' - '.$endsAt,
            'location' => $location,
            'certificateNumber' => $certificate->certificate_number,
            'verificationCode' => $certificate->verification_code,
            'issuedAt' => $issuedAt,
        ]);

        return $this->assemble($content);
    }

    private function contentStream(array $data): string
    {
        $commands = [];
        $commands[] = 'q 0.97 0.98 1 rg 0 0 841.89 595.28 re f Q';
        $commands[] = 'q 0.15 0.39 0.92 RG 3 w 32 32 777.89 531.28 re S Q';
        $commands[] = 'q 0.15 0.39 0.92 rg 72 464 697.89 2 re f Q';

        $y = 524;
        $commands[] = $this->text(72, $y, 13, 'F2', 0.25, 0.32, 0.45, $this->upper($data['organization']));
        $commands[] = $this->text(72, 482, 28, 'F2', 0.1, 0.16, 0.28, 'CERTIFICATE OF PARTICIPATION');
        $commands[] = $this->text(72, 438, 13, 'F1', 0.3, 0.36, 0.45, 'This certificate is proudly presented to');

        $y = 396;
        foreach ($this->wrap($data['participant'], 34, 2) as $line) {
            $commands[] = $this->text(72, $y, 25, 'F2', 0.08, 0.24, 0.62, $line);
            $y -= 32;
        }

        $y -= 6;
        $commands[] = $this->text(72, $y, 13, 'F1', 0.3, 0.36, 0.45, 'for participation in');
        $y -= 36;
        foreach ($this->wrap($data['event'], 44, 2) as $line) {
            $commands[] = $this->text(72, $y, 20, 'F2', 0.1, 0.16, 0.28, $line);
            $y -= 26;
        }

        $y -= 12;
        $held = trim('Held on '.$data['dateRange'].($data['location'] !== '' ? ' at '.$data['location'] : ''));
        $commands[] = $this->text(72, $y, 11, 'F1', 0.3, 0.36, 0.45, Str::limit($held, 110, ''));
        $y -= 20;
        if ($data['organizer'] !== '') {
            $commands[] = $this->text(72, $y, 11, 'F1', 0.3, 0.36, 0.45, 'Organizer: '.$data['organizer']);
        }

        $commands[] = 'q 0.8 0.84 0.9 RG 0.75 w 72 138 m 769.89 138 l S Q';
        $commands[] = $this->text(72, 116, 10.5, 'F1', 0.2, 0.26, 0.36, 'Certificate Number: '.$data['certificateNumber']);
        $commands[] = $this->text(72, 100, 10.5, 'F1', 0.2, 0.26, 0.36, 'Verification Code: '.$data['verificationCode']);
        $commands[] = $this->text(72, 84, 10.5, 'F1', 0.2, 0.26, 0.36, 'Issued on: '.$data['issuedAt']);
        $commands[] = $this->text(430, 84, 9.5, 'F1', 0.35, 0.4, 0.5, 'Verify using the code above on the EventCert public verification page.');

        return implode("\n", $commands)."\n";
    }

    private function upper(string $value): string
    {
        return mb_strtoupper(Str::ascii($value));
    }

    private function clean(string $value): string
    {
        $ascii = Str::ascii($value);
        $ascii = preg_replace('/[\x00-\x1F\x7F]/', ' ', $ascii) ?? '';

        return str_replace(['\\', '(', ')'], ['\\\\', '\\(', '\\)'], $ascii);
    }

    private function text(float $x, float $y, float $size, string $font, float $r, float $g, float $b, string $text): string
    {
        $escaped = $this->clean($text);

        return sprintf(
            'BT %.3F %.3F %.3F rg /%s %.2F Tf 1 0 0 1 %.2F %.2F Tm (%s) Tj ET',
            $r,
            $g,
            $b,
            $font,
            $size,
            $x,
            $y,
            $escaped
        );
    }

    private function wrap(string $value, int $chars, int $maxLines): array
    {
        $ascii = trim(preg_replace('/\s+/', ' ', Str::ascii($value)) ?? '');
        if ($ascii === '') {
            return [''];
        }

        $lines = explode("\n", wordwrap($ascii, $chars, "\n", true));

        if (count($lines) > $maxLines) {
            $lines = array_slice($lines, 0, $maxLines);
            $last = $lines[$maxLines - 1];
            $lines[$maxLines - 1] = rtrim(mb_substr($last, 0, max(1, $chars - 1))).'…';
            $lines[$maxLines - 1] = str_replace('…', '...', $lines[$maxLines - 1]);
        }

        return $lines;
    }

    private function assemble(string $content): string
    {
        $objects = [
            1 => '<< /Type /Catalog /Pages 2 0 R >>',
            2 => '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
            3 => '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 841.89 595.28] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>',
            4 => '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
            5 => '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>',
            6 => '<< /Length '.strlen($content)." >>\nstream\n".$content.'endstream',
        ];

        $pdf = "%PDF-1.4\n%\xE2\xE3\xCF\xD3\n";
        $offsets = [0 => 0];

        foreach ($objects as $number => $body) {
            $offsets[$number] = strlen($pdf);
            $pdf .= $number." 0 obj\n".$body."\nendobj\n";
        }

        $xrefOffset = strlen($pdf);
        $pdf .= "xref\n0 ".(count($objects) + 1)."\n";
        $pdf .= "0000000000 65535 f \n";

        for ($i = 1; $i <= count($objects); $i++) {
            $pdf .= sprintf("%010d 00000 n \n", $offsets[$i]);
        }

        $pdf .= 'trailer << /Size '.(count($objects) + 1).' /Root 1 0 R >>'."\n";
        $pdf .= "startxref\n".$xrefOffset."\n%%EOF\n";

        return $pdf;
    }
}
