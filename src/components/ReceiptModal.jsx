import { useState } from 'react';
import { X, Copy, Check } from 'lucide-react';
import { buildReceiptWA, formatDateTime, formatRp } from '../lib/format';

export default function ReceiptModal({ transaction, onClose }) {
  const [copied, setCopied] = useState(false);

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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C1917]/50 p-4">
      <div className="flex max-h-[90vh] w-full max-w-sm flex-col rounded-xl border border-[#E4DFD5] bg-white shadow-lg">
        <div className="flex items-center justify-between border-b border-[#E4DFD5] px-4 py-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#1C1917]/60">
            Struk Digital
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-[#1C1917]/50 hover:bg-[#F5F2EB] hover:text-[#1C1917]"
            aria-label="Tutup struk"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="overflow-y-auto p-5">
          {/* Paper receipt surface */}
          <div className="rounded-lg border border-dashed border-[#D6CFC2] bg-[#FAF8F4] p-4 text-xs text-[#1C1917]">
            <div className="flex flex-col items-center border-b border-dashed border-[#D6CFC2] pb-3.5 text-center">
              <img
                src="/logo.png"
                alt="Logo Kopi MbahKung"
                className="mb-2 h-14 w-14 rounded-full border border-[#E4DFD5] object-cover"
              />
              <div className="text-sm font-bold tracking-wide">KOPI MBAHKUNG</div>
              <div className="text-[11px] text-[#1C1917]/60">Kedai Kopi Tradisional</div>
            </div>

            <div className="space-y-1 border-b border-dashed border-[#D6CFC2] py-3">
              <div className="flex justify-between">
                <span className="text-[#1C1917]/60">No. Struk</span>
                <span className="font-mono-num font-semibold">{transaction.receipt_no}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#1C1917]/60">Waktu</span>
                <span className="font-mono-num">{formatDateTime(transaction.created_at)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#1C1917]/60">Pelanggan</span>
                <span className="font-medium">
                  {transaction.customer_name || 'Tamu'} ({transaction.order_type})
                </span>
              </div>
            </div>

            <div className="space-y-2.5 border-b border-dashed border-[#D6CFC2] py-3">
              {(transaction.items || []).map((item, idx) => {
                const vars = [item.temp, item.sugar].filter(Boolean).join(' • ');
                return (
                  <div key={idx}>
                    <div className="flex justify-between gap-2 font-medium">
                      <span>
                        {item.qty}x {item.name}
                      </span>
                      <span className="font-mono-num shrink-0">
                        {formatRp(item.unit_price * item.qty)}
                      </span>
                    </div>
                    {(vars || item.note) && (
                      <div className="pl-4 text-[11px] text-[#1C1917]/60">
                        {vars}
                        {vars && item.note ? ' — ' : ''}
                        {item.note ? `"${item.note}"` : ''}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="space-y-1.5 pt-3">
              <div className="flex justify-between text-sm font-bold">
                <span>TOTAL</span>
                <span className="font-mono-num">{formatRp(transaction.total_amount)}</span>
              </div>
              <div className="flex justify-between text-[#1C1917]/75">
                <span>Pembayaran</span>
                <span className="font-semibold">{transaction.payment_method}</span>
              </div>
              {transaction.payment_method === 'Tunai' && (
                <>
                  <div className="flex justify-between text-[#1C1917]/75">
                    <span>Tunai Diterima</span>
                    <span className="font-mono-num">{formatRp(transaction.cash_received)}</span>
                  </div>
                  <div className="flex justify-between font-semibold text-[#15803D]">
                    <span>Kembalian</span>
                    <span className="font-mono-num">{formatRp(transaction.cash_change)}</span>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex gap-2.5 border-t border-[#E4DFD5] px-5 py-3.5">
          <button
            type="button"
            onClick={handleCopyWA}
            className="tactile-press flex flex-1 items-center justify-center gap-2 rounded-lg border border-[#B45309] bg-[#B45309]/10 py-2.5 text-xs font-semibold text-[#B45309] hover:bg-[#B45309]/15"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 text-[#15803D]" />
                <span className="text-[#15803D]">Tersalin!</span>
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                <span>Salin Rincian WA</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="tactile-press rounded-lg bg-[#1C1917] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#1C1917]/90"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}
