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
  RefreshCw,
} from 'lucide-react';
import { formatRp, generateReceiptNo } from '../lib/format';
import { supabase } from '../lib/supabase';
import VariantModal from './VariantModal';
import PaymentModal from './PaymentModal';

const CATEGORIES = ['Semua', 'Kopi', 'Non-Kopi', 'Snack'];

export default function KasirTab({
  menus,
  menusLoading,
  networkError,
  onRetry,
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
    <div className="flex flex-col gap-4 lg:h-[calc(100dvh-5.5rem)] lg:min-h-[540px] lg:flex-row">
      <section
        aria-label="Katalog menu"
        className="ios-card flex min-h-0 flex-col p-3.5 sm:p-4 lg:w-[62%]"
      >
        {!activeShift && (
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-[#FCD34D] bg-[#FEF3C7] px-3.5 py-2.5 text-[13px] text-[#78350F]">
            <div className="flex items-center gap-2 font-medium">
              <AlertTriangle className="h-4 w-4 shrink-0 text-[#78350F]" aria-hidden="true" />
              <span>Shift kasir belum dibuka. Buka shift agar laci tunai tercatat akurat.</span>
            </div>
            <button
              type="button"
              onClick={onNavigateShift}
              className="tactile-press min-h-[44px] rounded-[10px] bg-[#78350F] px-3.5 text-xs font-semibold text-white hover:bg-[#451A03] sm:min-h-[38px]"
            >
              Buka Shift
            </button>
          </div>
        )}

        <div className="flex flex-col gap-2.5 border-b border-[#E5E5EA] pb-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div
            role="group"
            aria-label="Filter kategori menu"
            className="ios-segmented flex overflow-x-auto"
          >
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                aria-pressed={selectedCategory === cat}
                onClick={() => setSelectedCategory(cat)}
                className={`tactile-press min-h-[40px] shrink-0 px-3 text-[13px] font-semibold ${
                  selectedCategory === cat
                    ? 'ios-segmented-active'
                    : 'rounded-[7px] text-[#5C5C62] hover:text-[#1C1C1E]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="relative sm:w-56">
            <label htmlFor="kasir-search" className="sr-only">
              Cari nama menu
            </label>
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5C5C62]"
              aria-hidden="true"
            />
            <input
              id="kasir-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari menu"
              className="min-h-[44px] w-full rounded-[10px] bg-[#F2F2F7] py-1.5 pl-9 pr-3 text-[15px] text-[#1C1C1E] placeholder:text-[#5C5C62] focus:bg-white focus:ring-2 focus:ring-[#92400E]/30"
            />
          </div>
        </div>

        <div className="mt-3.5 flex-1 overflow-y-auto pr-0.5">
          {menusLoading ? (
            <div role="status" aria-live="polite" className="space-y-3">
              <p className="text-[13px] font-medium text-[#5C5C62]">Memuat daftar menu...</p>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 md:grid-cols-3">
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <div
                    key={n}
                    className="h-28 rounded-[12px] border border-[#E5E5EA] bg-[#F7F7FA]"
                    aria-hidden="true"
                  />
                ))}
              </div>
            </div>
          ) : networkError && menus.length === 0 ? (
            <div
              role="alert"
              className="flex h-52 flex-col items-center justify-center rounded-[12px] border border-[#FECACA] bg-[#FEF2F2] px-4 text-center"
            >
              <p className="text-sm font-semibold text-[#991B1B]">
                Gagal memuat daftar menu dari Supabase
              </p>
              <p className="mt-1 text-xs text-[#991B1B]">
                Periksa koneksi internet lalu coba muat ulang.
              </p>
              <button
                type="button"
                onClick={onRetry}
                className="tactile-press mt-3 flex min-h-[44px] items-center gap-1.5 rounded-[10px] border border-[#FECACA] bg-white px-4 text-[13px] font-semibold text-[#991B1B] hover:bg-[#991B1B] hover:text-white"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Coba Lagi</span>
              </button>
            </div>
          ) : filteredMenus.length === 0 ? (
            <div className="flex h-48 flex-col items-center justify-center rounded-[12px] bg-[#F7F7FA] px-4 text-center text-sm text-[#5C5C62]">
              <Coffee className="mb-2 h-7 w-7 text-[#5C5C62]" aria-hidden="true" />
              <p className="font-semibold text-[#1C1C1E]">
                {menus.length === 0
                  ? 'Belum ada menu terdaftar'
                  : 'Menu tidak ditemukan'}
              </p>
              <p className="mt-1 text-xs text-[#5C5C62]">
                {menus.length === 0
                  ? 'Tambahkan menu lewat tab Menu (khusus akun Owner).'
                  : 'Ubah kata kunci pencarian atau pilih kategori Semua.'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 md:grid-cols-3">
              {filteredMenus.map((menu) => {
                const soldOut = Boolean(menu.is_sold_out);
                return (
                  <button
                    key={menu.id}
                    type="button"
                    disabled={soldOut}
                    onClick={() => handleMenuClick(menu)}
                    className={`tactile-press flex min-h-[112px] flex-col justify-between rounded-[12px] border p-3.5 text-left ${
                      soldOut
                        ? 'border-[#E5E5EA] bg-[#F2F2F7] text-[#5C5C62]'
                        : 'border-[#E5E5EA] bg-[#F7F7FA] text-[#1C1C1E] hover:border-[#D9A782] hover:bg-[#FDF8F4]'
                    }`}
                  >
                    <div className="w-full">
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-[11px] font-medium text-[#5C5C62]">
                          {menu.category}
                        </span>
                        {soldOut ? (
                          <span className="rounded-[6px] bg-[#1C1C1E] px-1.5 py-0.5 text-[10px] font-semibold text-white">
                            Habis
                          </span>
                        ) : menu.has_variants ? (
                          <span className="text-[11px] font-medium text-[#5C5C62]">
                            Hot/Iced
                          </span>
                        ) : null}
                      </div>
                      <h3 className="mt-1.5 line-clamp-2 text-[15px] font-semibold leading-snug text-[#1C1C1E]">
                        {menu.name}
                      </h3>
                      {menu.description && (
                        <p className="mt-1 line-clamp-1 text-xs text-[#5C5C62]">
                          {menu.description}
                        </p>
                      )}
                    </div>

                    <div
                      className={`font-mono-num mt-3 text-[15px] font-semibold ${
                        soldOut ? 'text-[#5C5C62] line-through' : 'text-[#92400E]'
                      }`}
                    >
                      {formatRp(menu.base_price)}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </section>

      <section
        aria-label="Pesanan aktif"
        className="ios-card flex min-h-0 flex-col overflow-hidden lg:w-[38%]"
      >
        <div className="border-b border-[#E5E5EA] p-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[16px] font-semibold tracking-tight text-[#1C1C1E]">
              Pesanan Aktif
            </h2>
            {cart.length > 0 && (
              <button
                type="button"
                onClick={() => setCart([])}
                className="min-h-[36px] text-[13px] font-medium text-[#B91C1C] hover:underline"
              >
                Kosongkan
              </button>
            )}
          </div>

          <div className="mt-3 flex flex-col gap-2.5 sm:flex-row">
            <div className="min-w-0 flex-1">
              <label htmlFor="customer-name" className="sr-only">
                Nama Pelanggan atau Meja
              </label>
              <input
                id="customer-name"
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Nama pelanggan / meja"
                className="min-h-[44px] w-full rounded-[10px] bg-[#F2F2F7] px-3 py-2 text-[15px] text-[#1C1C1E] placeholder:text-[#5C5C62] focus:bg-white focus:ring-2 focus:ring-[#92400E]/30"
              />
            </div>
            <div
              role="group"
              aria-label="Tipe pesanan"
              className="ios-segmented grid shrink-0 grid-cols-2"
            >
              {['Dine-in', 'Takeaway'].map((type) => (
                <button
                  key={type}
                  type="button"
                  aria-pressed={orderType === type}
                  onClick={() => setOrderType(type)}
                  className={`min-h-[40px] px-3 text-[13px] font-semibold transition-colors ${
                    orderType === type
                      ? 'ios-segmented-active'
                      : 'rounded-[7px] text-[#5C5C62] hover:text-[#1C1C1E]'
                  }`}
                >
                  {type}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-4">
          {cart.length === 0 ? (
            <div className="flex h-48 flex-col items-center justify-center text-center text-sm text-[#5C5C62]">
              <ShoppingBag className="mb-2 h-8 w-8 text-[#5C5C62]" aria-hidden="true" />
              <p className="font-semibold text-[#1C1C1E]">Keranjang masih kosong</p>
              <p className="mt-0.5 text-xs text-[#5C5C62]">
                Pilih menu dari katalog untuk mulai transaksi
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#E5E5EA]">
              {cart.map((item, idx) => {
                const variantStr = [item.temp, item.sugar].filter(Boolean).join(', ');
                return (
                  <div key={`${item.menu_id}-${idx}`} className="py-3.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="text-[15px] font-semibold text-[#1C1C1E]">{item.name}</div>
                        {variantStr && (
                          <div className="mt-0.5 text-xs font-medium text-[#92400E]">
                            {variantStr}
                          </div>
                        )}
                        {item.note && (
                          <div className="mt-0.5 text-xs text-[#5C5C62]">
                            Catatan: {item.note}
                          </div>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => removeItem(idx)}
                        className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-[10px] text-[#5C5C62] hover:bg-[#FEF2F2] hover:text-[#991B1B]"
                        aria-label={`Hapus ${item.name}`}
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>

                    <div className="mt-2 flex items-center justify-between gap-2">
                      <div className="inline-flex items-center rounded-[10px] bg-[#F2F2F7] p-0.5">
                        <button
                          type="button"
                          onClick={() => updateItemQty(idx, -1)}
                          className="tactile-press flex h-10 w-10 items-center justify-center rounded-[8px] text-[#1C1C1E] hover:bg-white"
                          aria-label={`Kurangi jumlah ${item.name}`}
                        >
                          <Minus className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <span className="font-mono-num w-8 text-center text-[15px] font-semibold text-[#1C1C1E]">
                          {item.qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateItemQty(idx, 1)}
                          className="tactile-press flex h-10 w-10 items-center justify-center rounded-[8px] text-[#1C1C1E] hover:bg-white"
                          aria-label={`Tambah jumlah ${item.name}`}
                        >
                          <Plus className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>

                      <div className="font-mono-num text-[15px] font-semibold text-[#1C1C1E]">
                        {formatRp(item.unit_price * item.qty)}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="border-t border-[#E5E5EA] bg-[#F7F7FA] p-4">
          <div className="mb-3 flex items-baseline justify-between">
            <span className="text-[13px] font-medium text-[#5C5C62]">
              Total ({totalQty} item)
            </span>
            <span className="font-mono-num text-[22px] font-bold tracking-tight text-[#1C1C1E]">
              {formatRp(totalAmount)}
            </span>
          </div>

          <div className="flex gap-2.5">
            <button
              type="button"
              disabled={cart.length === 0}
              onClick={onHoldBill}
              className="tactile-press flex min-h-[48px] items-center justify-center gap-1.5 rounded-[12px] border border-[#D1D1D6] bg-white px-4 text-[14px] font-semibold text-[#1C1C1E] hover:bg-[#F2F2F7] disabled:opacity-45"
            >
              <PauseCircle className="h-4 w-4 text-[#92400E]" aria-hidden="true" />
              <span>Tahan</span>
            </button>
            <button
              type="button"
              disabled={cart.length === 0}
              onClick={() => setShowPayment(true)}
              className="tactile-press flex min-h-[48px] flex-1 items-center justify-center gap-1.5 rounded-[12px] bg-[#B45309] px-4 text-[15px] font-semibold text-white hover:bg-[#92400E] disabled:opacity-45"
            >
              <span>Bayar</span>
              <span className="font-mono-num">{formatRp(totalAmount)}</span>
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
