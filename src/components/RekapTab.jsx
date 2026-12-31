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
    <div className="space-y-4">
      <div className="ios-card flex flex-wrap items-center justify-between gap-3 p-3.5 sm:p-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <div
            role="group"
            aria-label="Filter periode laporan"
            className="ios-segmented flex text-[13px] font-semibold"
          >
            <button
              type="button"
              aria-pressed={effectiveFilterMode === 'date'}
              onClick={() => setFilterMode('date')}
              className={`min-h-[40px] px-3.5 ${
                effectiveFilterMode === 'date'
                  ? 'ios-segmented-active'
                  : 'rounded-[7px] text-[#5C5C62] hover:text-[#1C1C1E]'
              }`}
            >
              Per Tanggal
            </button>
            <button
              type="button"
              disabled={!activeShift}
              aria-pressed={effectiveFilterMode === 'active_shift'}
              onClick={() => setFilterMode('active_shift')}
              className={`min-h-[40px] px-3.5 disabled:opacity-45 ${
                effectiveFilterMode === 'active_shift'
                  ? 'ios-segmented-active'
                  : 'rounded-[7px] text-[#5C5C62] hover:text-[#1C1C1E]'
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
                className="font-mono-num min-h-[44px] rounded-[10px] border border-[#D1D1D6] bg-[#F7F7FA] px-3 py-1.5 text-[13px] font-medium text-[#1C1C1E] focus:border-[#92400E] focus:bg-white"
              />
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onRefresh}
            disabled={refreshing}
            className="tactile-press flex min-h-[44px] items-center gap-1.5 rounded-[10px] border border-[#D1D1D6] bg-white px-3.5 text-[13px] font-semibold text-[#1C1C1E] hover:bg-[#F2F2F7]"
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
            className="tactile-press flex min-h-[44px] items-center gap-1.5 rounded-[10px] border border-[#D9A782] bg-[#F8EEE6] px-3.5 text-[13px] font-semibold text-[#92400E] hover:bg-[#F4E5DA]"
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
            className="tactile-press flex min-h-[44px] items-center gap-1.5 rounded-[10px] bg-[#15803D] px-4 text-[13px] font-semibold text-white hover:bg-[#166534] disabled:opacity-50"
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

      {/* Ringkasan angka dalam satu kartu grouped dengan garis hairline */}
      <div className="ios-card grid grid-cols-1 overflow-hidden sm:grid-cols-2 lg:grid-cols-4">
        <div className="border-b border-[#E5E5EA] bg-[#FDF8F4] p-4 sm:border-r lg:border-b-0">
          <div className="flex items-center justify-between text-xs font-medium text-[#5C5C62]">
            <span>Total Omzet</span>
            <TrendingUp className="h-4 w-4 text-[#92400E]" aria-hidden="true" />
          </div>
          <div className="font-mono-num mt-1.5 text-[24px] font-bold tracking-tight text-[#1C1C1E]">
            {formatRp(metrics.totalOmzet)}
          </div>
          <div className="mt-1 text-xs text-[#5C5C62]">
            {filteredData.txs.length} transaksi tercatat
          </div>
        </div>

        <div className="border-b border-[#E5E5EA] p-4 lg:border-b-0 lg:border-r">
          <div className="flex items-center justify-between text-xs font-medium text-[#5C5C62]">
            <span>Tunai Laci</span>
            <Banknote className="h-4 w-4 text-[#166534]" aria-hidden="true" />
          </div>
          <div className="font-mono-num mt-1.5 text-[20px] font-bold tracking-tight text-[#166534]">
            {formatRp(metrics.tunaiSales)}
          </div>
          <div className="mt-1 text-xs text-[#5C5C62]">
            Penjualan tunai masuk laci
          </div>
        </div>

        <div className="border-b border-[#E5E5EA] p-4 sm:border-b-0 sm:border-r">
          <div className="flex items-center justify-between text-xs font-medium text-[#5C5C62]">
            <span>Non-Tunai QRIS</span>
            <QrCode className="h-4 w-4 text-[#1C1C1E]" aria-hidden="true" />
          </div>
          <div className="font-mono-num mt-1.5 text-[20px] font-bold tracking-tight text-[#1C1C1E]">
            {formatRp(metrics.qrisSales)}
          </div>
          <div className="mt-1 text-xs text-[#5C5C62]">
            Terpisah dari laci tunai
          </div>
        </div>

        <div className="p-4">
          <div className="flex items-center justify-between text-xs font-medium text-[#5C5C62]">
            <span>Total Kas Keluar</span>
            <ArrowDownCircle className="h-4 w-4 text-[#991B1B]" aria-hidden="true" />
          </div>
          <div className="font-mono-num mt-1.5 text-[20px] font-bold tracking-tight text-[#991B1B]">
            {formatRp(metrics.totalPettyCash)}
          </div>
          <div className="mt-1 text-xs text-[#5C5C62]">
            {filteredData.pcs.length} catatan petty cash
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="ios-card p-4 sm:p-5 lg:col-span-2">
          <div className="mb-3">
            <h2 className="text-[16px] font-semibold text-[#1C1C1E]">Log Transaksi</h2>
            <p className="text-xs text-[#5C5C62]">
              Ketuk baris atau nomor struk untuk melihat dan menyalin ulang struk digital
            </p>
          </div>

          {filteredData.txs.length === 0 ? (
            <div className="rounded-[12px] bg-[#F7F7FA] px-4 py-12 text-center text-xs text-[#5C5C62]">
              Belum ada transaksi pada periode ini. Pilih tanggal lain atau ketuk Refresh Data.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-[12px] border border-[#E5E5EA]">
              <table className="w-full text-left text-[13px]">
                <thead className="border-b border-[#E5E5EA] bg-[#F7F7FA] text-[#5C5C62]">
                  <tr>
                    <th className="px-3.5 py-2.5 text-xs font-semibold">No. Struk</th>
                    <th className="px-3.5 py-2.5 text-xs font-semibold">Waktu</th>
                    <th className="px-3.5 py-2.5 text-xs font-semibold">Pelanggan</th>
                    <th className="px-3.5 py-2.5 text-xs font-semibold">Metode</th>
                    <th className="px-3.5 py-2.5 text-right text-xs font-semibold">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E5EA]">
                  {filteredData.txs.map((tx) => (
                    <tr
                      key={tx.id}
                      onClick={() => onSelectTransaction(tx)}
                      className="cursor-pointer transition-colors hover:bg-[#F7F7FA]"
                    >
                      <td className="px-3.5 py-2">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectTransaction(tx);
                          }}
                          aria-label={`Buka struk ${tx.receipt_no}`}
                          className="font-mono-num min-h-[38px] text-left font-semibold text-[#92400E] hover:underline"
                        >
                          {tx.receipt_no}
                        </button>
                      </td>
                      <td className="font-mono-num whitespace-nowrap px-3.5 py-2.5 text-xs text-[#5C5C62]">
                        {formatDateTime(tx.created_at)}
                      </td>
                      <td className="px-3.5 py-2.5">
                        <span className="font-medium text-[#1C1C1E]">
                          {tx.customer_name || 'Tamu'}
                        </span>
                        <span className="ml-1.5 text-xs text-[#5C5C62]">
                          ({tx.order_type})
                        </span>
                      </td>
                      <td className="px-3.5 py-2.5">
                        <span
                          className={`inline-block rounded-[6px] px-2 py-0.5 text-[11px] font-semibold ${
                            tx.payment_method === 'Tunai'
                              ? 'bg-[#E8F5EC] text-[#166534]'
                              : 'bg-[#E5E5EA] text-[#1C1C1E]'
                          }`}
                        >
                          {tx.payment_method}
                        </span>
                      </td>
                      <td className="font-mono-num whitespace-nowrap px-3.5 py-2.5 text-right font-semibold text-[#1C1C1E]">
                        {formatRp(tx.total_amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="ios-card p-4 sm:p-5">
          <h2 className="mb-1 text-[16px] font-semibold text-[#1C1C1E]">Menu Terlaris</h2>
          <p className="mb-3 border-b border-[#E5E5EA] pb-3 text-xs text-[#5C5C62]">
            Urutan jumlah terjual terbanyak
          </p>

          {topMenus.length === 0 ? (
            <div className="rounded-[12px] bg-[#F7F7FA] px-4 py-12 text-center text-xs text-[#5C5C62]">
              Belum ada menu terjual pada periode ini.
            </div>
          ) : (
            <ol className="divide-y divide-[#E5E5EA]">
              {topMenus.map((m, idx) => (
                <li key={m.menu_id} className="flex items-center justify-between gap-2.5 py-3">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="font-mono-num flex h-6 w-6 shrink-0 items-center justify-center rounded-[7px] bg-[#F2F2F7] text-xs font-semibold text-[#1C1C1E]">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-[14px] font-semibold text-[#1C1C1E]">{m.name}</div>
                      <div className="text-xs text-[#5C5C62]">{m.category}</div>
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <div className="font-mono-num text-[13px] font-semibold text-[#92400E]">
                      {m.qty} cup
                    </div>
                    <div className="font-mono-num text-xs text-[#5C5C62]">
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
