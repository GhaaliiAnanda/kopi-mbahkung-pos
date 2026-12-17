import { X, Trash2, ArrowUpRight, Clock } from 'lucide-react';
import { formatRp, formatTime } from '../lib/format';

export default function OpenBillsModal({ bills, onClose, onLoadBill, onDeleteBill }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C1917]/50 p-4">
      <div className="flex max-h-[85vh] w-full max-w-lg flex-col rounded-xl border border-[#E4DFD5] bg-white shadow-lg">
        <div className="flex items-center justify-between border-b border-[#E4DFD5] px-5 py-4">
          <div>
            <h3 className="text-base font-bold text-[#1C1917]">Open Bill (Ditahan)</h3>
            <p className="text-xs text-[#1C1917]/60">
              Tersimpan lokal di perangkat kasir ini ({bills.length} pesanan)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#1C1917]/50 hover:bg-[#F5F2EB] hover:text-[#1C1917]"
            aria-label="Tutup daftar open bill"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-2.5 overflow-y-auto p-5">
          {bills.length === 0 ? (
            <div className="rounded-lg border border-dashed border-[#E4DFD5] py-10 text-center text-sm text-[#1C1917]/50">
              Belum ada pesanan yang ditahan.
            </div>
          ) : (
            bills.map((bill) => {
              const total = (bill.items || []).reduce(
                (sum, it) => sum + it.unit_price * it.qty,
                0
              );
              const totalQty = (bill.items || []).reduce((sum, it) => sum + it.qty, 0);
              return (
                <div
                  key={bill.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-[#E4DFD5] bg-[#FAF8F4] p-3.5"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate font-semibold text-[#1C1917]">
                        {bill.customerName || 'Tamu'}
                      </span>
                      <span className="rounded bg-[#E4DFD5]/70 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-[#1C1917]/75">
                        {bill.orderType}
                      </span>
                    </div>
                    <div className="mt-1 flex items-center gap-3 text-xs text-[#1C1917]/60">
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {formatTime(bill.heldAt)}
                      </span>
                      <span>{totalQty} item</span>
                      <span className="font-mono-num font-semibold text-[#1C1917]">
                        {formatRp(total)}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onDeleteBill(bill.id)}
                      className="rounded-lg border border-[#E4DFD5] bg-white p-2 text-[#1C1917]/50 hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                      title="Hapus open bill"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onLoadBill(bill)}
                      className="tactile-press flex items-center gap-1 rounded-lg bg-[#B45309] px-3 py-2 text-xs font-semibold text-white hover:bg-[#92400E]"
                    >
                      <span>Muat</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
