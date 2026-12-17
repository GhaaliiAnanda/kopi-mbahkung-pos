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

  const filteredData = useMemo(() => {
    if (filterMode === 'active_shift' && activeShift) {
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
  }, [filterMode, selectedDate, transactions, pettyCash, activeShift, recentShifts]);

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
      const safeDate = filterMode === 'active_shift' ? toLocalDateKey() : selectedDate;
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
      {/* Toolbar: Filter + Refresh + Export */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E4DFD5] bg-white p-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex rounded-lg border border-[#E4DFD5] bg-[#F5F2EB] p-0.5 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setFilterMode('date')}
              className={`rounded-md px-3 py-1.5 ${
                filterMode === 'date' ? 'bg-white text-[#1C1917] shadow-2xs' : 'text-[#1C1917]/65'
              }`}
            >
              Per Tanggal
            </button>
            <button
              type="button"
              disabled={!activeShift}
              onClick={() => setFilterMode('active_shift')}
              className={`rounded-md px-3 py-1.5 disabled:opacity-40 ${
                filterMode === 'active_shift'
                  ? 'bg-white text-[#1C1917] shadow-2xs'
                  : 'text-[#1C1917]/65'
              }`}
            >
              Shift Aktif
            </button>
          </div>

          {filterMode === 'date' && (
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="font-mono-num rounded-lg border border-[#E4DFD5] bg-[#F5F2EB]/40 px-3 py-1.5 text-xs font-semibold text-[#1C1917] focus:border-[#B45309] focus:bg-white focus:outline-none"
            />
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onRefresh}
            disabled={refreshing}
            className="tactile-press flex items-center gap-1.5 rounded-lg border border-[#E4DFD5] bg-white px-3.5 py-2 text-xs font-semibold text-[#1C1917] hover:bg-[#F5F2EB]"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin text-[#B45309]' : ''}`} />
            <span>Refresh Data</span>
          </button>

          <button
            type="button"
            onClick={handleCopyRekapWA}
            className="tactile-press flex items-center gap-1.5 rounded-lg border border-[#B45309] bg-[#B45309]/10 px-3.5 py-2 text-xs font-semibold text-[#B45309] hover:bg-[#B45309]/15"
          >
            {copiedWA ? <Check className="h-3.5 w-3.5 text-[#15803D]" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copiedWA ? 'Tersalin!' : 'Salin Rekap WA'}</span>
          </button>

          <button
            type="button"
            onClick={handleExportExcel}
            disabled={exporting}
            className="tactile-press flex items-center gap-1.5 rounded-lg bg-[#15803D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#166534] disabled:opacity-50"
          >
            {exporting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <FileSpreadsheet className="h-3.5 w-3.5" />
            )}
            <span>Export Excel (.xlsx)</span>
          </button>
        </div>
      </div>

      {/* 4 Kartu Metrik */}
      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <div className="rounded-xl border border-[#E4DFD5] bg-white p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-[#1C1917]/60">
            <span>Total Omzet</span>
            <TrendingUp className="h-4 w-4 text-[#B45309]" />
          </div>
          <div className="font-mono-num mt-2 text-xl font-extrabold text-[#1C1917]">
            {formatRp(metrics.totalOmzet)}
          </div>
          <div className="mt-1 text-[11px] text-[#1C1917]/55">
            {filteredData.txs.length} transaksi tercatat
          </div>
        </div>

        <div className="rounded-xl border border-[#E4DFD5] bg-white p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-[#1C1917]/60">
            <span>Tunai Laci</span>
            <Banknote className="h-4 w-4 text-[#15803D]" />
          </div>
          <div className="font-mono-num mt-2 text-xl font-extrabold text-[#15803D]">
            {formatRp(metrics.tunaiSales)}
          </div>
          <div className="mt-1 text-[11px] text-[#1C1917]/55">Penjualan tunai masuk laci</div>
        </div>

        <div className="rounded-xl border border-[#E4DFD5] bg-white p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-[#1C1917]/60">
            <span>Non-Tunai QRIS</span>
            <QrCode className="h-4 w-4 text-[#1C1917]/70" />
          </div>
          <div className="font-mono-num mt-2 text-xl font-extrabold text-[#1C1917]">
            {formatRp(metrics.qrisSales)}
          </div>
          <div className="mt-1 text-[11px] text-[#1C1917]/55">Terpisah dari laci tunai</div>
        </div>

        <div className="rounded-xl border border-[#E4DFD5] bg-white p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-[#1C1917]/60">
            <span>Total Kas Keluar</span>
            <ArrowDownCircle className="h-4 w-4 text-red-600" />
          </div>
          <div className="font-mono-num mt-2 text-xl font-extrabold text-red-700">
            {formatRp(metrics.totalPettyCash)}
          </div>
          <div className="mt-1 text-[11px] text-[#1C1917]/55">
            {filteredData.pcs.length} catatan petty cash
          </div>
        </div>
      </div>

      {/* Log Transaksi + Menu Terlaris */}
      <div className="grid gap-5 lg:grid-cols-3">
        {/* Log Transaksi Harian */}
        <div className="rounded-xl border border-[#E4DFD5] bg-white p-5 lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-[#1C1917]">Log Transaksi</h3>
              <p className="text-xs text-[#1C1917]/55">
                Klik baris transaksi untuk melihat atau menyalin ulang struk digital
              </p>
            </div>
          </div>

          {filteredData.txs.length === 0 ? (
            <div className="rounded-lg border border-dashed border-[#E4DFD5] py-12 text-center text-xs text-[#1C1917]/50">
              Belum ada transaksi pada periode ini.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-[#E4DFD5]">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F5F2EB] text-[#1C1917]/70">
                  <tr>
                    <th className="px-3.5 py-2.5 font-semibold">No. Struk</th>
                    <th className="px-3.5 py-2.5 font-semibold">Waktu</th>
                    <th className="px-3.5 py-2.5 font-semibold">Pelanggan</th>
                    <th className="px-3.5 py-2.5 font-semibold">Metode</th>
                    <th className="px-3.5 py-2.5 text-right font-semibold">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4DFD5]">
                  {filteredData.txs.map((tx) => (
                    <tr
                      key={tx.id}
                      onClick={() => onSelectTransaction(tx)}
                      className="cursor-pointer transition-colors hover:bg-[#FAF8F4]"
                    >
                      <td className="font-mono-num px-3.5 py-2.5 font-semibold text-[#B45309]">
                        {tx.receipt_no}
                      </td>
                      <td className="font-mono-num whitespace-nowrap px-3.5 py-2.5 text-[#1C1917]/70">
                        {formatDateTime(tx.created_at)}
                      </td>
                      <td className="px-3.5 py-2.5">
                        <span className="font-medium text-[#1C1917]">
                          {tx.customer_name || 'Tamu'}
                        </span>
                        <span className="ml-1.5 text-[10px] text-[#1C1917]/50">
                          ({tx.order_type})
                        </span>
                      </td>
                      <td className="px-3.5 py-2.5">
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                            tx.payment_method === 'Tunai'
                              ? 'bg-[#15803D]/10 text-[#15803D]'
                              : 'bg-[#1C1917]/10 text-[#1C1917]'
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

        {/* Menu Terlaris */}
        <div className="rounded-xl border border-[#E4DFD5] bg-white p-5">
          <h3 className="mb-1 text-sm font-bold text-[#1C1917]">Menu Terlaris</h3>
          <p className="mb-3 text-xs text-[#1C1917]/55">Urutan penjualan terbanyak</p>

          {topMenus.length === 0 ? (
            <div className="rounded-lg border border-dashed border-[#E4DFD5] py-12 text-center text-xs text-[#1C1917]/50">
              Belum ada data menu terjual.
            </div>
          ) : (
            <div className="space-y-2.5">
              {topMenus.map((m, idx) => (
                <div
                  key={m.menu_id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-[#E4DFD5] bg-[#FAF8F4] px-3 py-2.5"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="font-mono-num flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#1C1917] text-[11px] font-bold text-white">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-xs font-bold text-[#1C1917]">{m.name}</div>
                      <div className="text-[11px] text-[#1C1917]/55">{m.category}</div>
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <div className="font-mono-num text-xs font-bold text-[#B45309]">
                      {m.qty} cup
                    </div>
                    <div className="font-mono-num text-[11px] text-[#1C1917]/65">
                      {formatRp(m.revenue)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
