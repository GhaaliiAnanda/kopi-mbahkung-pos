import { CheckCircle2, AlertCircle, X } from 'lucide-react';

export default function Toast({ toast, onDismiss }) {
  if (!toast) return null;

  const isError = toast.type === 'error';

  return (
    <div className="fixed bottom-4 right-4 z-50 max-w-sm animate-in fade-in slide-in-from-bottom-2">
      <div
        className={`flex items-start gap-3 rounded-lg border px-4 py-3 shadow-md ${
          isError
            ? 'border-red-300 bg-red-50 text-red-900'
            : 'border-[#15803D]/30 bg-white text-[#1C1917]'
        }`}
      >
        {isError ? (
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
        ) : (
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#15803D]" />
        )}
        <div className="flex-1 text-sm font-medium leading-snug">{toast.message}</div>
        <button
          type="button"
          onClick={onDismiss}
          className="rounded p-0.5 text-[#1C1917]/50 hover:bg-black/5 hover:text-[#1C1917]"
          aria-label="Tutup notifikasi"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
