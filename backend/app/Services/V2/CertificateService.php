<?php

namespace App\Services\V2;

use App\Exceptions\V2\ApiException;
use App\Http\Resources\V2\CertificateResource;
use App\Http\Resources\V2\PublicCertificateResource;
use App\Models\V2\Attendance;
use App\Models\V2\AuditLog;
use App\Models\V2\Certificate;
use App\Models\V2\CertificateTemplate;
use App\Models\V2\Organization;
use App\Models\V2\Registration;
use App\Models\V2\User;
use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class CertificateService
{
    public function __construct(private readonly CertificatePdfGenerator $pdfGenerator)
    {
    }

    public function list(Organization $organization, ?string $search = null): array
    {
        $query = Certificate::query()
            ->where('organization_id', $organization->id)
            ->with($this->relations())
            ->orderByDesc('id');

        if (filled($search)) {
            $term = '%'.str_replace(['%', '_'], ['\%', '\_'], trim((string) $search)).'%';
            $query->where(function ($inner) use ($term): void {
                $inner->where('certificate_number', 'ilike', $term)
                    ->orWhere('verification_code', 'ilike', $term)
                    ->orWhereHas('registration.participant', fn ($participant) => $participant->where('name', 'ilike', $term))
                    ->orWhereHas('event', fn ($event) => $event->where('name', 'ilike', $term));
            });
        }

        return $query->get()
            ->map(fn (Certificate $certificate) => (new CertificateResource($certificate))->resolve())
            ->all();
    }

    public function get(Organization $organization, int $certificateId): array
    {
        return (new CertificateResource($this->findCertificate($organization, $certificateId)))->resolve();
    }

    public function eligibility(Organization $organization): array
    {
        $registrations = Registration::query()
            ->where('organization_id', $organization->id)
            ->with(['participant', 'event', 'attendance', 'certificate'])
            ->orderByDesc('registered_at')
            ->get();

        return $registrations->map(function (Registration $registration): array {
            $event = $registration->event;
            $certificate = $registration->certificate;
            $eligible = false;
            $reason = null;

            $relationsConsistent = $event !== null
                && (int) $event->organization_id === (int) $registration->organization_id
                && $registration->participant !== null
                && (int) $registration->participant->organization_id === (int) $registration->organization_id;

            if (! $relationsConsistent) {
                $reason = 'Relasi data peserta dan event tidak konsisten.';
            } elseif ($registration->status === 'cancelled') {
                $reason = 'Registrasi telah dibatalkan.';
            } elseif ($registration->status !== 'registered') {
                $reason = 'Registrasi belum berstatus terdaftar.';
            } elseif ($registration->attendance === null) {
                $reason = 'Peserta belum melakukan check-in.';
            } elseif ($event->status !== 'completed') {
                $reason = 'Event belum berstatus selesai.';
            } elseif ($certificate !== null && $certificate->status === 'issued') {
                $reason = 'Sertifikat sudah diterbitkan.';
            } elseif ($certificate !== null && $certificate->status === 'revoked') {
                $reason = 'Sertifikat telah dicabut dan tidak dapat diterbitkan ulang.';
            } else {
                $eligible = true;
            }

            $payload = [
                'registrationId' => (string) $registration->id,
                'eventId' => (string) $registration->event_id,
                'participantName' => $registration->participant?->name ?? '',
                'eventName' => $event?->name ?? '',
                'eligible' => $eligible,
            ];

            if ($reason !== null) {
                $payload['reason'] = $reason;
            }

            if ($certificate !== null) {
                $payload['certificateStatus'] = $certificate->status;
            }

            return $payload;
        })->all();
    }

    public function issue(Organization $organization, int $registrationId, User $actor): array
    {
        $certificate = DB::transaction(function () use ($organization, $registrationId, $actor): Certificate {
            $registration = Registration::query()
                ->where('organization_id', $organization->id)
                ->whereKey($registrationId)
                ->lockForUpdate()
                ->first();

            if ($registration === null) {
                throw new ApiException('Registrasi tidak ditemukan.', 404, 'not_found');
            }

            $registration->load(['participant', 'event', 'attendance', 'certificate']);
            $event = $registration->event;

            if (
                $registration->status !== 'registered'
                || $registration->participant === null
                || (int) $registration->participant->organization_id !== (int) $organization->id
                || $event === null
                || (int) $event->organization_id !== (int) $organization->id
            ) {
                throw new ApiException('Registrasi tidak memenuhi syarat penerbitan sertifikat.', 409, 'not_eligible');
            }

            $existing = Certificate::query()
                ->where('organization_id', $organization->id)
                ->where('registration_id', $registration->id)
                ->lockForUpdate()
                ->first();

            if ($existing !== null && $existing->status === 'revoked') {
                throw new ApiException('Sertifikat telah dicabut dan tidak dapat diterbitkan ulang.', 409, 'certificate_revoked');
            }

            if ($registration->attendance === null) {
                throw new ApiException('Peserta belum melakukan check-in.', 409, 'not_eligible');
            }

            if ($event->status !== 'completed') {
                throw new ApiException('Event belum berstatus selesai.', 409, 'not_eligible');
            }

            if ($existing !== null && $existing->status === 'issued') {
                return $existing;
            }

            $templateId = CertificateTemplate::query()
                ->where('organization_id', $organization->id)
                ->where('status', 'active')
                ->where('is_default', true)
                ->value('id');

            if ($existing !== null) {
                $existing->update([
                    'status' => 'issued',
                    'issued_at' => now(),
                    'issued_by' => $actor->id,
                    'template_id' => $existing->template_id ?? $templateId,
                    'certificate_number' => $existing->certificate_number,
                    'verification_code' => $existing->verification_code,
                ]);
                $certificate = $existing->fresh();
            } else {
                $certificate = Certificate::query()->create([
                    'organization_id' => $organization->id,
                    'event_id' => $event->id,
                    'registration_id' => $registration->id,
                    'template_id' => $templateId,
                    'issued_by' => $actor->id,
                    'certificate_number' => $this->generateCertificateNumber(),
                    'verification_code' => (string) Str::uuid(),
                    'status' => 'issued',
                    'issued_at' => now(),
                ]);
            }

            AuditLog::query()->create([
                'organization_id' => $organization->id,
                'actor_id' => $actor->id,
                'action' => 'certificate.issued',
                'subject_type' => 'certificate',
                'subject_id' => $certificate->id,
                'properties' => [
                    'registration_id' => $registration->id,
                    'certificate_number' => $certificate->certificate_number,
                ],
                'occurred_at' => now(),
            ]);

            return $certificate;
        });

        return $this->get($organization, (int) $certificate->id);
    }

    public function revoke(Organization $organization, int $certificateId, string $reason, User $actor): array
    {
        $reason = trim($reason);

        if (mb_strlen($reason) < 5) {
            throw new ApiException('Alasan pencabutan minimal 5 karakter.', 422, 'validation', [
                'reason' => ['Alasan pencabutan minimal 5 karakter.'],
            ]);
        }

        DB::transaction(function () use ($organization, $certificateId, $reason, $actor): void {
            $certificate = Certificate::query()
                ->where('organization_id', $organization->id)
                ->whereKey($certificateId)
                ->lockForUpdate()
                ->first();

            if ($certificate === null) {
                throw new ApiException('Sertifikat tidak ditemukan.', 404, 'not_found');
            }

            if ($certificate->status === 'revoked') {
                throw new ApiException('Sertifikat sudah dicabut.', 409, 'already_revoked');
            }

            if ($certificate->status !== 'issued') {
                throw new ApiException('Hanya sertifikat berstatus issued yang dapat dicabut.', 409, 'not_issued');
            }

            $certificate->update([
                'status' => 'revoked',
                'revoked_at' => now(),
                'revoked_reason' => mb_substr($reason, 0, 500),
            ]);

            AuditLog::query()->create([
                'organization_id' => $organization->id,
                'actor_id' => $actor->id,
                'action' => 'certificate.revoked',
                'subject_type' => 'certificate',
                'subject_id' => $certificate->id,
                'properties' => [
                    'reason' => mb_substr($reason, 0, 500),
                ],
                'occurred_at' => now(),
            ]);
        });

        return $this->get($organization, $certificateId);
    }

    public function pdf(Organization $organization, int $certificateId): string
    {
        $certificate = $this->findCertificate($organization, $certificateId);

        if ($certificate->status === 'revoked') {
            throw new ApiException('Sertifikat telah dicabut; unduhan PDF diblokir.', 409, 'certificate_revoked');
        }

        if ($certificate->status !== 'issued') {
            throw new ApiException('Sertifikat belum diterbitkan.', 409, 'certificate_not_issued');
        }

        return $this->pdfGenerator->generate($certificate);
    }

    public function verify(string $code): ?array
    {
        if (! Str::isUuid($code)) {
            return null;
        }

        $certificate = Certificate::query()
            ->where('verification_code', $code)
            ->with($this->relations())
            ->first();

        if ($certificate === null || $certificate->status === 'pending') {
            return null;
        }

        return (new PublicCertificateResource($certificate))->resolve();
    }

    private function findCertificate(Organization $organization, int $certificateId): Certificate
    {
        $certificate = Certificate::query()
            ->where('organization_id', $organization->id)
            ->whereKey($certificateId)
            ->with($this->relations())
            ->first();

        if ($certificate === null) {
            throw new ApiException('Sertifikat tidak ditemukan.', 404, 'not_found');
        }

        return $certificate;
    }

    private function relations(): array
    {
        return [
            'organization',
            'event.creator',
            'registration.participant',
        ];
    }

    private function generateCertificateNumber(): string
    {
        do {
            $number = sprintf('EC-%s-%s', now()->format('Y'), strtoupper(Str::substr(Str::uuid()->toString(), 0, 10)));
        } while (Certificate::query()->where('certificate_number', $number)->exists());

        return $number;
    }
}

