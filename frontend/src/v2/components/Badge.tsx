import type { EventStatus, RegistrationStatus, CertificateStatus } from '../types';

type Status = EventStatus | RegistrationStatus | CertificateStatus | 'checked_in' | 'not_checked_in';
const labels: Record<Status, string> = {
  draft: 'Draft', published: 'Published', ongoing: 'Ongoing', completed: 'Completed', cancelled: 'Cancelled',
  registered: 'Registered', waitlisted: 'Waitlisted', issued: 'Issued', pending: 'Pending', revoked: 'Revoked',
  checked_in: 'Checked in', not_checked_in: 'Not checked in',
};

export function Badge({ status }: { status: Status }) {
  return <span className={`badge badge-${status.replaceAll('_', '-')}`}>{labels[status]}</span>;
}
