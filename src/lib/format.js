/**
 * Format integer amount to Indonesian Rupiah string without decimals.
 */
export function formatRp(amount) {
  const num = Number(amount) || 0;
  return 'Rp ' + new Intl.NumberFormat('id-ID').format(Math.round(num));
}

/**
 * Format ISO timestamp to concise Indonesian date + time (e.g., 17 Des 2026, 14:30).
 */
export function formatDateTime(iso) {
  if (!iso) return '-';
  const d = new Date(iso);
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
}

/**
 * Format ISO timestamp to HH:mm.
 */
export function formatTime(iso) {
  if (!iso) return '-';
  const d = new Date(iso);
  return new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
}

/**
 * Format YYYY-MM-DD in local time.
 */
export function toLocalDateKey(dateInput = new Date()) {
  const d = new Date(dateInput);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * Format human-readable Indonesian date.
 */
export function formatDateLong(dateKey) {
  if (!dateKey) return '-';
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(dt);
}

/**
 * Generate compact sequential-style receipt number: MBK-YYYYMMDD-XXXX.
 */
export function generateReceiptNo() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `MBK-${y}${m}${d}-${rand}`;
}

/**
 * Build WhatsApp-ready text for a single digital receipt.
 */
export function buildReceiptWA(tx) {
  const lines = [
    '*KOPI MBAHKUNG*',
    `No: ${tx.receipt_no}`,
    `Waktu: ${formatDateTime(tx.created_at)}`,
    `Pelanggan: ${tx.customer_name || 'Tamu'} (${tx.order_type})`,
    '--------------------------------',
  ];

  for (const item of tx.items || []) {
    const variantParts = [];
    if (item.temp) variantParts.push(item.temp);
    if (item.sugar) variantParts.push(item.sugar);
    const variantStr = variantParts.length > 0 ? ` (${variantParts.join(', ')})` : '';
    lines.push(`${item.qty}x ${item.name}${variantStr} = ${formatRp(item.unit_price * item.qty)}`);
    if (item.note) {
      lines.push(`   Catatan: ${item.note}`);
    }
  }

  lines.push('--------------------------------');
  lines.push(`*TOTAL: ${formatRp(tx.total_amount)}*`);
  lines.push(`Bayar: ${tx.payment_method}`);
  if (tx.payment_method === 'Tunai') {
    lines.push(`Diterima: ${formatRp(tx.cash_received)}`);
    lines.push(`Kembali: ${formatRp(tx.cash_change)}`);
  }
  lines.push('Terima kasih sudah mampir di Kopi MbahKung.');
  return lines.join('\n');
}

/**
 * Build WhatsApp-ready daily/shift summary report.
 */
export function buildRekapWA({
  periodLabel,
  totalOmzet,
  tunaiSales,
  qrisSales,
  totalPettyCash,
  txCount,
  topMenus,
  activeShift,
}) {
  const lines = [
    '*REKAP KOPI MBAHKUNG*',
    `Periode: ${periodLabel}`,
    `Total Transaksi: ${txCount} struk`,
    '--------------------------------',
    `Total Omzet: *${formatRp(totalOmzet)}*`,
    `- Tunai: ${formatRp(tunaiSales)}`,
    `- QRIS: ${formatRp(qrisSales)}`,
    `Kas Keluar (Petty Cash): ${formatRp(totalPettyCash)}`,
  ];

  if (activeShift) {
    const expected = (activeShift.opening_cash || 0) + tunaiSales - totalPettyCash;
    lines.push('--------------------------------');
    lines.push(`Kasir: ${activeShift.cashier_name} (${activeShift.status === 'open' ? 'Shift Aktif' : 'Ditutup'})`);
    lines.push(`Modal Awal Laci: ${formatRp(activeShift.opening_cash)}`);
    lines.push(`Saldo Laci Seharusnya: ${formatRp(expected)}`);
    if (activeShift.status === 'closed' && activeShift.closing_cash_actual != null) {
      const diff = activeShift.closing_cash_actual - expected;
      const statusLabel = diff === 0 ? 'PAS' : diff > 0 ? `LEBIH ${formatRp(diff)}` : `MINUS ${formatRp(Math.abs(diff))}`;
      lines.push(`Uang Fisik Aktual: ${formatRp(activeShift.closing_cash_actual)} (${statusLabel})`);
    }
  }

  if (topMenus && topMenus.length > 0) {
    lines.push('--------------------------------');
    lines.push('*Menu Terlaris:*');
    topMenus.slice(0, 5).forEach((m, idx) => {
      lines.push(`${idx + 1}. ${m.name} (${m.qty} cup) - ${formatRp(m.revenue)}`);
    });
  }

  return lines.join('\n');
}
