import { useEffect, useState } from 'react';
import { CheckCircle2, AlertCircle, Info } from 'lucide-react';

export type ToastType = 'success' | 'error' | 'info';

interface ToastProps {
  message: string;
  type?: ToastType;
  visible: boolean;
  onClose: () => void;
}

export default function Toast({ message, type = 'success', visible, onClose }: ToastProps) {
  const [fading, setFading] = useState(false);

  useEffect(() => {
    if (!visible) return;

    const timer = setTimeout(() => {
      setFading(true);
      const closeTimer = setTimeout(onClose, 200);
      return () => clearTimeout(closeTimer);
    }, 3000);

    return () => {
      clearTimeout(timer);
      setFading(false);
    };
  }, [visible, onClose]);

  if (!visible) return null;

  return (
    <div
      className={`fixed bottom-6 right-6 z-50 flex items-center gap-2.5 rounded-lg border px-4 py-3 text-sm shadow-lg transition-all duration-200 ${
        type === 'error'
          ? 'border-[var(--danger)]/40 bg-[var(--surface-raised)] text-[var(--text-primary)]'
          : type === 'info'
            ? 'border-[var(--accent)]/40 bg-[var(--surface-raised)] text-[var(--text-primary)]'
            : 'border-[var(--border)] bg-[var(--surface-raised)] text-[var(--text-primary)]'
      } ${!fading ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'}`}
    >
      {type === 'error' ? (
        <AlertCircle size={16} className="text-[var(--danger)] shrink-0" />
      ) : type === 'info' ? (
        <Info size={16} className="text-[var(--accent)] shrink-0" />
      ) : (
        <CheckCircle2 size={16} className="text-[var(--success)] shrink-0" />
      )}
      <span className="font-medium text-xs tracking-wide">{message}</span>
    </div>
  );
}
