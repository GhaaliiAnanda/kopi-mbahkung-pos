import { useState } from 'react';
import { X, Minus, Plus, Flame, Snowflake } from 'lucide-react';
import { formatRp } from '../lib/format';

const ICED_SURCHARGE = 2000;
const SUGAR_OPTIONS = ['Normal', 'Less Sugar', 'No Sugar'];

export default function VariantModal({ menu, onClose, onConfirm }) {
  const [temp, setTemp] = useState('Hot');
  const [sugar, setSugar] = useState('Normal');
  const [note, setNote] = useState('');
  const [qty, setQty] = useState(1);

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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C1917]/50 p-4">
      <div className="w-full max-w-md rounded-xl border border-[#E4DFD5] bg-white shadow-lg">
        <div className="flex items-start justify-between border-b border-[#E4DFD5] px-5 py-4">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#B45309]">
              {menu.category}
            </span>
            <h3 className="text-lg font-bold text-[#1C1917]">{menu.name}</h3>
            {menu.description && (
              <p className="mt-0.5 text-xs text-[#1C1917]/60">{menu.description}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#1C1917]/50 hover:bg-[#F5F2EB] hover:text-[#1C1917]"
            aria-label="Tutup modal varian"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-5">
          {/* Pilihan Suhu */}
          <div>
            <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-[#1C1917]/70">
              Pilihan Suhu
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setTemp('Hot')}
                className={`tactile-press flex items-center justify-between rounded-lg border px-3.5 py-2.5 text-left text-sm font-semibold ${
                  temp === 'Hot'
                    ? 'border-[#B45309] bg-[#B45309]/10 text-[#B45309]'
                    : 'border-[#E4DFD5] bg-white text-[#1C1917] hover:bg-[#F5F2EB]/60'
                }`}
              >
                <span className="flex items-center gap-2">
                  <Flame className="h-4 w-4" />
                  Hot
                </span>
                <span className="font-mono-num text-xs">Standar</span>
              </button>

              <button
                type="button"
                onClick={() => setTemp('Iced')}
                className={`tactile-press flex items-center justify-between rounded-lg border px-3.5 py-2.5 text-left text-sm font-semibold ${
                  temp === 'Iced'
                    ? 'border-[#B45309] bg-[#B45309]/10 text-[#B45309]'
                    : 'border-[#E4DFD5] bg-white text-[#1C1917] hover:bg-[#F5F2EB]/60'
                }`}
              >
                <span className="flex items-center gap-2">
                  <Snowflake className="h-4 w-4" />
                  Iced
                </span>
                <span className="font-mono-num text-xs">+Rp 2.000</span>
              </button>
            </div>
          </div>

          {/* Sugar Level */}
          <div>
            <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-[#1C1917]/70">
              Sugar Level
            </label>
            <div className="grid grid-cols-3 gap-2">
              {SUGAR_OPTIONS.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setSugar(opt)}
                  className={`tactile-press rounded-lg border px-2.5 py-2 text-xs font-semibold ${
                    sugar === opt
                      ? 'border-[#1C1917] bg-[#1C1917] text-white'
                      : 'border-[#E4DFD5] bg-white text-[#1C1917] hover:bg-[#F5F2EB]/60'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>

          {/* Catatan Barista */}
          <div>
            <label htmlFor="variant-note" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#1C1917]/70">
              Catatan Barista (Opsional)
            </label>
            <input
              id="variant-note"
              type="text"
              maxLength={80}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Contoh: es sedikit, extra shot, pisah gula"
              className="w-full rounded-lg border border-[#E4DFD5] bg-[#F5F2EB]/40 px-3 py-2 text-sm text-[#1C1917] placeholder:text-[#1C1917]/35 focus:border-[#B45309] focus:bg-white focus:outline-none"
            />
          </div>

          {/* Kuantitas & Tambah */}
          <div className="flex items-center justify-between border-t border-[#E4DFD5] pt-4">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="tactile-press flex h-9 w-9 items-center justify-center rounded-lg border border-[#E4DFD5] bg-[#F5F2EB] text-[#1C1917] hover:bg-[#E4DFD5]/60"
                aria-label="Kurangi jumlah"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="font-mono-num w-8 text-center text-base font-bold text-[#1C1917]">
                {qty}
              </span>
              <button
                type="button"
                onClick={() => setQty((q) => q + 1)}
                className="tactile-press flex h-9 w-9 items-center justify-center rounded-lg border border-[#E4DFD5] bg-[#F5F2EB] text-[#1C1917] hover:bg-[#E4DFD5]/60"
                aria-label="Tambah jumlah"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <button
              type="submit"
              className="tactile-press rounded-lg bg-[#B45309] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#92400E]"
            >
              Tambah • <span className="font-mono-num">{formatRp(subtotal)}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
