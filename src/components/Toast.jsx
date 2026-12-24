import { CheckCircle2, AlertCircle, X } from 'lucide-react';

export default function Toast({ toast, onDismiss }) {
  if (!toast) return null;

  const isError = toast.type === 'error';

  return (
    <div
      role={isError ? 'alert' : 'status'}
      aria-live={isError ? 'assertive' : 'polite'}
      className="fixed bottom-4 left-4 right-4 z-50 sm:left-auto sm:w-full sm:max-w-sm"
    >
      <div
        className={`paper-overlay flex items-center gap-3 rounded-[2px] px-4 py-2.5 ${
          isError ? 'bg-[#FEF2F2] text-[#991B1B]' : 'bg-white text-[#1C1917]'
        }`}
      >
        {isError ? (
          <AlertCircle className="h-5 w-5 shrink-0 text-[#991B1B]" aria-hidden="true" />
        ) : (
          <CheckCircle2 className="h-5 w-5 shrink-0 text-[#166534]" aria-hidden="true" />
        )}
        <div className="flex-1 text-sm font-semibold leading-snug">{toast.message}</div>
        <button
          type="button"
          onClick={onDismiss}
          className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-[2px] text-[#57534E] hover:bg-[#F5F2EB] hover:text-[#1C1917]"
          aria-label="Tutup notifikasi"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
