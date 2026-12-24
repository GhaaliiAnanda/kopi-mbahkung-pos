import { useMemo, useState } from 'react';
import {
  RefreshCw,
  FileSpreadsheet,
  Copy,
  Check,
  TrendingUp,
  Banknote,
  QrCode,
  ArrowDownCircle,
  Loader2,
} from 'lucide-react';
import {
  buildRekapWA,
  formatDateLong,
  formatDateTime,
  formatRp,
  toLocalDateKey,
} from '../lib/format';
import { exportRekapExcel } from '../lib/exportExcel';

export default function RekapTab({
  transactions,
  pettyCash,
  activeShift,
  recentShifts,
  refreshing,
  onRefresh,
  onSelectTransaction,
  showToast,
}) {
  const [filterMode, setFilterMode] = useState('date'); // 'date' | 'active_shift'
  const [selectedDate, setSelectedDate] = useState(() => toLocalDateKey());
  const [copiedWA, setCopiedWA] = useState(false);
  const [exporting, setExporting] = useState(false);

  const effectiveFilterMode =
    filterMode === 'active_shift' && activeShift ? 'active_shift' : 'date';

  const filteredData = useMemo(() => {
    if (effectiveFilterMode === 'active_shift' && activeShift) {
      return {
        txs: transactions.filter((t) => t.shift_id === activeShift.id),
        pcs: pettyCash.filter((p) => p.shift_id === activeShift.id),
        shiftForReport: activeShift,
        periodLabel: `Shift ${activeShift.cashier_name} (${formatDateTime(activeShift.opened_at)})`,
      };
    }

    const txs = transactions.filter((t) => toLocalDateKey(t.created_at) === selectedDate);
    const pcs = pettyCash.filter((p) => toLocalDateKey(p.created_at) === selectedDate);
    const matchingShift =
      recentShifts.find((s) => toLocalDateKey(s.opened_at) === selectedDate) || null;

    return {
      txs,
      pcs,
      shiftForReport: matchingShift,
      periodLabel: formatDateLong(selectedDate),
    };
  }, [effectiveFilterMode, selectedDate, transactions, pettyCash, activeShift, recentShifts]);

  const metrics = useMemo(() => {
    const tunaiSales = filteredData.txs
      .filter((t) => t.payment_method === 'Tunai')
      .reduce((s, t) => s + (Number(t.total_amount) || 0), 0);
    const qrisSales = filteredData.txs
      .filter((t) => t.payment_method === 'QRIS')
      .reduce((s, t) => s + (Number(t.total_amount) || 0), 0);
    const totalPettyCash = filteredData.pcs.reduce((s, p) => s + (Number(p.amount) || 0), 0);

    return {
      totalOmzet: tunaiSales + qrisSales,
      tunaiSales,
      qrisSales,
      totalPettyCash,
    };
  }, [filteredData]);

  const topMenus = useMemo(() => {
    const map = new Map();
    for (const tx of filteredData.txs) {
      for (const item of tx.items || []) {
        const key = item.menu_id || item.name;
        const prev = map.get(key) || {
          menu_id: key,
          name: item.name,
          category: item.category || '-',
          qty: 0,
          revenue: 0,
        };
        prev.qty += Number(item.qty) || 0;
        prev.revenue += (Number(item.unit_price) || 0) * (Number(item.qty) || 0);
        map.set(key, prev);
      }
    }
    return Array.from(map.values()).sort((a, b) => b.qty - a.qty || b.revenue - a.revenue);
  }, [filteredData.txs]);

  async function handleCopyRekapWA() {
    const text = buildRekapWA({
      periodLabel: filteredData.periodLabel,
      totalOmzet: metrics.totalOmzet,
      tunaiSales: metrics.tunaiSales,
      qrisSales: metrics.qrisSales,
      totalPettyCash: metrics.totalPettyCash,
      txCount: filteredData.txs.length,
      topMenus,
      activeShift: filteredData.shiftForReport,
    });
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopiedWA(true);
    setTimeout(() => setCopiedWA(false), 2000);
    showToast('Rekap teks WA disalin ke clipboard.');
  }

  async function handleExportExcel() {
    setExporting(true);
    try {
      const safeDate = effectiveFilterMode === 'active_shift' ? toLocalDateKey() : selectedDate;
      await exportRekapExcel({
        periodLabel: filteredData.periodLabel,
        transactions: filteredData.txs,
        pettyCash: filteredData.pcs,
        topMenus,
        shift: filteredData.shiftForReport,
        fileName: `Rekap_Kopi_MbahKung_${safeDate}.xlsx`,
      });
      showToast('File Excel 4 tab berhasil diunduh.');
    } catch (err) {
      console.error(err);
      showToast('Gagal mengekspor file Excel.', 'error');
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[2px] border border-[#1C1917] bg-white p-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <div
            role="group"
            aria-label="Filter periode laporan"
            className="flex overflow-hidden rounded-[2px] border border-[#1C1917] bg-[#FAF8F4] text-xs font-bold"
          >
            <button
              type="button"
              aria-pressed={effectiveFilterMode === 'date'}
              onClick={() => setFilterMode('date')}
              className={`min-h-[44px] px-3.5 ${
                effectiveFilterMode === 'date'
                  ? 'bg-[#1C1917] text-white'
                  : 'bg-white text-[#1C1917] hover:bg-[#F5F2EB]'
              }`}
            >
              Per Tanggal
            </button>
            <button
              type="button"
              disabled={!activeShift}
              aria-pressed={effectiveFilterMode === 'active_shift'}
              onClick={() => setFilterMode('active_shift')}
              className={`min-h-[44px] border-l border-[#1C1917] px-3.5 disabled:opacity-45 ${
                effectiveFilterMode === 'active_shift'
                  ? 'bg-[#1C1917] text-white'
                  : 'bg-white text-[#1C1917] hover:bg-[#F5F2EB]'
              }`}
            >
              Shift Aktif
            </button>
          </div>

          {effectiveFilterMode === 'date' && (
            <div>
              <label htmlFor="rekap-date" className="sr-only">
                Pilih tanggal laporan
              </label>
              <input
                id="rekap-date"
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="font-mono-num min-h-[44px] rounded-[2px] border border-[#78716C] bg-[#FAF8F4] px-3 py-1.5 text-xs font-bold text-[#1C1917] focus:border-[#92400E] focus:bg-white"
              />
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onRefresh}
            disabled={refreshing}
            className="tactile-press flex min-h-[44px] items-center gap-1.5 rounded-[2px] border border-[#78716C] bg-white px-3.5 text-xs font-bold text-[#1C1917] hover:border-[#1C1917] hover:bg-[#F5F2EB]"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin text-[#92400E]' : ''}`}
              aria-hidden="true"
            />
            <span>Refresh Data</span>
          </button>

          <button
            type="button"
            onClick={handleCopyRekapWA}
            className="tactile-press flex min-h-[44px] items-center gap-1.5 rounded-[2px] border border-[#92400E] bg-[#F8EEE6] px-3.5 text-xs font-bold text-[#92400E] hover:bg-[#F4E5DA]"
          >
            {copiedWA ? (
              <Check className="h-3.5 w-3.5 text-[#166534]" aria-hidden="true" />
            ) : (
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span className={copiedWA ? 'text-[#166534]' : ''}>
              {copiedWA ? 'Tersalin' : 'Salin Rekap WA'}
            </span>
          </button>

          <button
            type="button"
            onClick={handleExportExcel}
            disabled={exporting}
            className="tactile-press flex min-h-[44px] items-center gap-1.5 rounded-[2px] border border-[#1C1917] bg-[#15803D] px-4 text-xs font-bold text-white hover:bg-[#166534] disabled:opacity-50"
          >
            {exporting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>Export Excel (.xlsx)</span>
          </button>
        </div>
      </div>

      {/* Ringkasan angka dalam satu pita buku besar bergaris tegas */}
      <div className="grid grid-cols-1 rounded-[2px] border-2 border-[#1C1917] bg-white sm:grid-cols-2 lg:grid-cols-4">
        <div className="border-b border-[#1C1917] bg-[#FAF8F4] p-4 sm:border-r lg:border-b-0">
          <div className="flex items-center justify-between text-xs font-bold text-[#57534E]">
            <span>Total Omzet</span>
            <TrendingUp className="h-4 w-4 text-[#92400E]" aria-hidden="true" />
          </div>
          <div className="font-mono-num mt-2 text-2xl font-extrabold text-[#1C1917]">
            {formatRp(metrics.totalOmzet)}
          </div>
          <div className="mt-1 text-[11px] font-medium text-[#57534E]">
            {filteredData.txs.length} transaksi tercatat
          </div>
        </div>

        <div className="border-b border-[#1C1917] p-4 lg:border-b-0 lg:border-r">
          <div className="flex items-center justify-between text-xs font-bold text-[#57534E]">
            <span>Tunai Laci</span>
            <Banknote className="h-4 w-4 text-[#166534]" aria-hidden="true" />
          </div>
          <div className="font-mono-num mt-2 text-xl font-extrabold text-[#166534]">
            {formatRp(metrics.tunaiSales)}
          </div>
          <div className="mt-1 text-[11px] font-medium text-[#57534E]">
            Penjualan tunai masuk laci
          </div>
        </div>

        <div className="border-b border-[#1C1917] p-4 sm:border-b-0 sm:border-r">
          <div className="flex items-center justify-between text-xs font-bold text-[#57534E]">
            <span>Non-Tunai QRIS</span>
            <QrCode className="h-4 w-4 text-[#1C1917]" aria-hidden="true" />
          </div>
          <div className="font-mono-num mt-2 text-xl font-extrabold text-[#1C1917]">
            {formatRp(metrics.qrisSales)}
          </div>
          <div className="mt-1 text-[11px] font-medium text-[#57534E]">
            Terpisah dari laci tunai
          </div>
        </div>

        <div className="p-4">
          <div className="flex items-center justify-between text-xs font-bold text-[#57534E]">
            <span>Total Kas Keluar</span>
            <ArrowDownCircle className="h-4 w-4 text-[#991B1B]" aria-hidden="true" />
          </div>
          <div className="font-mono-num mt-2 text-xl font-extrabold text-[#991B1B]">
            {formatRp(metrics.totalPettyCash)}
          </div>
          <div className="mt-1 text-[11px] font-medium text-[#57534E]">
            {filteredData.pcs.length} catatan petty cash
          </div>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="rounded-[2px] border border-[#1C1917] bg-white p-5 lg:col-span-2">
          <div className="mb-3">
            <h2 className="text-sm font-extrabold text-[#1C1917]">Log Transaksi</h2>
            <p className="text-xs text-[#57534E]">
              Klik baris atau nomor struk untuk melihat dan menyalin ulang struk digital
            </p>
          </div>

          {filteredData.txs.length === 0 ? (
            <div className="rounded-[2px] border border-dashed border-[#78716C] bg-[#FAF8F4] px-4 py-12 text-center text-xs text-[#57534E]">
              Belum ada transaksi pada periode ini. Pilih tanggal lain atau klik Refresh Data.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-[2px] border border-[#1C1917]">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#1C1917] bg-[#F5F2EB] text-[#1C1917]">
                  <tr>
                    <th className="px-3.5 py-2.5 font-bold">No. Struk</th>
                    <th className="px-3.5 py-2.5 font-bold">Waktu</th>
                    <th className="px-3.5 py-2.5 font-bold">Pelanggan</th>
                    <th className="px-3.5 py-2.5 font-bold">Metode</th>
                    <th className="px-3.5 py-2.5 text-right font-bold">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#CFC7B8]">
                  {filteredData.txs.map((tx) => (
                    <tr
                      key={tx.id}
                      onClick={() => onSelectTransaction(tx)}
                      className="cursor-pointer transition-colors hover:bg-[#FAF8F4]"
                    >
                      <td className="px-3.5 py-2">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectTransaction(tx);
                          }}
                          aria-label={`Buka struk ${tx.receipt_no}`}
                          className="font-mono-num min-h-[36px] text-left font-bold text-[#92400E] underline-offset-2 hover:underline"
                        >
                          {tx.receipt_no}
                        </button>
                      </td>
                      <td className="font-mono-num whitespace-nowrap px-3.5 py-2.5 text-[#57534E]">
                        {formatDateTime(tx.created_at)}
                      </td>
                      <td className="px-3.5 py-2.5">
                        <span className="font-semibold text-[#1C1917]">
                          {tx.customer_name || 'Tamu'}
                        </span>
                        <span className="ml-1.5 text-[11px] text-[#57534E]">
                          ({tx.order_type})
                        </span>
                      </td>
                      <td className="px-3.5 py-2.5">
                        <span
                          className={`inline-block rounded-[2px] border px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                            tx.payment_method === 'Tunai'
                              ? 'border-[#166534] bg-[#E8F2EC] text-[#166534]'
                              : 'border-[#57534E] bg-[#EAE4D7] text-[#1C1917]'
                          }`}
                        >
                          {tx.payment_method}
                        </span>
                      </td>
                      <td className="font-mono-num whitespace-nowrap px-3.5 py-2.5 text-right font-bold text-[#1C1917]">
                        {formatRp(tx.total_amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="rounded-[2px] border border-[#1C1917] bg-white p-5">
          <h2 className="mb-1 text-sm font-extrabold text-[#1C1917]">Menu Terlaris</h2>
          <p className="mb-3 border-b border-[#1C1917] pb-3 text-xs text-[#57534E]">
            Urutan jumlah terjual terbanyak
          </p>

          {topMenus.length === 0 ? (
            <div className="rounded-[2px] border border-dashed border-[#78716C] bg-[#FAF8F4] px-4 py-12 text-center text-xs text-[#57534E]">
              Belum ada menu terjual pada periode ini.
            </div>
          ) : (
            <ol className="divide-y divide-[#CFC7B8]">
              {topMenus.map((m, idx) => (
                <li key={m.menu_id} className="flex items-center justify-between gap-2 py-3">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="font-mono-num flex h-6 w-6 shrink-0 items-center justify-center rounded-[2px] border border-[#1C1917] bg-[#1C1917] text-[11px] font-bold text-white">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-xs font-bold text-[#1C1917]">{m.name}</div>
                      <div className="text-[11px] text-[#57534E]">{m.category}</div>
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <div className="font-mono-num text-xs font-bold text-[#92400E]">
                      {m.qty} cup
                    </div>
                    <div className="font-mono-num text-[11px] text-[#57534E]">
                      {formatRp(m.revenue)}
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>
    </div>
  );
}
