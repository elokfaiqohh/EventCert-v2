import { useEffect, type PropsWithChildren } from 'react';
import { X } from 'lucide-react';
import { Button } from './Button';

interface DialogProps extends PropsWithChildren { open: boolean; title: string; onClose: () => void; wide?: boolean }

export function Dialog({ open, title, onClose, wide = false, children }: DialogProps) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);
  if (!open) return null;
  return <div className="dialog-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <section className={`dialog ${wide ? 'dialog-wide' : ''}`} role="dialog" aria-modal="true" aria-label={title}>
      <header className="dialog-header"><h2>{title}</h2><button className="icon-button" aria-label="Tutup dialog" onClick={onClose}><X size={19} /></button></header>
      {children}
    </section>
  </div>;
}

export function ConfirmDialog({ open, title, description, confirmLabel = 'Hapus event', onClose, onConfirm }: {
  open: boolean; title: string; description: string; confirmLabel?: string; onClose: () => void; onConfirm: () => void;
}) {
  return <Dialog open={open} title={title} onClose={onClose}>
    <div className="dialog-body"><p className="confirm-copy">{description}</p><div className="dialog-actions"><Button variant="secondary" onClick={onClose}>Batal</Button><Button variant="danger" onClick={onConfirm}>{confirmLabel}</Button></div></div>
  </Dialog>;
}
