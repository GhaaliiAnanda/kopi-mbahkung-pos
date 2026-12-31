import { useEffect } from 'react';
import { X, Trash2, Clock } from 'lucide-react';
import { formatRp, formatTime } from '../lib/format';

export default function OpenBillsModal({ bills, onClose, onLoadBill, onDeleteBill }) {
  useEffect(() => {
    function onKeyDown(e) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/35 sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="open-bills-title"
        onClick={(e) => e.stopPropagation()}
        className="ios-sheet flex max-h-[85dvh] w-full max-w-lg flex-col rounded-t-[20px] pb-[env(safe-area-inset-bottom)] sm:rounded-[16px] sm:pb-0"
      >
        <div className="flex justify-center pt-2.5 sm:hidden" aria-hidden="true">
          <div className="h-1 w-9 rounded-full bg-[#C6C6C8]" />
        </div>
        <div className="flex items-center justify-between border-b border-[#E5E5EA] px-5 py-3.5 sm:py-4">
          <div>
            <h2 id="open-bills-title" className="text-[17px] font-bold text-[#1C1C1E]">
              Open Bill (Ditahan)
            </h2>
            <p className="text-xs text-[#5C5C62]">
              Tersimpan lokal di perangkat kasir ini ({bills.length} pesanan)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-[#F2F2F7] text-[#5C5C62] hover:bg-[#E5E5EA] hover:text-[#1C1C1E]"
            aria-label="Tutup daftar open bill"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-3">
          {bills.length === 0 ? (
            <div className="my-4 rounded-[12px] bg-[#F7F7FA] px-4 py-10 text-center text-[13px] text-[#5C5C62]">
              Belum ada pesanan yang ditahan. Gunakan tombol Tahan pada keranjang kasir untuk menyimpan pesanan sementara.
            </div>
          ) : (
            <div className="divide-y divide-[#E5E5EA]">
              {bills.map((bill) => {
                const total = (bill.items || []).reduce(
                  (sum, it) => sum + it.unit_price * it.qty,
                  0
                );
                const totalQty = (bill.items || []).reduce((sum, it) => sum + it.qty, 0);
                return (
                  <div key={bill.id} className="flex items-center justify-between gap-3 py-3.5">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="truncate text-[15px] font-semibold text-[#1C1C1E]">
                          {bill.customerName || 'Tamu'}
                        </span>
                        <span className="rounded-[6px] bg-[#F2F2F7] px-2 py-0.5 text-[11px] font-medium text-[#1C1C1E]">
                          {bill.orderType}
                        </span>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-[#5C5C62]">
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3" aria-hidden="true" />
                          {formatTime(bill.heldAt)}
                        </span>
                        <span>{totalQty} item</span>
                        <span className="font-mono-num font-semibold text-[#1C1C1E]">
                          {formatRp(total)}
                        </span>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onDeleteBill(bill.id)}
                        aria-label={`Hapus open bill ${bill.customerName || 'Tamu'}`}
                        className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[10px] border border-[#E5E5EA] bg-white text-[#5C5C62] hover:border-[#FECACA] hover:bg-[#FEF2F2] hover:text-[#991B1B]"
                        title="Hapus open bill"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onLoadBill(bill)}
                        className="tactile-press min-h-[44px] rounded-[10px] bg-[#B45309] px-4 text-[13px] font-semibold text-white hover:bg-[#92400E]"
                      >
                        Muat
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
