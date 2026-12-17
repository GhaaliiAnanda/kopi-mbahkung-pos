import { useState } from 'react';
import { X, Banknote, QrCode, Loader2, CheckCircle2 } from 'lucide-react';
import { formatRp } from '../lib/format';

const QUICK_CASH = [20000, 50000, 100000];

export default function PaymentModal({ totalAmount, loading, onClose, onConfirmPayment }) {
  const [method, setMethod] = useState('Tunai');
  const [cashInput, setCashInput] = useState(String(totalAmount));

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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C1917]/50 p-4">
      <div className="w-full max-w-md rounded-xl border border-[#E4DFD5] bg-white shadow-lg">
        <div className="flex items-center justify-between border-b border-[#E4DFD5] px-5 py-4">
          <div>
            <h3 className="text-base font-bold text-[#1C1917]">Pembayaran</h3>
            <p className="text-xs text-[#1C1917]/60">Pilih metode pembayaran pelanggan</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="rounded-lg p-1.5 text-[#1C1917]/50 hover:bg-[#F5F2EB] hover:text-[#1C1917]"
            aria-label="Tutup pembayaran"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-5 p-5">
          {/* Total Tagihan */}
          <div className="rounded-lg border border-[#E4DFD5] bg-[#F5F2EB] px-4 py-3 text-center">
            <div className="text-xs font-semibold uppercase tracking-wider text-[#1C1917]/60">
              Total Tagihan
            </div>
            <div className="font-mono-num mt-0.5 text-2xl font-bold text-[#1C1917]">
              {formatRp(totalAmount)}
            </div>
          </div>

          {/* Toggle Metode */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setMethod('Tunai')}
              disabled={loading}
              className={`tactile-press flex items-center justify-center gap-2 rounded-lg border py-2.5 text-sm font-semibold ${
                method === 'Tunai'
                  ? 'border-[#B45309] bg-[#B45309]/10 text-[#B45309]'
                  : 'border-[#E4DFD5] bg-white text-[#1C1917] hover:bg-[#F5F2EB]/60'
              }`}
            >
              <Banknote className="h-4 w-4" />
              Tunai
            </button>
            <button
              type="button"
              onClick={() => setMethod('QRIS')}
              disabled={loading}
              className={`tactile-press flex items-center justify-center gap-2 rounded-lg border py-2.5 text-sm font-semibold ${
                method === 'QRIS'
                  ? 'border-[#B45309] bg-[#B45309]/10 text-[#B45309]'
                  : 'border-[#E4DFD5] bg-white text-[#1C1917] hover:bg-[#F5F2EB]/60'
              }`}
            >
              <QrCode className="h-4 w-4" />
              QRIS
            </button>
          </div>

          {method === 'Tunai' ? (
            <div className="space-y-3.5">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#1C1917]/75">
                  Pecahan Cepat
                </label>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  <button
                    type="button"
                    onClick={() => setCashInput(String(totalAmount))}
                    className={`tactile-press rounded-lg border px-2 py-2 text-xs font-semibold ${
                      cashReceived === totalAmount
                        ? 'border-[#1C1917] bg-[#1C1917] text-white'
                        : 'border-[#E4DFD5] bg-white text-[#1C1917] hover:bg-[#F5F2EB]'
                    }`}
                  >
                    Uang Pas
                  </button>
                  {QUICK_CASH.map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setCashInput(String(amt))}
                      className={`tactile-press font-mono-num rounded-lg border px-2 py-2 text-xs font-semibold ${
                        cashReceived === amt
                          ? 'border-[#1C1917] bg-[#1C1917] text-white'
                          : 'border-[#E4DFD5] bg-white text-[#1C1917] hover:bg-[#F5F2EB]'
                      }`}
                    >
                      {formatRp(amt)}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="cash-received" className="mb-1.5 block text-xs font-semibold text-[#1C1917]/75">
                  Uang Diterima (Rp)
                </label>
                <input
                  id="cash-received"
                  type="text"
                  inputMode="numeric"
                  value={cashInput}
                  onChange={(e) => setCashInput(e.target.value.replace(/\D/g, ''))}
                  className="font-mono-num w-full rounded-lg border border-[#E4DFD5] bg-white px-3.5 py-2.5 text-lg font-bold text-[#1C1917] focus:border-[#B45309] focus:outline-none"
                />
              </div>

              <div
                className={`flex items-center justify-between rounded-lg border px-4 py-3 ${
                  canConfirmTunai
                    ? 'border-[#15803D]/30 bg-[#15803D]/5 text-[#15803D]'
                    : 'border-red-200 bg-red-50 text-red-700'
                }`}
              >
                <span className="text-xs font-semibold uppercase tracking-wide">
                  {canConfirmTunai ? 'Kembalian' : 'Uang Kurang'}
                </span>
                <span className="font-mono-num text-lg font-bold">
                  {formatRp(Math.abs(change))}
                </span>
              </div>

              <button
                type="button"
                disabled={!canConfirmTunai || loading}
                onClick={handleConfirm}
                className="tactile-press flex w-full items-center justify-center gap-2 rounded-lg bg-[#15803D] py-3 text-sm font-semibold text-white hover:bg-[#166534] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Menyimpan Transaksi...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Selesaikan Pembayaran Tunai</span>
                  </>
                )}
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Placeholder QRIS Statis */}
              <div className="flex flex-col items-center rounded-xl border border-[#E4DFD5] bg-[#F5F2EB]/60 p-5 text-center">
                <div className="mb-2 text-xs font-bold tracking-wider text-[#1C1917]">
                  QRIS STATIS — KOPI MBAHKUNG
                </div>
                <div className="flex h-44 w-44 items-center justify-center rounded-lg border border-[#E4DFD5] bg-white p-3 shadow-xs">
                  <svg viewBox="0 0 100 100" className="h-full w-full text-[#1C1917]" aria-label="QRIS Placeholder">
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
                    <rect x="40" y="38" width="20" height="20" fill="none" stroke="#B45309" strokeWidth="4" />
                    <rect x="46" y="44" width="8" height="8" fill="#B45309" />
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
                <p className="mt-3 text-xs text-[#1C1917]/70">
                  Minta pelanggan memindai QRIS di meja kasir sebesar{' '}
                  <span className="font-mono-num font-bold text-[#1C1917]">
                    {formatRp(totalAmount)}
                  </span>
                </p>
              </div>

              <button
                type="button"
                disabled={loading}
                onClick={handleConfirm}
                className="tactile-press flex w-full items-center justify-center gap-2 rounded-lg bg-[#15803D] py-3 text-sm font-semibold text-white hover:bg-[#166534] disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Menyimpan Transaksi...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-4 w-4" />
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
