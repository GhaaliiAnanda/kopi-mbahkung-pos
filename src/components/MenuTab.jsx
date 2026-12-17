import { useState } from 'react';
import { Plus, Trash2, Check, Loader2 } from 'lucide-react';
import { formatRp } from '../lib/format';
import { supabase } from '../lib/supabase';

const MENU_CATEGORIES = ['Kopi', 'Non-Kopi', 'Snack'];

export default function MenuTab({ menus, onRefresh, showToast }) {
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Kopi');
  const [basePrice, setBasePrice] = useState('');
  const [description, setDescription] = useState('');
  const [hasVariants, setHasVariants] = useState(true);
  const [adding, setAdding] = useState(false);

  // Inline price edits keyed by menu.id
  const [priceEdits, setPriceEdits] = useState({});
  const [busyId, setBusyId] = useState(null);

  async function handleAddMenu(e) {
    e.preventDefault();
    const priceNum = Number(basePrice.replace(/\D/g, ''));
    if (!name.trim() || !basePrice || Number.isNaN(priceNum) || priceNum < 0) {
      showToast('Isi nama menu dan harga dasar yang valid.', 'error');
      return;
    }

    setAdding(true);
    try {
      const { error } = await supabase.from('menus').insert([
        {
          name: name.trim(),
          category,
          description: description.trim(),
          base_price: priceNum,
          has_variants: hasVariants,
          is_sold_out: false,
        },
      ]);
      if (error) throw error;

      setName('');
      setBasePrice('');
      setDescription('');
      setHasVariants(true);
      showToast('Menu baru berhasil ditambahkan.');
      await onRefresh();
    } catch (err) {
      console.error(err);
      showToast('Gagal menambahkan menu. Periksa koneksi internet.', 'error');
    } finally {
      setAdding(false);
    }
  }

  async function handleSavePrice(menu) {
    const raw = priceEdits[menu.id];
    if (raw === undefined) return;
    const nextPrice = Number(String(raw).replace(/\D/g, ''));
    if (Number.isNaN(nextPrice) || nextPrice < 0) {
      showToast('Nominal harga tidak valid.', 'error');
      return;
    }

    setBusyId(menu.id);
    try {
      const { error } = await supabase
        .from('menus')
        .update({ base_price: nextPrice })
        .eq('id', menu.id);
      if (error) throw error;
      setPriceEdits((prev) => {
        const copy = { ...prev };
        delete copy[menu.id];
        return copy;
      });
      showToast(`Harga ${menu.name} diperbarui.`);
      await onRefresh();
    } catch (err) {
      console.error(err);
      showToast('Gagal memperbarui harga menu.', 'error');
    } finally {
      setBusyId(null);
    }
  }

  async function handleToggleSoldOut(menu) {
    setBusyId(menu.id);
    try {
      const { error } = await supabase
        .from('menus')
        .update({ is_sold_out: !menu.is_sold_out })
        .eq('id', menu.id);
      if (error) throw error;
      showToast(
        `${menu.name} ditandai ${!menu.is_sold_out ? 'HABIS' : 'TERSEDIA'}.`
      );
      await onRefresh();
    } catch (err) {
      console.error(err);
      showToast('Gagal mengubah status ketersediaan menu.', 'error');
    } finally {
      setBusyId(null);
    }
  }

  async function handleDeleteMenu(menu) {
    if (!window.confirm(`Hapus menu "${menu.name}" secara permanen?`)) return;
    setBusyId(menu.id);
    try {
      const { error } = await supabase.from('menus').delete().eq('id', menu.id);
      if (error) throw error;
      showToast(`Menu "${menu.name}" dihapus.`);
      await onRefresh();
    } catch (err) {
      console.error(err);
      showToast('Gagal menghapus menu.', 'error');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="grid gap-5 lg:grid-cols-3">
      {/* Form Tambah Menu */}
      <div className="rounded-xl border border-[#E4DFD5] bg-white p-5 lg:self-start">
        <h2 className="border-b border-[#E4DFD5] pb-3 text-sm font-bold text-[#1C1917]">
          Tambah Menu Baru
        </h2>

        <form onSubmit={handleAddMenu} className="mt-4 space-y-3.5">
          <div>
            <label htmlFor="menu-name" className="mb-1 block text-xs font-semibold text-[#1C1917]/80">
              Nama Menu
            </label>
            <input
              id="menu-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Kopi Susu Gula Aren"
              className="w-full rounded-lg border border-[#E4DFD5] bg-[#F5F2EB]/40 px-3 py-2 text-sm text-[#1C1917] focus:border-[#B45309] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="menu-cat" className="mb-1 block text-xs font-semibold text-[#1C1917]/80">
                Kategori
              </label>
              <select
                id="menu-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-lg border border-[#E4DFD5] bg-[#F5F2EB]/40 px-3 py-2 text-sm text-[#1C1917] focus:border-[#B45309] focus:bg-white focus:outline-none"
              >
                {MENU_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="menu-price" className="mb-1 block text-xs font-semibold text-[#1C1917]/80">
                Harga Dasar (Rp)
              </label>
              <input
                id="menu-price"
                type="text"
                inputMode="numeric"
                value={basePrice}
                onChange={(e) => setBasePrice(e.target.value.replace(/\D/g, ''))}
                placeholder="18000"
                className="font-mono-num w-full rounded-lg border border-[#E4DFD5] bg-[#F5F2EB]/40 px-3 py-2 text-sm font-semibold text-[#1C1917] focus:border-[#B45309] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="menu-desc" className="mb-1 block text-xs font-semibold text-[#1C1917]/80">
              Deskripsi 1 Baris (Opsional)
            </label>
            <input
              id="menu-desc"
              type="text"
              maxLength={80}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Espresso house blend + susu segar + gula aren"
              className="w-full rounded-lg border border-[#E4DFD5] bg-[#F5F2EB]/40 px-3 py-2 text-sm text-[#1C1917] focus:border-[#B45309] focus:bg-white focus:outline-none"
            />
          </div>

          <label className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-[#E4DFD5] bg-[#FAF8F4] px-3 py-2.5">
            <input
              type="checkbox"
              checked={hasVariants}
              onChange={(e) => setHasVariants(e.target.checked)}
              className="h-4 w-4 rounded border-[#D6CFC2] accent-[#B45309]"
            />
            <span className="text-xs font-semibold text-[#1C1917]">
              Varian Hot/Iced & Sugar Level
            </span>
          </label>

          <button
            type="submit"
            disabled={adding}
            className="tactile-press flex w-full items-center justify-center gap-2 rounded-lg bg-[#B45309] py-2.5 text-sm font-semibold text-white hover:bg-[#92400E] disabled:opacity-50"
          >
            {adding ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Plus className="h-4 w-4" />
            )}
            <span>Simpan Menu</span>
          </button>
        </form>
      </div>

      {/* Tabel Daftar Menu */}
      <div className="rounded-xl border border-[#E4DFD5] bg-white p-5 lg:col-span-2">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-[#1C1917]">Daftar Menu ({menus.length})</h2>
            <p className="text-xs text-[#1C1917]/55">
              Ubah harga langsung pada kolom harga atau ganti status tersedia / habis
            </p>
          </div>
        </div>

        {menus.length === 0 ? (
          <div className="rounded-lg border border-dashed border-[#E4DFD5] py-12 text-center text-xs text-[#1C1917]/50">
            Belum ada menu terdaftar. Tambahkan menu melalui formulir di sebelah kiri.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-[#E4DFD5]">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F5F2EB] text-[#1C1917]/70">
                <tr>
                  <th className="px-3.5 py-2.5 font-semibold">Nama Menu</th>
                  <th className="px-3.5 py-2.5 font-semibold">Kategori</th>
                  <th className="px-3.5 py-2.5 font-semibold">Harga Dasar</th>
                  <th className="px-3.5 py-2.5 text-center font-semibold">Status</th>
                  <th className="w-12 px-3 py-2.5 text-right font-semibold">Hapus</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4DFD5]">
                {menus.map((menu) => {
                  const editedVal = priceEdits[menu.id];
                  const isEdited =
                    editedVal !== undefined && Number(editedVal) !== Number(menu.base_price);
                  const isBusy = busyId === menu.id;

                  return (
                    <tr key={menu.id} className="hover:bg-[#FAF8F4]">
                      <td className="px-3.5 py-2.5">
                        <div className="font-bold text-[#1C1917]">{menu.name}</div>
                        {menu.description && (
                          <div className="max-w-xs truncate text-[11px] text-[#1C1917]/55">
                            {menu.description}
                          </div>
                        )}
                        <div className="mt-0.5 text-[10px] text-[#1C1917]/45">
                          {menu.has_variants ? 'Dengan Varian Hot/Iced' : 'Tanpa Varian'}
                        </div>
                      </td>

                      <td className="px-3.5 py-2.5">
                        <span className="rounded bg-[#F5F2EB] px-2 py-0.5 font-semibold text-[#1C1917]/80">
                          {menu.category}
                        </span>
                      </td>

                      <td className="px-3.5 py-2.5">
                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            inputMode="numeric"
                            value={editedVal !== undefined ? editedVal : String(menu.base_price)}
                            onChange={(e) =>
                              setPriceEdits((prev) => ({
                                ...prev,
                                [menu.id]: e.target.value.replace(/\D/g, ''),
                              }))
                            }
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' && isEdited) {
                                e.preventDefault();
                                handleSavePrice(menu);
                              }
                            }}
                            aria-label={`Harga ${menu.name}`}
                            className="font-mono-num w-24 rounded border border-[#E4DFD5] bg-white px-2 py-1 text-xs font-semibold text-[#1C1917] focus:border-[#B45309] focus:outline-none"
                          />
                          {isEdited ? (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleSavePrice(menu)}
                              className="rounded bg-[#15803D] p-1 text-white hover:bg-[#166534]"
                              title="Simpan harga"
                            >
                              <Check className="h-3.5 w-3.5" />
                            </button>
                          ) : (
                            <span className="font-mono-num hidden text-[11px] text-[#1C1917]/45 sm:inline">
                              {formatRp(menu.base_price)}
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="px-3.5 py-2.5 text-center">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleToggleSoldOut(menu)}
                          className={`tactile-press rounded-full px-3 py-1 text-[10px] font-bold tracking-wide ${
                            menu.is_sold_out
                              ? 'bg-[#1C1917] text-white'
                              : 'bg-[#15803D]/15 text-[#15803D] hover:bg-[#15803D]/25'
                          }`}
                        >
                          {menu.is_sold_out ? 'HABIS' : 'TERSEDIA'}
                        </button>
                      </td>

                      <td className="px-3 py-2.5 text-right">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleDeleteMenu(menu)}
                          className="rounded p-1.5 text-[#1C1917]/40 hover:bg-red-50 hover:text-red-600"
                          title="Hapus menu"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
