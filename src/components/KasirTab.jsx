import { useMemo, useState } from 'react';
import {
  Search,
  Minus,
  Plus,
  Trash2,
  PauseCircle,
  ShoppingBag,
  AlertTriangle,
  Coffee,
} from 'lucide-react';
import { formatRp, generateReceiptNo } from '../lib/format';
import { supabase } from '../lib/supabase';
import VariantModal from './VariantModal';
import PaymentModal from './PaymentModal';

const CATEGORIES = ['Semua', 'Kopi', 'Non-Kopi', 'Snack'];

export default function KasirTab({
  menus,
  menusLoading,
  activeShift,
  cart,
  setCart,
  customerName,
  setCustomerName,
  orderType,
  setOrderType,
  onHoldBill,
  onTransactionSaved,
  onNavigateShift,
  showToast,
}) {
  const [selectedCategory, setSelectedCategory] = useState('Semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [variantMenu, setVariantMenu] = useState(null);
  const [showPayment, setShowPayment] = useState(false);
  const [savingTx, setSavingTx] = useState(false);

  const filteredMenus = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return menus.filter((m) => {
      const catOk = selectedCategory === 'Semua' || m.category === selectedCategory;
      const qOk = !q || m.name.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [menus, selectedCategory, searchQuery]);

  const totalAmount = useMemo(
    () => cart.reduce((sum, it) => sum + it.unit_price * it.qty, 0),
    [cart]
  );

  const totalQty = useMemo(
    () => cart.reduce((sum, it) => sum + it.qty, 0),
    [cart]
  );

  function addItemToCart(newItem) {
    setCart((prev) => {
      const idx = prev.findIndex(
        (it) =>
          it.menu_id === newItem.menu_id &&
          (it.temp || '') === (newItem.temp || '') &&
          (it.sugar || '') === (newItem.sugar || '') &&
          (it.note || '') === (newItem.note || '')
      );
      if (idx >= 0) {
        const updated = [...prev];
        updated[idx] = {
          ...updated[idx],
          qty: updated[idx].qty + newItem.qty,
        };
        return updated;
      }
      return [...prev, newItem];
    });
  }

  function handleMenuClick(menu) {
    if (menu.is_sold_out) return;
    if (menu.has_variants) {
      setVariantMenu(menu);
    } else {
      addItemToCart({
        menu_id: menu.id,
        name: menu.name,
        category: menu.category,
        temp: null,
        sugar: null,
        note: '',
        unit_price: menu.base_price,
        qty: 1,
      });
    }
  }

  function updateItemQty(index, delta) {
    setCart((prev) => {
      const next = [...prev];
      const newQty = next[index].qty + delta;
      if (newQty <= 0) {
        next.splice(index, 1);
      } else {
        next[index] = { ...next[index], qty: newQty };
      }
      return next;
    });
  }

  function removeItem(index) {
    setCart((prev) => prev.filter((_, i) => i !== index));
  }

  async function handleConfirmPayment({ payment_method, cash_received, cash_change }) {
    setSavingTx(true);
    try {
      const payload = {
        receipt_no: generateReceiptNo(),
        shift_id: activeShift ? activeShift.id : null,
        customer_name: customerName.trim() || 'Tamu',
        order_type: orderType,
        payment_method,
        total_amount: totalAmount,
        cash_received,
        cash_change,
        items: cart,
      };

      const { data, error } = await supabase
        .from('transactions')
        .insert([payload])
        .select()
        .single();

      if (error) throw error;

      setShowPayment(false);
      setCart([]);
      setCustomerName('');
      onTransactionSaved(data);
    } catch (err) {
      console.error(err);
      showToast(
        'Gagal menyimpan transaksi ke server. Periksa koneksi internet Anda.',
        'error'
      );
    } finally {
      setSavingTx(false);
    }
  }

  return (
    <div className="flex flex-col gap-4 lg:h-[calc(100vh-5.5rem)] lg:flex-row">
      {/* LEFT 62%: Katalog Menu */}
      <section className="flex min-h-0 flex-col rounded-xl border border-[#E4DFD5] bg-white p-4 lg:w-[62%]">
        {!activeShift && (
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs text-amber-900">
            <div className="flex items-center gap-2 font-medium">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
              <span>Shift kasir belum dibuka. Buka shift agar laci tunai tercatat akurat.</span>
            </div>
            <button
              type="button"
              onClick={onNavigateShift}
              className="rounded-md bg-amber-700 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-amber-800"
            >
              Buka Shift
            </button>
          </div>
        )}

        {/* Filter & Search Bar */}
        <div className="flex flex-col gap-3 border-b border-[#E4DFD5] pb-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-1.5">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`tactile-press rounded-lg px-3 py-1.5 text-xs font-semibold ${
                  selectedCategory === cat
                    ? 'bg-[#1C1917] text-white'
                    : 'border border-[#E4DFD5] bg-[#F5F2EB]/60 text-[#1C1917]/80 hover:bg-[#F5F2EB]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="relative sm:w-56">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1C1917]/40" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama menu..."
              className="w-full rounded-lg border border-[#E4DFD5] bg-[#F5F2EB]/40 py-1.5 pl-9 pr-3 text-sm text-[#1C1917] placeholder:text-[#1C1917]/40 focus:border-[#B45309] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        {/* Grid Katalog Menu */}
        <div className="mt-3.5 flex-1 overflow-y-auto pr-1">
          {menusLoading ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div
                  key={n}
                  className="h-28 animate-pulse rounded-xl border border-[#E4DFD5] bg-[#F5F2EB]/60"
                />
              ))}
            </div>
          ) : filteredMenus.length === 0 ? (
            <div className="flex h-48 flex-col items-center justify-center rounded-xl border border-dashed border-[#E4DFD5] text-center text-sm text-[#1C1917]/50">
              <Coffee className="mb-2 h-7 w-7 text-[#1C1917]/25" />
              <span>Menu tidak ditemukan.</span>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {filteredMenus.map((menu) => {
                const soldOut = Boolean(menu.is_sold_out);
                return (
                  <button
                    key={menu.id}
                    type="button"
                    disabled={soldOut}
                    onClick={() => handleMenuClick(menu)}
                    className={`tactile-press group relative flex flex-col justify-between rounded-xl border p-3.5 text-left ${
                      soldOut
                        ? 'cursor-not-allowed border-[#E4DFD5] bg-[#F5F2EB]/60 opacity-55'
                        : 'border-[#E4DFD5] bg-white hover:border-[#B45309] hover:shadow-xs'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-[#1C1917]/45">
                          {menu.category}
                        </span>
                        {soldOut ? (
                          <span className="rounded bg-[#1C1917] px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-white">
                            HABIS
                          </span>
                        ) : menu.has_variants ? (
                          <span className="rounded border border-[#E4DFD5] bg-[#F5F2EB] px-1.5 py-0.5 text-[10px] font-medium text-[#1C1917]/70">
                            Varian
                          </span>
                        ) : null}
                      </div>
                      <h4 className="mt-1.5 line-clamp-2 text-sm font-bold leading-snug text-[#1C1917]">
                        {menu.name}
                      </h4>
                      {menu.description && (
                        <p className="mt-1 line-clamp-1 text-[11px] text-[#1C1917]/55">
                          {menu.description}
                        </p>
                      )}
                    </div>

                    <div className="font-mono-num mt-3 text-sm font-bold text-[#B45309]">
                      {formatRp(menu.base_price)}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* RIGHT 38%: Struk / Keranjang */}
      <section className="flex min-h-0 flex-col rounded-xl border border-[#E4DFD5] bg-white lg:w-[38%]">
        <div className="border-b border-[#E4DFD5] p-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold uppercase tracking-wider text-[#1C1917]">
              Pesanan Aktif
            </h2>
            {cart.length > 0 && (
              <button
                type="button"
                onClick={() => setCart([])}
                className="text-xs font-medium text-red-600 hover:underline"
              >
                Kosongkan
              </button>
            )}
          </div>

          <div className="mt-3 flex flex-col gap-2.5 sm:flex-row">
            <input
              type="text"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Nama Pelanggan / Meja"
              className="flex-1 rounded-lg border border-[#E4DFD5] bg-[#F5F2EB]/40 px-3 py-2 text-sm text-[#1C1917] placeholder:text-[#1C1917]/40 focus:border-[#B45309] focus:bg-white focus:outline-none"
            />
            <div className="grid grid-cols-2 rounded-lg border border-[#E4DFD5] bg-[#F5F2EB] p-0.5">
              {['Dine-in', 'Takeaway'].map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setOrderType(type)}
                  className={`rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                    orderType === type
                      ? 'bg-white text-[#1C1917] shadow-2xs'
                      : 'text-[#1C1917]/60 hover:text-[#1C1917]'
                  }`}
                >
                  {type}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Cart items */}
        <div className="flex-1 overflow-y-auto p-4">
          {cart.length === 0 ? (
            <div className="flex h-48 flex-col items-center justify-center text-center text-sm text-[#1C1917]/45">
              <ShoppingBag className="mb-2 h-8 w-8 text-[#1C1917]/20" />
              <p>Keranjang masih kosong</p>
              <p className="mt-0.5 text-xs">Pilih menu di sebelah kiri untuk mulai transaksi</p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {cart.map((item, idx) => {
                const variantStr = [item.temp, item.sugar].filter(Boolean).join(' • ');
                return (
                  <div
                    key={`${item.menu_id}-${idx}`}
                    className="rounded-lg border border-[#E4DFD5] bg-[#FAF8F4] p-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-bold text-[#1C1917]">{item.name}</div>
                        {variantStr && (
                          <div className="mt-0.5 text-[11px] font-medium text-[#B45309]">
                            {variantStr}
                          </div>
                        )}
                        {item.note && (
                          <div className="mt-0.5 text-[11px] italic text-[#1C1917]/60">
                            Catatan: {item.note}
                          </div>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => removeItem(idx)}
                        className="rounded p-1 text-[#1C1917]/40 hover:bg-red-50 hover:text-red-600"
                        aria-label="Hapus item"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="mt-2.5 flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => updateItemQty(idx, -1)}
                          className="tactile-press flex h-7 w-7 items-center justify-center rounded-md border border-[#E4DFD5] bg-white text-[#1C1917] hover:bg-[#F5F2EB]"
                          aria-label="Kurangi qty"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="font-mono-num w-7 text-center text-xs font-bold">
                          {item.qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateItemQty(idx, 1)}
                          className="tactile-press flex h-7 w-7 items-center justify-center rounded-md border border-[#E4DFD5] bg-white text-[#1C1917] hover:bg-[#F5F2EB]"
                          aria-label="Tambah qty"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div className="font-mono-num text-sm font-bold text-[#1C1917]">
                        {formatRp(item.unit_price * item.qty)}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Cart Footer */}
        <div className="border-t border-[#E4DFD5] bg-[#FAF8F4] p-4 rounded-b-xl">
          <div className="mb-3 flex items-baseline justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#1C1917]/65">
              Total ({totalQty} item)
            </span>
            <span className="font-mono-num text-xl font-extrabold text-[#1C1917]">
              {formatRp(totalAmount)}
            </span>
          </div>

          <div className="flex gap-2.5">
            <button
              type="button"
              disabled={cart.length === 0}
              onClick={onHoldBill}
              className="tactile-press flex items-center justify-center gap-1.5 rounded-lg border border-[#E4DFD5] bg-white px-3.5 py-3 text-xs font-semibold text-[#1C1917] hover:bg-[#F5F2EB] disabled:cursor-not-allowed disabled:opacity-45"
            >
              <PauseCircle className="h-4 w-4 text-[#B45309]" />
              <span>Tahan</span>
            </button>
            <button
              type="button"
              disabled={cart.length === 0}
              onClick={() => setShowPayment(true)}
              className="tactile-press flex-1 rounded-lg bg-[#B45309] py-3 text-sm font-bold text-white hover:bg-[#92400E] disabled:cursor-not-allowed disabled:opacity-45"
            >
              Bayar • <span className="font-mono-num">{formatRp(totalAmount)}</span>
            </button>
          </div>
        </div>
      </section>

      {variantMenu && (
        <VariantModal
          menu={variantMenu}
          onClose={() => setVariantMenu(null)}
          onConfirm={(item) => {
            addItemToCart(item);
            setVariantMenu(null);
          }}
        />
      )}

      {showPayment && (
        <PaymentModal
          totalAmount={totalAmount}
          loading={savingTx}
          onClose={() => setShowPayment(false)}
          onConfirmPayment={handleConfirmPayment}
        />
      )}
    </div>
  );
}
