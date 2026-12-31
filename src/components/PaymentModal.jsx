import { useEffect, useState } from 'react';
import { X, Banknote, QrCode, Loader2, CheckCircle2 } from 'lucide-react';
import { formatRp } from '../lib/format';

const QUICK_CASH = [20000, 50000, 100000];

export default function PaymentModal({ totalAmount, loading, onClose, onConfirmPayment }) {
  const [method, setMethod] = useState('Tunai');
  const [cashInput, setCashInput] = useState(String(totalAmount));

  useEffect(() => {
    function onKeyDown(e) {
      if (e.key === 'Escape' && !loading) onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, loading]);

  const cashReceived = Number(cashInput.replace(/\D/g, '')) || 0;
  const change = cashReceived - totalAmount;
  const canConfirmTunai = cashReceived >= totalAmount;

  function handleConfirm() {
    if (loading) return;
    if (method === 'Tunai') {
      if (!canConfirmTunai) return;
      onConfirmPayment({
        payment_method: 'Tunai',
        cash_received: cashReceived,
        cash_change: change,
      });
    } else {
      onConfirmPayment({
        payment_method: 'QRIS',
        cash_received: totalAmount,
        cash_change: 0,
      });
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/35 sm:items-center sm:p-4"
      onClick={() => {
        if (!loading) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="payment-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="ios-sheet max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-t-[20px] pb-[env(safe-area-inset-bottom)] sm:rounded-[16px] sm:pb-0"
      >
        <div className="flex justify-center pt-2.5 sm:hidden" aria-hidden="true">
          <div className="h-1 w-9 rounded-full bg-[#C6C6C8]" />
        </div>
        <div className="flex items-center justify-between border-b border-[#E5E5EA] px-5 py-3.5 sm:py-4">
          <div>
            <h2 id="payment-modal-title" className="text-[17px] font-bold text-[#1C1C1E]">
              Pembayaran
            </h2>
            <p className="text-xs text-[#5C5C62]">Pilih metode pembayaran pelanggan</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-[#F2F2F7] text-[#5C5C62] hover:bg-[#E5E5EA] hover:text-[#1C1C1E] disabled:opacity-45"
            aria-label="Tutup pembayaran"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-5 p-5">
          <div className="rounded-[12px] bg-[#F2F2F7] px-4 py-3 text-center">
            <div className="text-xs font-medium text-[#5C5C62]">Total Tagihan</div>
            <div className="font-mono-num mt-0.5 text-[28px] font-bold tracking-tight text-[#1C1C1E]">
              {formatRp(totalAmount)}
            </div>
          </div>

          <div
            role="group"
            aria-label="Metode pembayaran"
            className="ios-segmented grid grid-cols-2"
          >
            <button
              type="button"
              aria-pressed={method === 'Tunai'}
              onClick={() => setMethod('Tunai')}
              disabled={loading}
              className={`tactile-press flex min-h-[44px] items-center justify-center gap-2 text-[14px] font-semibold ${
                method === 'Tunai'
                  ? 'ios-segmented-active text-[#92400E]'
                  : 'rounded-[7px] text-[#5C5C62] hover:text-[#1C1C1E]'
              }`}
            >
              <Banknote className="h-4 w-4" aria-hidden="true" />
              <span>Tunai</span>
            </button>
            <button
              type="button"
              aria-pressed={method === 'QRIS'}
              onClick={() => setMethod('QRIS')}
              disabled={loading}
              className={`tactile-press flex min-h-[44px] items-center justify-center gap-2 text-[14px] font-semibold ${
                method === 'QRIS'
                  ? 'ios-segmented-active text-[#92400E]'
                  : 'rounded-[7px] text-[#5C5C62] hover:text-[#1C1C1E]'
              }`}
            >
              <QrCode className="h-4 w-4" aria-hidden="true" />
              <span>QRIS</span>
            </button>
          </div>

          {method === 'Tunai' ? (
            <div className="space-y-3.5">
              <fieldset>
                <legend className="mb-1.5 text-[13px] font-semibold text-[#1C1C1E]">
                  Pecahan Cepat
                </legend>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  <button
                    type="button"
                    aria-pressed={cashReceived === totalAmount}
                    onClick={() => setCashInput(String(totalAmount))}
                    className={`tactile-press min-h-[44px] rounded-[10px] border px-2 text-xs font-semibold ${
                      cashReceived === totalAmount
                        ? 'border-[#1C1C1E] bg-[#1C1C1E] text-white'
                        : 'border-[#E5E5EA] bg-[#F7F7FA] text-[#1C1C1E] hover:bg-[#F2F2F7]'
                    }`}
                  >
                    Uang Pas
                  </button>
                  {QUICK_CASH.map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      aria-pressed={cashReceived === amt}
                      onClick={() => setCashInput(String(amt))}
                      className={`tactile-press font-mono-num min-h-[44px] rounded-[10px] border px-2 text-xs font-semibold ${
                        cashReceived === amt
                          ? 'border-[#1C1C1E] bg-[#1C1C1E] text-white'
                          : 'border-[#E5E5EA] bg-[#F7F7FA] text-[#1C1C1E] hover:bg-[#F2F2F7]'
                      }`}
                    >
                      {formatRp(amt)}
                    </button>
                  ))}
                </div>
              </fieldset>

              <div>
                <label htmlFor="cash-received" className="mb-1.5 block text-[13px] font-semibold text-[#1C1C1E]">
                  Uang Diterima (Rp)
                </label>
                <input
                  id="cash-received"
                  type="text"
                  inputMode="numeric"
                  value={cashInput}
                  onChange={(e) => setCashInput(e.target.value.replace(/\D/g, ''))}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && canConfirmTunai && !loading) {
                      e.preventDefault();
                      handleConfirm();
                    }
                  }}
                  className="font-mono-num min-h-[48px] w-full rounded-[10px] border border-[#D1D1D6] bg-white px-3.5 py-2 text-[20px] font-bold text-[#1C1C1E] focus:border-[#92400E]"
                />
              </div>

              <div
                role="status"
                className={`flex items-center justify-between rounded-[12px] border px-4 py-3 ${
                  canConfirmTunai
                    ? 'border-[#BBF7D0] bg-[#E8F5EC] text-[#166534]'
                    : 'border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]'
                }`}
              >
                <span className="text-[13px] font-semibold">
                  {canConfirmTunai ? 'Kembalian' : 'Uang Kurang'}
                </span>
                <span className="font-mono-num text-[18px] font-bold">
                  {formatRp(Math.abs(change))}
                </span>
              </div>

              <button
                type="button"
                disabled={!canConfirmTunai || loading}
                onClick={handleConfirm}
                className="tactile-press flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[12px] bg-[#15803D] py-2.5 text-[15px] font-semibold text-white hover:bg-[#166534] disabled:opacity-45"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Menyimpan transaksi...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    <span>Selesaikan Pembayaran Tunai</span>
                  </>
                )}
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-col items-center rounded-[14px] bg-[#F7F7FA] p-5 text-center">
                <div className="mb-2.5 text-xs font-semibold text-[#1C1C1E]">
                  QRIS Statis: Kopi MbahKung
                </div>
                <div className="flex h-44 w-44 items-center justify-center rounded-[12px] border border-[#E5E5EA] bg-white p-3">
                  <svg
                    viewBox="0 0 100 100"
                    role="img"
                    aria-label="Placeholder tampilan QRIS statis"
                    className="h-full w-full text-[#1C1C1E]"
                  >
                    <rect x="6" y="6" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="5" />
                    <rect x="13" y="13" width="12" height="12" fill="currentColor" />
                    <rect x="68" y="6" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="5" />
                    <rect x="75" y="13" width="12" height="12" fill="currentColor" />
                    <rect x="6" y="68" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="5" />
                    <rect x="13" y="75" width="12" height="12" fill="currentColor" />
                    <rect x="40" y="8" width="6" height="6" fill="currentColor" />
                    <rect x="52" y="8" width="8" height="6" fill="currentColor" />
                    <rect x="40" y="20" width="12" height="6" fill="currentColor" />
                    <rect x="8" y="40" width="6" height="12" fill="currentColor" />
                    <rect x="20" y="40" width="14" height="6" fill="currentColor" />
                    <rect x="40" y="38" width="20" height="20" fill="none" stroke="#92400E" strokeWidth="4" />
                    <rect x="46" y="44" width="8" height="8" fill="#92400E" />
                    <rect x="68" y="40" width="8" height="14" fill="currentColor" />
                    <rect x="82" y="40" width="12" height="6" fill="currentColor" />
                    <rect x="82" y="52" width="12" height="10" fill="currentColor" />
                    <rect x="40" y="66" width="12" height="6" fill="currentColor" />
                    <rect x="58" y="66" width="8" height="12" fill="currentColor" />
                    <rect x="72" y="68" width="22" height="6" fill="currentColor" />
                    <rect x="40" y="82" width="14" height="12" fill="currentColor" />
                    <rect x="62" y="84" width="12" height="10" fill="currentColor" />
                    <rect x="82" y="80" width="12" height="14" fill="currentColor" />
                  </svg>
                </div>
                <p className="mt-2.5 text-xs font-medium text-[#92400E]">
                  Ilustrasi placeholder (bukan kode QRIS aktif)
                </p>
                <p className="mt-1 text-xs text-[#5C5C62]">
                  Minta pelanggan memindai QRIS fisik di meja kasir sebesar{' '}
                  <span className="font-mono-num font-semibold text-[#1C1C1E]">
                    {formatRp(totalAmount)}
                  </span>
                </p>
              </div>

              <button
                type="button"
                disabled={loading}
                onClick={handleConfirm}
                className="tactile-press flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[12px] bg-[#15803D] py-2.5 text-[15px] font-semibold text-white hover:bg-[#166534] disabled:opacity-45"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Menyimpan transaksi...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    <span>Konfirmasi Lunas QRIS</span>
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
