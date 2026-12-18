import { AlertCircle, Inbox, LoaderCircle } from 'lucide-react';
import { Button } from './Button';

export function LoadingState({ label = 'Memuat data…' }: { label?: string }) {
  return <div className="data-state" role="status"><LoaderCircle className="spin" size={20} /><span>{label}</span></div>;
}

export function EmptyState({ title, description, action }: { title: string; description: string; action?: React.ReactNode }) {
  return <div className="empty-state"><span className="empty-icon"><Inbox size={22} /></span><h3>{title}</h3><p>{description}</p>{action}</div>;
}

export function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return <div className="error-state" role="alert"><AlertCircle size={20} /><div><strong>Data belum dapat dimuat</strong><p>{message}</p><Button variant="secondary" size="sm" onClick={onRetry}>Coba lagi</Button></div></div>;
}
