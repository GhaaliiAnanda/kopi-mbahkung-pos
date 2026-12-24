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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C1917]/60 p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="receipt-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="paper-overlay flex max-h-[90dvh] w-full max-w-sm flex-col rounded-[2px] bg-white"
      >
        <div className="flex items-center justify-between border-b-2 border-[#1C1917] px-4 py-3">
          <h2 id="receipt-modal-title" className="text-xs font-extrabold text-[#1C1917]">
            Struk Digital
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[2px] border border-transparent text-[#57534E] hover:border-[#1C1917] hover:bg-[#F5F2EB] hover:text-[#1C1917]"
            aria-label="Tutup struk"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="overflow-y-auto p-5">
          <div className="rounded-[2px] border border-dashed border-[#1C1917] bg-[#FAF8F4] p-4 text-xs text-[#1C1917]">
            <div className="flex flex-col items-center border-b border-dashed border-[#78716C] pb-3.5 text-center">
              <img
                src="/logo.png"
                alt="Logo Kopi MbahKung"
                width="56"
                height="56"
                className="mb-2 h-14 w-14 rounded-full border border-[#1C1917] object-cover"
              />
              <div className="text-sm font-extrabold tracking-wide">KOPI MBAHKUNG</div>
              <div className="text-[11px] text-[#57534E]">Kedai Kopi Tradisional</div>
            </div>

            <div className="space-y-1 border-b border-dashed border-[#78716C] py-3">
              <div className="flex justify-between gap-2">
                <span className="text-[#57534E]">No. Struk</span>
                <span className="font-mono-num font-bold">{transaction.receipt_no}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#57534E]">Waktu</span>
                <span className="font-mono-num">{formatDateTime(transaction.created_at)}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#57534E]">Pelanggan</span>
                <span className="text-right font-semibold">
                  {transaction.customer_name || 'Tamu'} ({transaction.order_type})
                </span>
              </div>
            </div>

            <div className="space-y-2.5 border-b border-dashed border-[#78716C] py-3">
              {(transaction.items || []).map((item, idx) => {
                const vars = [item.temp, item.sugar].filter(Boolean).join(', ');
                return (
                  <div key={idx}>
                    <div className="flex justify-between gap-2 font-semibold">
                      <span>
                        {item.qty}x {item.name}
                      </span>
                      <span className="font-mono-num shrink-0">
                        {formatRp(item.unit_price * item.qty)}
                      </span>
                    </div>
                    {(vars || item.note) && (
                      <div className="pl-4 text-[11px] text-[#57534E]">
                        {vars}
                        {vars && item.note ? ', ' : ''}
                        {item.note ? `"${item.note}"` : ''}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="space-y-1.5 pt-3">
              <div className="flex justify-between text-sm font-extrabold">
                <span>TOTAL</span>
                <span className="font-mono-num">{formatRp(transaction.total_amount)}</span>
              </div>
              <div className="flex justify-between text-[#57534E]">
                <span>Pembayaran</span>
                <span className="font-bold text-[#1C1917]">{transaction.payment_method}</span>
              </div>
              {transaction.payment_method === 'Tunai' && (
                <>
                  <div className="flex justify-between text-[#57534E]">
                    <span>Tunai Diterima</span>
                    <span className="font-mono-num text-[#1C1917]">
                      {formatRp(transaction.cash_received)}
                    </span>
                  </div>
                  <div className="flex justify-between font-bold text-[#166534]">
                    <span>Kembalian</span>
                    <span className="font-mono-num">{formatRp(transaction.cash_change)}</span>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex gap-2.5 border-t-2 border-[#1C1917] bg-[#F5F2EB] px-5 py-3.5">
          <button
            type="button"
            onClick={handleCopyWA}
            className="tactile-press flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-[2px] border border-[#92400E] bg-[#F8EEE6] text-xs font-bold text-[#92400E] hover:bg-[#F4E5DA]"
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
            className="tactile-press min-h-[44px] rounded-[2px] border border-[#1C1917] bg-[#1C1917] px-5 text-xs font-bold text-white hover:bg-[#44403C]"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}
