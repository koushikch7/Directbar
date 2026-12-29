import { Check, Info } from 'lucide-react';

export interface ToastMessage {
  id: number;
  text: string;
  tone?: 'success' | 'info';
}

interface ToastProps {
  toast: ToastMessage | null;
}

export function Toast({ toast }: ToastProps) {
  if (!toast) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 right-5 z-50 animate-toast-enter pointer-events-none"
    >
      <div className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-[#0F172A] text-white text-sm font-medium shadow-lg shadow-slate-900/20">
        {toast.tone === 'info' ? (
          <Info size={16} className="text-teal-300 shrink-0" aria-hidden="true" />
        ) : (
          <Check size={16} className="text-emerald-400 shrink-0" aria-hidden="true" />
        )}
        <span>{toast.text}</span>
      </div>
    </div>
  );
}
