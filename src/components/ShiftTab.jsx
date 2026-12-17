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
    try {
      const { error } = await supabase.from('petty_cash').delete().eq('id', id);
      if (error) throw error;
      showToast('Catatan kas keluar dihapus.');
      await onRefresh();
    } catch (err) {
      console.error(err);
      showToast('Gagal menghapus catatan kas keluar.', 'error');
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
        /* Form Buka Shift */
        <div className="mx-auto max-w-lg rounded-xl border border-[#E4DFD5] bg-white p-6">
          <div className="flex items-center gap-3 border-b border-[#E4DFD5] pb-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#B45309]/10 text-[#B45309]">
              <PlayCircle className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#1C1917]">Buka Shift Kasir</h2>
              <p className="text-xs text-[#1C1917]/60">
                Catat kasir bertugas dan modal awal uang tunai di laci
              </p>
            </div>
          </div>

          <form onSubmit={handleOpenShift} className="mt-5 space-y-4">
            <div>
              <label htmlFor="cashier-name" className="mb-1.5 block text-xs font-semibold text-[#1C1917]/80">
                Nama Kasir
              </label>
              <input
                id="cashier-name"
                type="text"
                value={cashierName}
                onChange={(e) => setCashierName(e.target.value)}
                placeholder="Contoh: Budi / Shift Pagi"
                className="w-full rounded-lg border border-[#E4DFD5] bg-[#F5F2EB]/40 px-3.5 py-2.5 text-sm text-[#1C1917] focus:border-[#B45309] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="opening-cash" className="mb-1.5 block text-xs font-semibold text-[#1C1917]/80">
                Modal Awal Laci (Rp)
              </label>
              <input
                id="opening-cash"
                type="text"
                inputMode="numeric"
                value={openingCash}
                onChange={(e) => setOpeningCash(e.target.value.replace(/\D/g, ''))}
                className="font-mono-num w-full rounded-lg border border-[#E4DFD5] bg-[#F5F2EB]/40 px-3.5 py-2.5 text-base font-bold text-[#1C1917] focus:border-[#B45309] focus:bg-white focus:outline-none"
              />
              <p className="mt-1 text-[11px] text-[#1C1917]/55">
                Terbaca: <span className="font-mono-num font-semibold">{formatRp(openingCash)}</span>
              </p>
            </div>

            <button
              type="submit"
              disabled={openingLoading}
              className="tactile-press flex w-full items-center justify-center gap-2 rounded-lg bg-[#B45309] py-3 text-sm font-semibold text-white hover:bg-[#92400E] disabled:opacity-50"
            >
              {openingLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Membuka Shift...</span>
                </>
              ) : (
                <>
                  <PlayCircle className="h-4 w-4" />
                  <span>Mulai Shift Sekarang</span>
                </>
              )}
            </button>
          </form>
        </div>
      ) : (
        /* Active Shift Controls */
        <div className="grid gap-5 lg:grid-cols-2">
          {/* Left: Petty Cash */}
          <div className="rounded-xl border border-[#E4DFD5] bg-white p-5">
            <div className="flex items-center justify-between border-b border-[#E4DFD5] pb-3.5">
              <div className="flex items-center gap-2.5">
                <ArrowDownCircle className="h-5 w-5 text-[#B45309]" />
                <div>
                  <h3 className="text-sm font-bold text-[#1C1917]">Kas Keluar (Petty Cash)</h3>
                  <p className="text-xs text-[#1C1917]/60">
                    Pengeluaran tunai dari laci (es batu, galon, susu, dll.)
                  </p>
                </div>
              </div>
              <span className="font-mono-num rounded-md bg-[#F5F2EB] px-2.5 py-1 text-xs font-bold text-[#1C1917]">
                {formatRp(shiftStats.pettyTotal)}
              </span>
            </div>

            <form onSubmit={handleAddPettyCash} className="mt-4 flex flex-col gap-2.5 sm:flex-row">
              <input
                type="text"
                value={pcDesc}
                onChange={(e) => setPcDesc(e.target.value)}
                placeholder="Keterangan (mis. Es batu 2 bal)"
                className="flex-1 rounded-lg border border-[#E4DFD5] bg-[#F5F2EB]/40 px-3 py-2 text-sm text-[#1C1917] focus:border-[#B45309] focus:bg-white focus:outline-none"
              />
              <input
                type="text"
                inputMode="numeric"
                value={pcAmount}
                onChange={(e) => setPcAmount(e.target.value.replace(/\D/g, ''))}
                placeholder="Nominal Rp"
                className="font-mono-num w-full rounded-lg border border-[#E4DFD5] bg-[#F5F2EB]/40 px-3 py-2 text-sm font-semibold text-[#1C1917] focus:border-[#B45309] focus:bg-white focus:outline-none sm:w-32"
              />
              <button
                type="submit"
                disabled={pcLoading}
                className="tactile-press flex items-center justify-center gap-1.5 rounded-lg bg-[#1C1917] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1C1917]/90 disabled:opacity-50"
              >
                {pcLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <PlusCircle className="h-4 w-4" />}
                <span>Catat</span>
              </button>
            </form>

            <div className="mt-4 overflow-hidden rounded-lg border border-[#E4DFD5]">
              {shiftStats.shiftPetty.length === 0 ? (
                <div className="py-8 text-center text-xs text-[#1C1917]/50">
                  Belum ada kas keluar pada shift ini.
                </div>
              ) : (
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#F5F2EB] text-[#1C1917]/70">
                    <tr>
                      <th className="px-3 py-2 font-semibold">Waktu</th>
                      <th className="px-3 py-2 font-semibold">Keterangan</th>
                      <th className="px-3 py-2 text-right font-semibold">Nominal</th>
                      <th className="w-9 px-2 py-2"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E4DFD5]">
                    {shiftStats.shiftPetty.map((p) => (
                      <tr key={p.id} className="hover:bg-[#FAF8F4]">
                        <td className="font-mono-num whitespace-nowrap px-3 py-2.5 text-[#1C1917]/60">
                          {formatDateTime(p.created_at)}
                        </td>
                        <td className="px-3 py-2.5 font-medium text-[#1C1917]">{p.description}</td>
                        <td className="font-mono-num whitespace-nowrap px-3 py-2.5 text-right font-semibold text-[#1C1917]">
                          {formatRp(p.amount)}
                        </td>
                        <td className="px-2 py-2.5 text-right">
                          <button
                            type="button"
                            onClick={() => handleDeletePettyCash(p.id)}
                            className="rounded p-1 text-[#1C1917]/40 hover:bg-red-50 hover:text-red-600"
                            title="Hapus"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>

          {/* Right: Rekonsiliasi Tutup Shift */}
          <div className="rounded-xl border border-[#E4DFD5] bg-white p-5">
            <div className="flex items-center justify-between border-b border-[#E4DFD5] pb-3.5">
              <div className="flex items-center gap-2.5">
                <Wallet className="h-5 w-5 text-[#15803D]" />
                <div>
                  <h3 className="text-sm font-bold text-[#1C1917]">
                    Rekonsiliasi & Tutup Shift
                  </h3>
                  <p className="text-xs text-[#1C1917]/60">
                    Kasir: <span className="font-semibold text-[#1C1917]">{activeShift.cashier_name}</span> • Buka {formatDateTime(activeShift.opened_at)}
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-[#15803D]/10 px-2.5 py-0.5 text-[11px] font-bold text-[#15803D]">
                SHIFT AKTIF
              </span>
            </div>

            <div className="mt-4 space-y-2.5 rounded-lg border border-[#E4DFD5] bg-[#FAF8F4] p-4 text-sm">
              <div className="flex justify-between">
                <span className="text-[#1C1917]/70">Modal Awal Laci</span>
                <span className="font-mono-num font-semibold">{formatRp(activeShift.opening_cash)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#1C1917]/70">(+) Penjualan Tunai</span>
                <span className="font-mono-num font-semibold text-[#15803D]">
                  + {formatRp(shiftStats.tunaiSales)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#1C1917]/70">(-) Total Kas Keluar</span>
                <span className="font-mono-num font-semibold text-red-700">
                  - {formatRp(shiftStats.pettyTotal)}
                </span>
              </div>
              <div className="flex justify-between border-t border-dashed border-[#D6CFC2] pt-2.5 text-base font-bold">
                <span>Saldo Laci Seharusnya</span>
                <span className="font-mono-num text-[#1C1917]">
                  {formatRp(shiftStats.expectedDrawer)}
                </span>
              </div>
              <div className="flex justify-between border-t border-[#E4DFD5] pt-2 text-xs text-[#1C1917]/60">
                <span>Penjualan QRIS (Terpisah dari laci tunai)</span>
                <span className="font-mono-num font-semibold">{formatRp(shiftStats.qrisSales)}</span>
              </div>
            </div>

            <form onSubmit={handleCloseShift} className="mt-4 space-y-3.5">
              <div>
                <label htmlFor="actual-cash" className="mb-1.5 block text-xs font-semibold text-[#1C1917]/80">
                  Uang Fisik Aktual di Laci (Rp)
                </label>
                <input
                  id="actual-cash"
                  type="text"
                  inputMode="numeric"
                  value={actualCashInput}
                  onChange={(e) => setActualCashInput(e.target.value.replace(/\D/g, ''))}
                  placeholder="Hitung uang tunai di laci lalu masukkan angka..."
                  className="font-mono-num w-full rounded-lg border border-[#E4DFD5] bg-white px-3.5 py-2.5 text-base font-bold text-[#1C1917] focus:border-[#B45309] focus:outline-none"
                />
              </div>

              {reconciliationDiff !== null && (
                <div
                  className={`flex items-center justify-between rounded-lg border px-4 py-3 ${
                    reconciliationDiff === 0
                      ? 'border-[#15803D]/30 bg-[#15803D]/10 text-[#15803D]'
                      : reconciliationDiff > 0
                        ? 'border-amber-300 bg-amber-50 text-amber-900'
                        : 'border-red-300 bg-red-50 text-red-800'
                  }`}
                >
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider">
                    {reconciliationDiff === 0 ? (
                      <CheckCircle2 className="h-4 w-4" />
                    ) : (
                      <AlertCircle className="h-4 w-4" />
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
                  <span className="font-mono-num text-sm font-bold">
                    {reconciliationDiff === 0
                      ? 'Rp 0'
                      : `${reconciliationDiff > 0 ? '+' : '-'}${formatRp(Math.abs(reconciliationDiff))}`}
                  </span>
                </div>
              )}

              <button
                type="submit"
                disabled={closingLoading || actualCashVal === null}
                className="tactile-press flex w-full items-center justify-center gap-2 rounded-lg bg-[#1C1917] py-3 text-sm font-semibold text-white hover:bg-[#1C1917]/90 disabled:cursor-not-allowed disabled:opacity-45"
              >
                {closingLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Menutup Shift...</span>
                  </>
                ) : (
                  <>
                    <StopCircle className="h-4 w-4" />
                    <span>Konfirmasi & Tutup Shift</span>
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Riwayat Shift Terakhir */}
      <div className="rounded-xl border border-[#E4DFD5] bg-white p-5">
        <h3 className="mb-3 text-sm font-bold text-[#1C1917]">Riwayat Shift Terakhir</h3>
        {recentShifts.length === 0 ? (
          <p className="text-xs text-[#1C1917]/50">Belum ada riwayat shift.</p>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-[#E4DFD5]">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F5F2EB] text-[#1C1917]/70">
                <tr>
                  <th className="px-3.5 py-2.5 font-semibold">Kasir</th>
                  <th className="px-3.5 py-2.5 font-semibold">Buka</th>
                  <th className="px-3.5 py-2.5 font-semibold">Tutup</th>
                  <th className="px-3.5 py-2.5 text-right font-semibold">Modal Awal</th>
                  <th className="px-3.5 py-2.5 text-right font-semibold">Fisik Akhir</th>
                  <th className="px-3.5 py-2.5 text-center font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4DFD5]">
                {recentShifts.map((s) => (
                  <tr key={s.id} className="hover:bg-[#FAF8F4]">
                    <td className="px-3.5 py-2.5 font-semibold text-[#1C1917]">{s.cashier_name}</td>
                    <td className="font-mono-num px-3.5 py-2.5 text-[#1C1917]/70">
                      {formatDateTime(s.opened_at)}
                    </td>
                    <td className="font-mono-num px-3.5 py-2.5 text-[#1C1917]/70">
                      {s.closed_at ? formatDateTime(s.closed_at) : '-'}
                    </td>
                    <td className="font-mono-num px-3.5 py-2.5 text-right">
                      {formatRp(s.opening_cash)}
                    </td>
                    <td className="font-mono-num px-3.5 py-2.5 text-right font-semibold">
                      {s.closing_cash_actual != null ? formatRp(s.closing_cash_actual) : '-'}
                    </td>
                    <td className="px-3.5 py-2.5 text-center">
                      <span
                        className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                          s.status === 'open'
                            ? 'bg-[#15803D]/10 text-[#15803D]'
                            : 'bg-[#E4DFD5] text-[#1C1917]/75'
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
