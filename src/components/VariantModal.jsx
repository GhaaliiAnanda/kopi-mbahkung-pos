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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C1917]/60 p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="variant-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="paper-overlay max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-[2px] bg-white"
      >
        <div className="flex items-start justify-between gap-3 border-b-2 border-[#1C1917] px-5 py-4">
          <div className="min-w-0">
            <span className="text-[11px] font-bold text-[#92400E]">{menu.category}</span>
            <h2 id="variant-modal-title" className="text-lg font-extrabold text-[#1C1917]">
              {menu.name}
            </h2>
            {menu.description && (
              <p className="mt-0.5 text-xs text-[#57534E]">{menu.description}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-[2px] border border-transparent text-[#57534E] hover:border-[#1C1917] hover:bg-[#F5F2EB] hover:text-[#1C1917]"
            aria-label="Tutup modal varian"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-5">
          <fieldset>
            <legend className="mb-2 text-xs font-bold text-[#1C1917]">Pilihan Suhu</legend>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                aria-pressed={temp === 'Hot'}
                onClick={() => setTemp('Hot')}
                className={`tactile-press flex min-h-[48px] items-center justify-between rounded-[2px] border px-3.5 text-left text-sm font-bold ${
                  temp === 'Hot'
                    ? 'border-[#92400E] bg-[#F8EEE6] text-[#92400E]'
                    : 'border-[#78716C] bg-white text-[#1C1917] hover:border-[#1C1917] hover:bg-[#FAF8F4]'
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
                className={`tactile-press flex min-h-[48px] items-center justify-between rounded-[2px] border px-3.5 text-left text-sm font-bold ${
                  temp === 'Iced'
                    ? 'border-[#92400E] bg-[#F8EEE6] text-[#92400E]'
                    : 'border-[#78716C] bg-white text-[#1C1917] hover:border-[#1C1917] hover:bg-[#FAF8F4]'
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
            <legend className="mb-2 text-xs font-bold text-[#1C1917]">Sugar Level</legend>
            <div className="grid grid-cols-3 gap-2">
              {SUGAR_OPTIONS.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  aria-pressed={sugar === opt}
                  onClick={() => setSugar(opt)}
                  className={`tactile-press min-h-[44px] rounded-[2px] border px-2 text-xs font-bold ${
                    sugar === opt
                      ? 'border-[#1C1917] bg-[#1C1917] text-white'
                      : 'border-[#78716C] bg-white text-[#1C1917] hover:border-[#1C1917] hover:bg-[#FAF8F4]'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </fieldset>

          <div>
            <label htmlFor="variant-note" className="mb-1.5 block text-xs font-bold text-[#1C1917]">
              Catatan Barista (Opsional)
            </label>
            <input
              id="variant-note"
              type="text"
              maxLength={80}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Contoh: es sedikit, extra shot, pisah gula"
              className="min-h-[44px] w-full rounded-[2px] border border-[#78716C] bg-[#FAF8F4] px-3 py-2 text-sm text-[#1C1917] placeholder:text-[#57534E] focus:border-[#92400E] focus:bg-white"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t-2 border-[#1C1917] pt-4">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="tactile-press flex h-11 w-11 items-center justify-center rounded-[2px] border border-[#78716C] bg-[#FAF8F4] text-[#1C1917] hover:border-[#1C1917] hover:bg-[#F5F2EB]"
                aria-label="Kurangi jumlah"
              >
                <Minus className="h-4 w-4" aria-hidden="true" />
              </button>
              <span className="font-mono-num w-8 text-center text-base font-extrabold text-[#1C1917]">
                {qty}
              </span>
              <button
                type="button"
                onClick={() => setQty((q) => q + 1)}
                className="tactile-press flex h-11 w-11 items-center justify-center rounded-[2px] border border-[#78716C] bg-[#FAF8F4] text-[#1C1917] hover:border-[#1C1917] hover:bg-[#F5F2EB]"
                aria-label="Tambah jumlah"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <button
              type="submit"
              className="tactile-press flex min-h-[48px] flex-1 items-center justify-center gap-1.5 rounded-[2px] border border-[#1C1917] bg-[#B45309] px-5 text-sm font-bold text-white hover:bg-[#92400E]"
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
