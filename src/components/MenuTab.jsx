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
    if (raw === undefined || String(raw).trim() === '') {
      showToast('Nominal harga tidak boleh kosong.', 'error');
      return;
    }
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
      <div className="rounded-[2px] border border-[#1C1917] bg-white p-5 lg:self-start">
        <h2 className="border-b border-[#1C1917] pb-3 text-sm font-extrabold text-[#1C1917]">
          Tambah Menu Baru
        </h2>

        <form onSubmit={handleAddMenu} className="mt-4 space-y-3.5">
          <div>
            <label htmlFor="menu-name" className="mb-1 block text-xs font-bold text-[#1C1917]">
              Nama Menu
            </label>
            <input
              id="menu-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Kopi Susu Gula Aren"
              className="min-h-[44px] w-full rounded-[2px] border border-[#78716C] bg-[#FAF8F4] px-3 py-2 text-sm text-[#1C1917] placeholder:text-[#57534E] focus:border-[#92400E] focus:bg-white"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="menu-cat" className="mb-1 block text-xs font-bold text-[#1C1917]">
                Kategori
              </label>
              <select
                id="menu-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="min-h-[44px] w-full rounded-[2px] border border-[#78716C] bg-[#FAF8F4] px-3 py-2 text-sm text-[#1C1917] focus:border-[#92400E] focus:bg-white"
              >
                {MENU_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="menu-price" className="mb-1 block text-xs font-bold text-[#1C1917]">
                Harga Dasar (Rp)
              </label>
              <input
                id="menu-price"
                type="text"
                inputMode="numeric"
                value={basePrice}
                onChange={(e) => setBasePrice(e.target.value.replace(/\D/g, ''))}
                placeholder="18000"
                className="font-mono-num min-h-[44px] w-full rounded-[2px] border border-[#78716C] bg-[#FAF8F4] px-3 py-2 text-sm font-bold text-[#1C1917] placeholder:text-[#57534E] focus:border-[#92400E] focus:bg-white"
              />
            </div>
          </div>

          <div>
            <label htmlFor="menu-desc" className="mb-1 block text-xs font-bold text-[#1C1917]">
              Deskripsi 1 Baris (Opsional)
            </label>
            <input
              id="menu-desc"
              type="text"
              maxLength={80}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Espresso house blend + susu segar + gula aren"
              className="min-h-[44px] w-full rounded-[2px] border border-[#78716C] bg-[#FAF8F4] px-3 py-2 text-sm text-[#1C1917] placeholder:text-[#57534E] focus:border-[#92400E] focus:bg-white"
            />
          </div>

          <label
            htmlFor="menu-has-variants"
            className="flex min-h-[44px] cursor-pointer items-center gap-2.5 rounded-[2px] border border-[#78716C] bg-[#FAF8F4] px-3 py-2"
          >
            <input
              id="menu-has-variants"
              type="checkbox"
              checked={hasVariants}
              onChange={(e) => setHasVariants(e.target.checked)}
              className="h-4 w-4 accent-[#92400E]"
            />
            <span className="text-xs font-bold text-[#1C1917]">
              Varian Hot/Iced & Sugar Level
            </span>
          </label>

          <button
            type="submit"
            disabled={adding}
            className="tactile-press flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[2px] border border-[#1C1917] bg-[#B45309] py-2.5 text-sm font-bold text-white hover:bg-[#92400E] disabled:opacity-50"
          >
            {adding ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Plus className="h-4 w-4" aria-hidden="true" />
            )}
            <span>Simpan Menu</span>
          </button>
        </form>
      </div>

      <div className="min-w-0 rounded-[2px] border border-[#1C1917] bg-white p-5 lg:col-span-2">
        <div className="mb-3">
          <h2 className="text-sm font-extrabold text-[#1C1917]">Daftar Menu ({menus.length})</h2>
          <p className="text-xs text-[#57534E]">
            Ubah harga langsung pada kolom harga lalu tekan Enter atau tombol centang, atau ganti status tersedia / habis
          </p>
        </div>

        {menus.length === 0 ? (
          <div className="rounded-[2px] border border-dashed border-[#78716C] bg-[#FAF8F4] px-4 py-12 text-center text-xs text-[#57534E]">
            Belum ada menu terdaftar. Tambahkan menu melalui formulir Tambah Menu Baru.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-[2px] border border-[#1C1917]">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#1C1917] bg-[#F5F2EB] text-[#1C1917]">
                <tr>
                  <th className="px-3.5 py-2.5 font-bold">Nama Menu</th>
                  <th className="px-3.5 py-2.5 font-bold">Kategori</th>
                  <th className="px-3.5 py-2.5 font-bold">Harga Dasar</th>
                  <th className="px-3.5 py-2.5 text-center font-bold">Status</th>
                  <th className="w-14 px-3 py-2.5 text-right font-bold">Hapus</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#CFC7B8]">
                {menus.map((menu) => {
                  const editedVal = priceEdits[menu.id];
                  const isEdited =
                    editedVal !== undefined &&
                    editedVal !== '' &&
                    Number(editedVal) !== Number(menu.base_price);
                  const isBusy = busyId === menu.id;

                  return (
                    <tr key={menu.id} className="hover:bg-[#FAF8F4]">
                      <td className="px-3.5 py-2.5">
                        <div className="font-bold text-[#1C1917]">{menu.name}</div>
                        {menu.description && (
                          <div className="max-w-xs truncate text-[11px] text-[#57534E]">
                            {menu.description}
                          </div>
                        )}
                        <div className="mt-0.5 text-[11px] text-[#57534E]">
                          {menu.has_variants ? 'Varian Hot/Iced' : 'Tanpa varian'}
                        </div>
                      </td>

                      <td className="px-3.5 py-2.5">
                        <span className="inline-block rounded-[2px] border border-[#78716C] bg-[#F5F2EB] px-2 py-0.5 font-semibold text-[#1C1917]">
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
                            className="font-mono-num min-h-[44px] w-24 rounded-[2px] border border-[#78716C] bg-white px-2 text-xs font-bold text-[#1C1917] focus:border-[#92400E]"
                          />
                          {isEdited ? (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleSavePrice(menu)}
                              aria-label={`Simpan harga ${menu.name}`}
                              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[2px] border border-[#1C1917] bg-[#15803D] text-white hover:bg-[#166534]"
                              title="Simpan harga"
                            >
                              <Check className="h-4 w-4" aria-hidden="true" />
                            </button>
                          ) : (
                            <span className="font-mono-num hidden text-[11px] font-medium text-[#57534E] sm:inline">
                              {formatRp(menu.base_price)}
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="px-3.5 py-2.5 text-center">
                        <button
                          type="button"
                          disabled={isBusy}
                          aria-pressed={Boolean(menu.is_sold_out)}
                          aria-label={`Ubah status ${menu.name}, saat ini ${menu.is_sold_out ? 'habis' : 'tersedia'}`}
                          onClick={() => handleToggleSoldOut(menu)}
                          className={`tactile-press min-h-[44px] rounded-[2px] border px-3 text-[11px] font-bold uppercase tracking-wide ${
                            menu.is_sold_out
                              ? 'border-[#1C1917] bg-[#1C1917] text-white hover:bg-[#44403C]'
                              : 'border-[#166534] bg-[#E8F2EC] text-[#166534] hover:bg-[#DCECE2]'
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
                          aria-label={`Hapus menu ${menu.name}`}
                          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[2px] text-[#57534E] hover:bg-[#FEF2F2] hover:text-[#991B1B]"
                          title="Hapus menu"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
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
