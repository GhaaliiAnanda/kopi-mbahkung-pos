import { useEffect, useState } from 'react';
import { X, Copy, Check } from 'lucide-react';
import { buildReceiptWA, formatDateTime, formatRp } from '../lib/format';

export default function ReceiptModal({ transaction, onClose }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    function onKeyDown(e) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  if (!transaction) return null;

  async function handleCopyWA() {
    const text = buildReceiptWA(transaction);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback for non-HTTPS local IP
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/35 sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="receipt-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="ios-sheet flex max-h-[90dvh] w-full max-w-sm flex-col rounded-t-[20px] pb-[env(safe-area-inset-bottom)] sm:rounded-[16px] sm:pb-0"
      >
        <div className="flex justify-center pt-2.5 sm:hidden" aria-hidden="true">
          <div className="h-1 w-9 rounded-full bg-[#C6C6C8]" />
        </div>
        <div className="flex items-center justify-between border-b border-[#E5E5EA] px-5 py-3">
          <h2 id="receipt-modal-title" className="text-[15px] font-semibold text-[#1C1C1E]">
            Struk Digital
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-[#F2F2F7] text-[#5C5C62] hover:bg-[#E5E5EA] hover:text-[#1C1C1E]"
            aria-label="Tutup struk"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="overflow-y-auto p-5">
          <div className="rounded-[12px] border border-[#E5E5EA] bg-[#F7F7FA] p-4 text-[13px] text-[#1C1C1E]">
            <div className="flex flex-col items-center border-b border-dashed border-[#C6C6C8] pb-3.5 text-center">
              <img
                src="/logo.png"
                alt="Logo Kopi MbahKung"
                width="56"
                height="56"
                className="mb-2 h-14 w-14 rounded-full border border-[#D1D1D6] object-cover"
              />
              <div className="text-[15px] font-bold tracking-tight">Kopi MbahKung</div>
              <div className="text-xs text-[#5C5C62]">Kedai Kopi Tradisional</div>
            </div>

            <div className="space-y-1.5 border-b border-dashed border-[#C6C6C8] py-3 text-xs">
              <div className="flex justify-between gap-2">
                <span className="text-[#5C5C62]">No. Struk</span>
                <span className="font-mono-num font-semibold">{transaction.receipt_no}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#5C5C62]">Waktu</span>
                <span className="font-mono-num">{formatDateTime(transaction.created_at)}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#5C5C62]">Pelanggan</span>
                <span className="text-right font-semibold">
                  {transaction.customer_name || 'Tamu'} ({transaction.order_type})
                </span>
              </div>
            </div>

            <div className="space-y-2.5 border-b border-dashed border-[#C6C6C8] py-3">
              {(transaction.items || []).map((item, idx) => {
                const vars = [item.temp, item.sugar].filter(Boolean).join(', ');
                return (
                  <div key={idx}>
                    <div className="flex justify-between gap-2 font-medium">
                      <span>
                        {item.qty}x {item.name}
                      </span>
                      <span className="font-mono-num shrink-0 font-semibold">
                        {formatRp(item.unit_price * item.qty)}
                      </span>
                    </div>
                    {(vars || item.note) && (
                      <div className="pl-4 text-xs text-[#5C5C62]">
                        {vars}
                        {vars && item.note ? ', ' : ''}
                        {item.note ? `"${item.note}"` : ''}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="space-y-1.5 pt-3 text-xs">
              <div className="flex justify-between text-[15px] font-bold">
                <span>Total</span>
                <span className="font-mono-num">{formatRp(transaction.total_amount)}</span>
              </div>
              <div className="flex justify-between text-[#5C5C62]">
                <span>Pembayaran</span>
                <span className="font-semibold text-[#1C1C1E]">{transaction.payment_method}</span>
              </div>
              {transaction.payment_method === 'Tunai' && (
                <>
                  <div className="flex justify-between text-[#5C5C62]">
                    <span>Tunai Diterima</span>
                    <span className="font-mono-num text-[#1C1C1E]">
                      {formatRp(transaction.cash_received)}
                    </span>
                  </div>
                  <div className="flex justify-between font-semibold text-[#166534]">
                    <span>Kembalian</span>
                    <span className="font-mono-num">{formatRp(transaction.cash_change)}</span>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex gap-2.5 border-t border-[#E5E5EA] bg-[#F9F9FB] px-5 py-3.5 sm:rounded-b-[16px]">
          <button
            type="button"
            onClick={handleCopyWA}
            className="tactile-press flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-[12px] border border-[#D9A782] bg-[#F8EEE6] text-[13px] font-semibold text-[#92400E] hover:bg-[#F4E5DA]"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 text-[#166534]" aria-hidden="true" />
                <span className="text-[#166534]">Tersalin</span>
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" aria-hidden="true" />
                <span>Salin Rincian WA</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="tactile-press min-h-[46px] rounded-[12px] bg-[#1C1C1E] px-5 text-[13px] font-semibold text-white hover:bg-[#3A3A3C]"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}
