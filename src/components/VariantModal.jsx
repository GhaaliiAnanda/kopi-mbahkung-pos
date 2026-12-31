import { useEffect, useState } from 'react';
import { X, Minus, Plus, Flame, Snowflake } from 'lucide-react';
import { formatRp } from '../lib/format';

const ICED_SURCHARGE = 2000;
const SUGAR_OPTIONS = ['Normal', 'Less Sugar', 'No Sugar'];

export default function VariantModal({ menu, onClose, onConfirm }) {
  const [temp, setTemp] = useState('Hot');
  const [sugar, setSugar] = useState('Normal');
  const [note, setNote] = useState('');
  const [qty, setQty] = useState(1);

  useEffect(() => {
    function onKeyDown(e) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  if (!menu) return null;

  const unitPrice = menu.base_price + (temp === 'Iced' ? ICED_SURCHARGE : 0);
  const subtotal = unitPrice * qty;

  function handleSubmit(e) {
    e.preventDefault();
    onConfirm({
      menu_id: menu.id,
      name: menu.name,
      category: menu.category,
      temp,
      sugar,
      note: note.trim(),
      unit_price: unitPrice,
      qty,
    });
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/35 sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="variant-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="ios-sheet max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-t-[20px] pb-[env(safe-area-inset-bottom)] sm:rounded-[16px] sm:pb-0"
      >
        <div className="flex justify-center pt-2.5 sm:hidden" aria-hidden="true">
          <div className="h-1 w-9 rounded-full bg-[#C6C6C8]" />
        </div>
        <div className="flex items-start justify-between gap-3 border-b border-[#E5E5EA] px-5 py-3.5 sm:py-4">
          <div className="min-w-0">
            <span className="text-xs font-medium text-[#92400E]">{menu.category}</span>
            <h2 id="variant-modal-title" className="text-[18px] font-bold tracking-tight text-[#1C1C1E]">
              {menu.name}
            </h2>
            {menu.description && (
              <p className="mt-0.5 text-xs text-[#5C5C62]">{menu.description}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full bg-[#F2F2F7] text-[#5C5C62] hover:bg-[#E5E5EA] hover:text-[#1C1C1E]"
            aria-label="Tutup modal varian"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-5">
          <fieldset>
            <legend className="mb-2 text-[13px] font-semibold text-[#1C1C1E]">Pilihan Suhu</legend>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                aria-pressed={temp === 'Hot'}
                onClick={() => setTemp('Hot')}
                className={`tactile-press flex min-h-[48px] items-center justify-between rounded-[12px] border px-3.5 text-left text-[14px] font-semibold ${
                  temp === 'Hot'
                    ? 'border-[#D9A782] bg-[#F8EEE6] text-[#92400E]'
                    : 'border-[#E5E5EA] bg-[#F7F7FA] text-[#1C1C1E] hover:bg-[#F2F2F7]'
                }`}
              >
                <span className="flex items-center gap-2">
                  <Flame className="h-4 w-4" aria-hidden="true" />
                  Hot
                </span>
                <span className="font-mono-num text-xs">Standar</span>
              </button>

              <button
                type="button"
                aria-pressed={temp === 'Iced'}
                onClick={() => setTemp('Iced')}
                className={`tactile-press flex min-h-[48px] items-center justify-between rounded-[12px] border px-3.5 text-left text-[14px] font-semibold ${
                  temp === 'Iced'
                    ? 'border-[#D9A782] bg-[#F8EEE6] text-[#92400E]'
                    : 'border-[#E5E5EA] bg-[#F7F7FA] text-[#1C1C1E] hover:bg-[#F2F2F7]'
                }`}
              >
                <span className="flex items-center gap-2">
                  <Snowflake className="h-4 w-4" aria-hidden="true" />
                  Iced
                </span>
                <span className="font-mono-num text-xs">+Rp 2.000</span>
              </button>
            </div>
          </fieldset>

          <fieldset>
            <legend className="mb-2 text-[13px] font-semibold text-[#1C1C1E]">Sugar Level</legend>
            <div className="ios-segmented grid grid-cols-3">
              {SUGAR_OPTIONS.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  aria-pressed={sugar === opt}
                  onClick={() => setSugar(opt)}
                  className={`tactile-press min-h-[42px] px-2 text-[13px] font-semibold ${
                    sugar === opt
                      ? 'ios-segmented-active'
                      : 'rounded-[7px] text-[#5C5C62] hover:text-[#1C1C1E]'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </fieldset>

          <div>
            <label htmlFor="variant-note" className="mb-1.5 block text-[13px] font-semibold text-[#1C1C1E]">
              Catatan Barista (Opsional)
            </label>
            <input
              id="variant-note"
              type="text"
              maxLength={80}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Contoh: es sedikit, extra shot, pisah gula"
              className="min-h-[46px] w-full rounded-[10px] border border-[#D1D1D6] bg-[#F7F7FA] px-3.5 py-2 text-[15px] text-[#1C1C1E] placeholder:text-[#5C5C62] focus:border-[#92400E] focus:bg-white"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E5E5EA] pt-4">
            <div className="inline-flex items-center rounded-[12px] bg-[#F2F2F7] p-0.5">
              <button
                type="button"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="tactile-press flex h-11 w-11 items-center justify-center rounded-[10px] text-[#1C1C1E] hover:bg-white"
                aria-label="Kurangi jumlah"
              >
                <Minus className="h-4 w-4" aria-hidden="true" />
              </button>
              <span className="font-mono-num w-9 text-center text-[17px] font-semibold text-[#1C1C1E]">
                {qty}
              </span>
              <button
                type="button"
                onClick={() => setQty((q) => q + 1)}
                className="tactile-press flex h-11 w-11 items-center justify-center rounded-[10px] text-[#1C1C1E] hover:bg-white"
                aria-label="Tambah jumlah"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <button
              type="submit"
              className="tactile-press flex min-h-[48px] flex-1 items-center justify-center gap-1.5 rounded-[12px] bg-[#B45309] px-5 text-[15px] font-semibold text-white hover:bg-[#92400E]"
            >
              <span>Tambah</span>
              <span className="font-mono-num">{formatRp(subtotal)}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
