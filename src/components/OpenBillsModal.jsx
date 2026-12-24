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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C1917]/60 p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="open-bills-title"
        onClick={(e) => e.stopPropagation()}
        className="paper-overlay flex max-h-[85dvh] w-full max-w-lg flex-col rounded-[2px] bg-white"
      >
        <div className="flex items-center justify-between border-b-2 border-[#1C1917] px-5 py-4">
          <div>
            <h2 id="open-bills-title" className="text-base font-extrabold text-[#1C1917]">
              Open Bill (Ditahan)
            </h2>
            <p className="text-xs text-[#57534E]">
              Tersimpan lokal di perangkat kasir ini ({bills.length} pesanan)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[2px] border border-transparent text-[#57534E] hover:border-[#1C1917] hover:bg-[#F5F2EB] hover:text-[#1C1917]"
            aria-label="Tutup daftar open bill"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-3">
          {bills.length === 0 ? (
            <div className="my-4 rounded-[2px] border border-dashed border-[#78716C] bg-[#FAF8F4] px-4 py-10 text-center text-sm text-[#57534E]">
              Belum ada pesanan yang ditahan. Gunakan tombol Tahan pada keranjang kasir untuk menyimpan pesanan sementara.
            </div>
          ) : (
            <div className="divide-y divide-[#CFC7B8]">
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
                        <span className="truncate font-bold text-[#1C1917]">
                          {bill.customerName || 'Tamu'}
                        </span>
                        <span className="rounded-[2px] border border-[#78716C] bg-[#F5F2EB] px-1.5 py-0.5 text-[10px] font-bold uppercase text-[#1C1917]">
                          {bill.orderType}
                        </span>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-[#57534E]">
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3" aria-hidden="true" />
                          {formatTime(bill.heldAt)}
                        </span>
                        <span>{totalQty} item</span>
                        <span className="font-mono-num font-bold text-[#1C1917]">
                          {formatRp(total)}
                        </span>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onDeleteBill(bill.id)}
                        aria-label={`Hapus open bill ${bill.customerName || 'Tamu'}`}
                        className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[2px] border border-[#78716C] bg-white text-[#57534E] hover:border-[#991B1B] hover:bg-[#FEF2F2] hover:text-[#991B1B]"
                        title="Hapus open bill"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onLoadBill(bill)}
                        className="tactile-press min-h-[44px] rounded-[2px] border border-[#1C1917] bg-[#B45309] px-4 text-xs font-bold text-white hover:bg-[#92400E]"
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
