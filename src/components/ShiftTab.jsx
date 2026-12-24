import { useMemo, useState } from 'react';
import {
  PlayCircle,
  StopCircle,
  PlusCircle,
  Wallet,
  ArrowDownCircle,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Trash2,
} from 'lucide-react';
import { formatDateTime, formatRp } from '../lib/format';
import { supabase } from '../lib/supabase';

export default function ShiftTab({
  activeShift,
  recentShifts,
  transactions,
  pettyCash,
  onRefresh,
  showToast,
}) {
  // Buka Shift form
  const [cashierName, setCashierName] = useState('');
  const [openingCash, setOpeningCash] = useState('200000');
  const [openingLoading, setOpeningLoading] = useState(false);

  // Petty Cash form
  const [pcDesc, setPcDesc] = useState('');
  const [pcAmount, setPcAmount] = useState('');
  const [pcLoading, setPcLoading] = useState(false);
  const [deletingPcId, setDeletingPcId] = useState(null);

  // Tutup Shift form
  const [actualCashInput, setActualCashInput] = useState('');
  const [closingLoading, setClosingLoading] = useState(false);

  const shiftStats = useMemo(() => {
    if (!activeShift) {
      return { tunaiSales: 0, qrisSales: 0, pettyTotal: 0, expectedDrawer: 0 };
    }
    const shiftTx = transactions.filter((t) => t.shift_id === activeShift.id);
    const tunaiSales = shiftTx
      .filter((t) => t.payment_method === 'Tunai')
      .reduce((s, t) => s + (Number(t.total_amount) || 0), 0);
    const qrisSales = shiftTx
      .filter((t) => t.payment_method === 'QRIS')
      .reduce((s, t) => s + (Number(t.total_amount) || 0), 0);

    const shiftPetty = pettyCash.filter((p) => p.shift_id === activeShift.id);
    const pettyTotal = shiftPetty.reduce((s, p) => s + (Number(p.amount) || 0), 0);
    const expectedDrawer = (Number(activeShift.opening_cash) || 0) + tunaiSales - pettyTotal;

    return { tunaiSales, qrisSales, pettyTotal, expectedDrawer, shiftPetty };
  }, [activeShift, transactions, pettyCash]);

  const actualCashVal = actualCashInput === '' ? null : Number(actualCashInput.replace(/\D/g, ''));
  const reconciliationDiff =
    actualCashVal !== null ? actualCashVal - shiftStats.expectedDrawer : null;

  async function handleOpenShift(e) {
    e.preventDefault();
    if (!cashierName.trim()) {
      showToast('Masukkan nama kasir terlebih dahulu.', 'error');
      return;
    }
    setOpeningLoading(true);
    try {
      const openingNum = Number(openingCash.replace(/\D/g, '')) || 0;
      const { error } = await supabase.from('shifts').insert([
        {
          cashier_name: cashierName.trim(),
          opening_cash: openingNum,
          status: 'open',
        },
      ]);
      if (error) throw error;
      setCashierName('');
      showToast('Shift kasir berhasil dibuka.');
      await onRefresh();
    } catch (err) {
      console.error(err);
      showToast('Gagal membuka shift. Periksa koneksi internet.', 'error');
    } finally {
      setOpeningLoading(false);
    }
  }

  async function handleAddPettyCash(e) {
    e.preventDefault();
    if (!activeShift) return;
    const amt = Number(pcAmount.replace(/\D/g, '')) || 0;
    if (!pcDesc.trim() || amt <= 0) {
      showToast('Isi keterangan dan nominal kas keluar yang valid.', 'error');
      return;
    }

    setPcLoading(true);
    try {
      const { error } = await supabase.from('petty_cash').insert([
        {
          shift_id: activeShift.id,
          description: pcDesc.trim(),
          amount: amt,
        },
      ]);
      if (error) throw error;
      setPcDesc('');
      setPcAmount('');
      showToast('Kas keluar berhasil dicatat.');
      await onRefresh();
    } catch (err) {
      console.error(err);
      showToast('Gagal mencatat kas keluar. Periksa koneksi internet.', 'error');
    } finally {
      setPcLoading(false);
    }
  }

  async function handleDeletePettyCash(id) {
    if (deletingPcId === id) return;
    setDeletingPcId(id);
    try {
      const { error } = await supabase.from('petty_cash').delete().eq('id', id);
      if (error) throw error;
      showToast('Catatan kas keluar dihapus.');
      await onRefresh();
    } catch (err) {
      console.error(err);
      showToast('Gagal menghapus catatan kas keluar.', 'error');
    } finally {
      setDeletingPcId(null);
    }
  }

  async function handleCloseShift(e) {
    e.preventDefault();
    if (!activeShift || actualCashVal === null) {
      showToast('Masukkan nominal uang fisik aktual di laci.', 'error');
      return;
    }

    setClosingLoading(true);
    try {
      const { error } = await supabase
        .from('shifts')
        .update({
          closing_cash_actual: actualCashVal,
          closed_at: new Date().toISOString(),
          status: 'closed',
        })
        .eq('id', activeShift.id);

      if (error) throw error;
      setActualCashInput('');
      showToast('Shift berhasil ditutup dan direkonsiliasi.');
      await onRefresh();
    } catch (err) {
      console.error(err);
      showToast('Gagal menutup shift. Periksa koneksi internet.', 'error');
    } finally {
      setClosingLoading(false);
    }
  }

  return (
    <div className="space-y-5">
      {!activeShift ? (
        <div className="mx-auto max-w-lg rounded-[2px] border-2 border-[#1C1917] bg-white p-6">
          <div className="flex items-center gap-3 border-b border-[#1C1917] pb-4">
            <PlayCircle className="h-5 w-5 shrink-0 text-[#92400E]" aria-hidden="true" />
            <div>
              <h2 className="text-base font-extrabold text-[#1C1917]">Buka Shift Kasir</h2>
              <p className="text-xs text-[#57534E]">
                Catat kasir bertugas dan modal awal uang tunai di laci
              </p>
            </div>
          </div>

          <form onSubmit={handleOpenShift} className="mt-5 space-y-4">
            <div>
              <label htmlFor="cashier-name" className="mb-1.5 block text-xs font-bold text-[#1C1917]">
                Nama Kasir
              </label>
              <input
                id="cashier-name"
                type="text"
                value={cashierName}
                onChange={(e) => setCashierName(e.target.value)}
                placeholder="Contoh: Budi / Shift Pagi"
                className="min-h-[44px] w-full rounded-[2px] border border-[#78716C] bg-[#FAF8F4] px-3.5 py-2 text-sm text-[#1C1917] placeholder:text-[#57534E] focus:border-[#92400E] focus:bg-white"
              />
            </div>

            <div>
              <label htmlFor="opening-cash" className="mb-1.5 block text-xs font-bold text-[#1C1917]">
                Modal Awal Laci (Rp)
              </label>
              <input
                id="opening-cash"
                type="text"
                inputMode="numeric"
                value={openingCash}
                onChange={(e) => setOpeningCash(e.target.value.replace(/\D/g, ''))}
                className="font-mono-num min-h-[44px] w-full rounded-[2px] border border-[#78716C] bg-[#FAF8F4] px-3.5 py-2 text-base font-bold text-[#1C1917] focus:border-[#92400E] focus:bg-white"
              />
              <p className="mt-1 text-[11px] text-[#57534E]">
                Terbaca:{' '}
                <span className="font-mono-num font-bold text-[#1C1917]">
                  {formatRp(openingCash)}
                </span>
              </p>
            </div>

            <button
              type="submit"
              disabled={openingLoading}
              className="tactile-press flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[2px] border border-[#1C1917] bg-[#B45309] py-2.5 text-sm font-bold text-white hover:bg-[#92400E] disabled:opacity-50"
            >
              {openingLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Membuka shift...</span>
                </>
              ) : (
                <>
                  <PlayCircle className="h-4 w-4" aria-hidden="true" />
                  <span>Mulai Shift Sekarang</span>
                </>
              )}
            </button>
          </form>
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="rounded-[2px] border border-[#1C1917] bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1C1917] pb-3.5">
              <div className="flex items-center gap-2.5">
                <ArrowDownCircle className="h-5 w-5 shrink-0 text-[#92400E]" aria-hidden="true" />
                <div>
                  <h2 className="text-sm font-extrabold text-[#1C1917]">Kas Keluar (Petty Cash)</h2>
                  <p className="text-xs text-[#57534E]">
                    Pengeluaran tunai dari laci (es batu, galon, susu)
                  </p>
                </div>
              </div>
              <span className="font-mono-num rounded-[2px] border border-[#1C1917] bg-[#F5F2EB] px-2.5 py-1 text-xs font-bold text-[#1C1917]">
                {formatRp(shiftStats.pettyTotal)}
              </span>
            </div>

            <form onSubmit={handleAddPettyCash} className="mt-4 flex flex-col gap-2.5 sm:flex-row">
              <div className="min-w-0 flex-1">
                <label htmlFor="pc-desc" className="sr-only">
                  Keterangan kas keluar
                </label>
                <input
                  id="pc-desc"
                  type="text"
                  value={pcDesc}
                  onChange={(e) => setPcDesc(e.target.value)}
                  placeholder="Keterangan (mis. Es batu 2 bal)"
                  className="min-h-[44px] w-full rounded-[2px] border border-[#78716C] bg-[#FAF8F4] px-3 py-2 text-sm text-[#1C1917] placeholder:text-[#57534E] focus:border-[#92400E] focus:bg-white"
                />
              </div>
              <div className="sm:w-32">
                <label htmlFor="pc-amount" className="sr-only">
                  Nominal kas keluar dalam Rupiah
                </label>
                <input
                  id="pc-amount"
                  type="text"
                  inputMode="numeric"
                  value={pcAmount}
                  onChange={(e) => setPcAmount(e.target.value.replace(/\D/g, ''))}
                  placeholder="Nominal Rp"
                  className="font-mono-num min-h-[44px] w-full rounded-[2px] border border-[#78716C] bg-[#FAF8F4] px-3 py-2 text-sm font-bold text-[#1C1917] placeholder:text-[#57534E] focus:border-[#92400E] focus:bg-white"
                />
              </div>
              <button
                type="submit"
                disabled={pcLoading}
                className="tactile-press flex min-h-[44px] items-center justify-center gap-1.5 rounded-[2px] border border-[#1C1917] bg-[#1C1917] px-4 text-xs font-bold text-white hover:bg-[#44403C] disabled:opacity-50"
              >
                {pcLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <PlusCircle className="h-4 w-4" aria-hidden="true" />
                )}
                <span>Catat</span>
              </button>
            </form>

            <div className="mt-4 overflow-x-auto rounded-[2px] border border-[#1C1917]">
              {shiftStats.shiftPetty.length === 0 ? (
                <div className="bg-[#FAF8F4] px-4 py-8 text-center text-xs text-[#57534E]">
                  Belum ada kas keluar pada shift ini. Isi keterangan dan nominal di atas jika ada pengeluaran laci.
                </div>
              ) : (
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#1C1917] bg-[#F5F2EB] text-[#1C1917]">
                    <tr>
                      <th className="px-3 py-2.5 font-bold">Waktu</th>
                      <th className="px-3 py-2.5 font-bold">Keterangan</th>
                      <th className="px-3 py-2.5 text-right font-bold">Nominal</th>
                      <th className="w-12 px-2 py-2.5">
                        <span className="sr-only">Aksi</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#CFC7B8]">
                    {shiftStats.shiftPetty.map((p) => (
                      <tr key={p.id} className="hover:bg-[#FAF8F4]">
                        <td className="font-mono-num whitespace-nowrap px-3 py-2.5 text-[#57534E]">
                          {formatDateTime(p.created_at)}
                        </td>
                        <td className="px-3 py-2.5 font-semibold text-[#1C1917]">{p.description}</td>
                        <td className="font-mono-num whitespace-nowrap px-3 py-2.5 text-right font-bold text-[#1C1917]">
                          {formatRp(p.amount)}
                        </td>
                        <td className="px-2 py-1 text-right">
                          <button
                            type="button"
                            disabled={deletingPcId === p.id}
                            onClick={() => handleDeletePettyCash(p.id)}
                            aria-label={`Hapus kas keluar ${p.description}`}
                            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[2px] text-[#57534E] hover:bg-[#FEF2F2] hover:text-[#991B1B] disabled:opacity-45"
                            title="Hapus"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>

          <div className="rounded-[2px] border border-[#1C1917] bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1C1917] pb-3.5">
              <div className="flex items-center gap-2.5">
                <Wallet className="h-5 w-5 shrink-0 text-[#166534]" aria-hidden="true" />
                <div>
                  <h2 className="text-sm font-extrabold text-[#1C1917]">
                    Rekonsiliasi & Tutup Shift
                  </h2>
                  <p className="text-xs text-[#57534E]">
                    Kasir: <span className="font-bold text-[#1C1917]">{activeShift.cashier_name}</span>, buka {formatDateTime(activeShift.opened_at)}
                  </p>
                </div>
              </div>
              <span className="rounded-[2px] border border-[#166534] bg-[#E8F2EC] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#166534]">
                SHIFT AKTIF
              </span>
            </div>

            <div className="mt-4 space-y-2.5 border-y border-dashed border-[#78716C] bg-[#FAF8F4] px-4 py-3.5 text-sm">
              <div className="flex justify-between gap-2">
                <span className="text-[#57534E]">Modal Awal Laci</span>
                <span className="font-mono-num font-semibold text-[#1C1917]">
                  {formatRp(activeShift.opening_cash)}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#57534E]">(+) Penjualan Tunai</span>
                <span className="font-mono-num font-bold text-[#166534]">
                  + {formatRp(shiftStats.tunaiSales)}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#57534E]">(-) Total Kas Keluar</span>
                <span className="font-mono-num font-bold text-[#991B1B]">
                  - {formatRp(shiftStats.pettyTotal)}
                </span>
              </div>
              <div className="flex justify-between gap-2 border-t border-[#1C1917] pt-2.5 text-base font-extrabold">
                <span>Saldo Laci Seharusnya</span>
                <span className="font-mono-num text-[#1C1917]">
                  {formatRp(shiftStats.expectedDrawer)}
                </span>
              </div>
              <div className="flex justify-between gap-2 border-t border-[#CFC7B8] pt-2 text-xs text-[#57534E]">
                <span>Penjualan QRIS (terpisah dari laci tunai)</span>
                <span className="font-mono-num font-bold text-[#1C1917]">
                  {formatRp(shiftStats.qrisSales)}
                </span>
              </div>
            </div>

            <form onSubmit={handleCloseShift} className="mt-4 space-y-3.5">
              <div>
                <label htmlFor="actual-cash" className="mb-1.5 block text-xs font-bold text-[#1C1917]">
                  Uang Fisik Aktual di Laci (Rp)
                </label>
                <input
                  id="actual-cash"
                  type="text"
                  inputMode="numeric"
                  value={actualCashInput}
                  onChange={(e) => setActualCashInput(e.target.value.replace(/\D/g, ''))}
                  placeholder="Hitung uang tunai di laci lalu masukkan angka..."
                  className="font-mono-num min-h-[44px] w-full rounded-[2px] border border-[#78716C] bg-white px-3.5 py-2 text-base font-bold text-[#1C1917] placeholder:text-[#57534E] focus:border-[#92400E]"
                />
              </div>

              {reconciliationDiff !== null && (
                <div
                  role="status"
                  className={`flex items-center justify-between rounded-[2px] border px-4 py-3 ${
                    reconciliationDiff === 0
                      ? 'border-[#166534] bg-[#E8F2EC] text-[#166534]'
                      : reconciliationDiff > 0
                        ? 'border-[#78350F] bg-[#FEF3C7] text-[#78350F]'
                        : 'border-[#991B1B] bg-[#FEF2F2] text-[#991B1B]'
                  }`}
                >
                  <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wide">
                    {reconciliationDiff === 0 ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                    ) : (
                      <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                    )}
                    <span>
                      Status:{' '}
                      {reconciliationDiff === 0
                        ? 'PAS'
                        : reconciliationDiff > 0
                          ? 'LEBIH'
                          : 'MINUS'}
                    </span>
                  </div>
                  <span className="font-mono-num text-sm font-extrabold">
                    {reconciliationDiff === 0
                      ? 'Rp 0'
                      : `${reconciliationDiff > 0 ? '+' : '-'}${formatRp(Math.abs(reconciliationDiff))}`}
                  </span>
                </div>
              )}

              <button
                type="submit"
                disabled={closingLoading || actualCashVal === null}
                className="tactile-press flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[2px] border border-[#1C1917] bg-[#1C1917] py-2.5 text-sm font-bold text-white hover:bg-[#44403C] disabled:opacity-45"
              >
                {closingLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Menutup shift...</span>
                  </>
                ) : (
                  <>
                    <StopCircle className="h-4 w-4" aria-hidden="true" />
                    <span>Konfirmasi & Tutup Shift</span>
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      )}

      <div className="rounded-[2px] border border-[#1C1917] bg-white p-5">
        <h2 className="mb-3 text-sm font-extrabold text-[#1C1917]">Riwayat Shift Terakhir</h2>
        {recentShifts.length === 0 ? (
          <p className="border border-dashed border-[#78716C] bg-[#FAF8F4] px-4 py-6 text-center text-xs text-[#57534E]">
            Belum ada riwayat shift. Buka shift pertama untuk mulai mencatat arus laci.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-[2px] border border-[#1C1917]">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#1C1917] bg-[#F5F2EB] text-[#1C1917]">
                <tr>
                  <th className="px-3.5 py-2.5 font-bold">Kasir</th>
                  <th className="px-3.5 py-2.5 font-bold">Buka</th>
                  <th className="px-3.5 py-2.5 font-bold">Tutup</th>
                  <th className="px-3.5 py-2.5 text-right font-bold">Modal Awal</th>
                  <th className="px-3.5 py-2.5 text-right font-bold">Fisik Akhir</th>
                  <th className="px-3.5 py-2.5 text-center font-bold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#CFC7B8]">
                {recentShifts.map((s) => (
                  <tr key={s.id} className="hover:bg-[#FAF8F4]">
                    <td className="px-3.5 py-2.5 font-bold text-[#1C1917]">{s.cashier_name}</td>
                    <td className="font-mono-num whitespace-nowrap px-3.5 py-2.5 text-[#57534E]">
                      {formatDateTime(s.opened_at)}
                    </td>
                    <td className="font-mono-num whitespace-nowrap px-3.5 py-2.5 text-[#57534E]">
                      {s.closed_at ? formatDateTime(s.closed_at) : '-'}
                    </td>
                    <td className="font-mono-num whitespace-nowrap px-3.5 py-2.5 text-right text-[#1C1917]">
                      {formatRp(s.opening_cash)}
                    </td>
                    <td className="font-mono-num whitespace-nowrap px-3.5 py-2.5 text-right font-bold text-[#1C1917]">
                      {s.closing_cash_actual != null ? formatRp(s.closing_cash_actual) : '-'}
                    </td>
                    <td className="px-3.5 py-2.5 text-center">
                      <span
                        className={`inline-block rounded-[2px] border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                          s.status === 'open'
                            ? 'border-[#166534] bg-[#E8F2EC] text-[#166534]'
                            : 'border-[#57534E] bg-[#EAE4D7] text-[#1C1917]'
                        }`}
                      >
                        {s.status === 'open' ? 'Aktif' : 'Ditutup'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
