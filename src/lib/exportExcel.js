import ExcelJS from 'exceljs';
import { formatDateTime } from './format';

const RP_FORMAT = '"Rp "#,##0';
const HEADER_FILL = {
  type: 'pattern',
  pattern: 'solid',
  fgColor: { argb: 'FF1C1917' },
};
const HEADER_FONT = {
  name: 'Calibri',
  size: 11,
  bold: true,
  color: { argb: 'FFFFFFFF' },
};
const TOTAL_FILL = {
  type: 'pattern',
  pattern: 'solid',
  fgColor: { argb: 'FFF5F2EB' },
};
const THIN_BORDER = {
  top: { style: 'thin', color: { argb: 'FFE4DFD5' } },
  left: { style: 'thin', color: { argb: 'FFE4DFD5' } },
  bottom: { style: 'thin', color: { argb: 'FFE4DFD5' } },
  right: { style: 'thin', color: { argb: 'FFE4DFD5' } },
};

function autoFitColumns(sheet, minWidth = 10, maxWidth = 48) {
  sheet.columns.forEach((column) => {
    let maxLen = minWidth;
    column.eachCell({ includeEmpty: false }, (cell) => {
      const val = cell.value;
      let text = '';
      if (val && typeof val === 'object') {
        if (val.formula !== undefined) {
          text = 'Rp 999.999.999';
        } else if (val.richText) {
          text = val.richText.map((r) => r.text).join('');
        }
      } else if (val !== null && val !== undefined) {
        text = String(val);
      }
      if (text.length + 3 > maxLen) {
        maxLen = text.length + 3;
      }
    });
    column.width = Math.min(Math.max(maxLen, minWidth), maxWidth);
  });
}

function styleHeaderRow(row) {
  row.height = 24;
  row.eachCell((cell) => {
    cell.fill = HEADER_FILL;
    cell.font = HEADER_FONT;
    cell.alignment = { vertical: 'middle', horizontal: 'left' };
    cell.border = THIN_BORDER;
  });
}

/**
 * Export 4-tab Excel workbook (.xlsx) for Kopi MbahKung POS.
 */
export async function exportRekapExcel({
  periodLabel,
  transactions = [],
  pettyCash = [],
  topMenus = [],
  shift = null,
  fileName = 'Rekap_Kopi_MbahKung.xlsx',
}) {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'Kopi MbahKung POS';
  wb.created = new Date();

  const tunaiTotal = transactions
    .filter((t) => t.payment_method === 'Tunai')
    .reduce((sum, t) => sum + (Number(t.total_amount) || 0), 0);
  const qrisTotal = transactions
    .filter((t) => t.payment_method === 'QRIS')
    .reduce((sum, t) => sum + (Number(t.total_amount) || 0), 0);
  const pettyTotal = pettyCash.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
  const openingCash = Number(shift?.opening_cash || 0);
  const closingActual = shift?.closing_cash_actual != null ? Number(shift.closing_cash_actual) : null;

  // =========================================================
  // SHEET 1: Ringkasan Shift
  // =========================================================
  const s1 = wb.addWorksheet('Ringkasan Shift');
  s1.addRow(['KOPI MBAHKUNG — LAPORAN REKAP & SHIFT']).font = {
    name: 'Calibri',
    size: 14,
    bold: true,
    color: { argb: 'FF1C1917' },
  };
  s1.addRow(['Periode', periodLabel]);
  s1.addRow(['Diekspor pada', formatDateTime(new Date().toISOString())]);
  s1.addRow(['Kasir / Shift', shift ? `${shift.cashier_name} (${shift.status === 'open' ? 'Aktif' : 'Ditutup'})` : 'Semua Data Terfilter']);
  s1.addRow(['Jumlah Transaksi', transactions.length]);
  s1.addRow([]);

  const s1Header = s1.addRow(['Keterangan Omzet & Pembayaran', 'Nominal']);
  styleHeaderRow(s1Header);
  s1Header.getCell(2).alignment = { vertical: 'middle', horizontal: 'right' };

  const rTunai = s1.addRow(['Penjualan Tunai (Masuk Laci)', transactions.length > 0 ? { formula: `SUMIF('Rincian Transaksi'!F2:F${transactions.length + 1},"Tunai",'Rincian Transaksi'!H2:H${transactions.length + 1})`, result: tunaiTotal } : 0]);
  const rQris = s1.addRow(['Penjualan Non-Tunai (QRIS)', transactions.length > 0 ? { formula: `SUMIF('Rincian Transaksi'!F2:F${transactions.length + 1},"QRIS",'Rincian Transaksi'!H2:H${transactions.length + 1})`, result: qrisTotal } : 0]);
  const rOmzet = s1.addRow([
    'Total Omzet Keseluruhan',
    { formula: `SUM(B${rTunai.number}:B${rQris.number})`, result: tunaiTotal + qrisTotal },
  ]);

  [rTunai, rQris, rOmzet].forEach((r, idx) => {
    r.eachCell((c) => {
      c.border = THIN_BORDER;
    });
    r.getCell(2).numFmt = RP_FORMAT;
    r.getCell(2).alignment = { horizontal: 'right' };
    if (idx === 2) {
      r.font = { bold: true };
      r.eachCell((c) => {
        c.fill = TOTAL_FILL;
      });
    }
  });

  s1.addRow([]);
  const s1ReconHeader = s1.addRow(['Rekonsiliasi Laci Tunai (Terpisah dari QRIS)', 'Nominal']);
  styleHeaderRow(s1ReconHeader);
  s1ReconHeader.getCell(2).alignment = { vertical: 'middle', horizontal: 'right' };

  const rModal = s1.addRow(['Modal Awal Laci (Opening Cash)', openingCash]);
  const rPenjTunai = s1.addRow(['(+) Penjualan Tunai', { formula: `B${rTunai.number}`, result: tunaiTotal }]);
  const rKasKeluar = s1.addRow([
    '(-) Total Kas Keluar (Petty Cash)',
    pettyCash.length > 0
      ? { formula: `SUM('Kas Keluar'!D2:D${pettyCash.length + 1})`, result: pettyTotal }
      : 0,
  ]);
  const rSaldoSeharusnya = s1.addRow([
    'Saldo Laci Seharusnya',
    {
      formula: `B${rModal.number}+B${rPenjTunai.number}-B${rKasKeluar.number}`,
      result: openingCash + tunaiTotal - pettyTotal,
    },
  ]);

  [rModal, rPenjTunai, rKasKeluar, rSaldoSeharusnya].forEach((r, idx) => {
    r.eachCell((c) => {
      c.border = THIN_BORDER;
    });
    r.getCell(2).numFmt = RP_FORMAT;
    r.getCell(2).alignment = { horizontal: 'right' };
    if (idx === 3) {
      r.font = { bold: true };
      r.eachCell((c) => {
        c.fill = TOTAL_FILL;
      });
    }
  });

  if (closingActual !== null) {
    const expectedVal = openingCash + tunaiTotal - pettyTotal;
    const diffVal = closingActual - expectedVal;
    const rAktual = s1.addRow(['Uang Fisik Aktual Tutup Shift', closingActual]);
    const rSelisih = s1.addRow([
      'Selisih Laci (Aktual - Seharusnya)',
      { formula: `B${rAktual.number}-B${rSaldoSeharusnya.number}`, result: diffVal },
    ]);
    const statusText = diffVal === 0 ? 'PAS' : diffVal > 0 ? 'LEBIH' : 'MINUS';
    const rStatus = s1.addRow(['Status Rekonsiliasi', statusText]);

    [rAktual, rSelisih].forEach((r) => {
      r.eachCell((c) => {
        c.border = THIN_BORDER;
      });
      r.getCell(2).numFmt = RP_FORMAT;
      r.getCell(2).alignment = { horizontal: 'right' };
    });
    rStatus.eachCell((c) => {
      c.border = THIN_BORDER;
    });
    rStatus.getCell(2).font = { bold: true };
    rStatus.getCell(2).alignment = { horizontal: 'right' };
  }

  autoFitColumns(s1, 18, 44);

  // =========================================================
  // SHEET 2: Rincian Transaksi
  // =========================================================
  const s2 = wb.addWorksheet('Rincian Transaksi');
  const s2Header = s2.addRow([
    'No',
    'No. Struk',
    'Waktu',
    'Pelanggan',
    'Tipe Order',
    'Metode Bayar',
    'Rincian Item',
    'Total (Rp)',
  ]);
  styleHeaderRow(s2Header);
  s2Header.getCell(8).alignment = { vertical: 'middle', horizontal: 'right' };

  transactions.forEach((tx, index) => {
    const itemSummary = (tx.items || [])
      .map((it) => {
        const vars = [it.temp, it.sugar].filter(Boolean).join('/');
        return `${it.qty}x ${it.name}${vars ? ` (${vars})` : ''}`;
      })
      .join(', ');

    const row = s2.addRow([
      index + 1,
      tx.receipt_no,
      formatDateTime(tx.created_at),
      tx.customer_name || 'Tamu',
      tx.order_type,
      tx.payment_method,
      itemSummary,
      Number(tx.total_amount) || 0,
    ]);
    row.eachCell((c) => {
      c.border = THIN_BORDER;
      c.alignment = { vertical: 'middle' };
    });
    row.getCell(8).numFmt = RP_FORMAT;
    row.getCell(8).alignment = { vertical: 'middle', horizontal: 'right' };
  });

  const s2LastRow = transactions.length + 1;
  const s2TotalRow = s2.addRow([
    '',
    'TOTAL TRANSAKSI',
    '',
    '',
    '',
    '',
    `${transactions.length} struk`,
    transactions.length > 0
      ? { formula: `SUM(H2:H${s2LastRow})`, result: tunaiTotal + qrisTotal }
      : 0,
  ]);
  s2TotalRow.font = { bold: true };
  s2TotalRow.eachCell((c) => {
    c.fill = TOTAL_FILL;
    c.border = THIN_BORDER;
  });
  s2TotalRow.getCell(8).numFmt = RP_FORMAT;
  s2TotalRow.getCell(8).alignment = { horizontal: 'right' };
  autoFitColumns(s2, 8, 52);

  // =========================================================
  // SHEET 3: Menu Terlaris
  // =========================================================
  const s3 = wb.addWorksheet('Menu Terlaris');
  const s3Header = s3.addRow([
    'Peringkat',
    'Nama Menu',
    'Kategori',
    'Jumlah Terjual (Cup/Porsi)',
    'Total Omzet (Rp)',
  ]);
  styleHeaderRow(s3Header);
  s3Header.getCell(4).alignment = { vertical: 'middle', horizontal: 'right' };
  s3Header.getCell(5).alignment = { vertical: 'middle', horizontal: 'right' };

  let totalCup = 0;
  let totalMenuRev = 0;
  topMenus.forEach((m, index) => {
    totalCup += m.qty;
    totalMenuRev += m.revenue;
    const row = s3.addRow([
      index + 1,
      m.name,
      m.category || '-',
      m.qty,
      m.revenue,
    ]);
    row.eachCell((c) => {
      c.border = THIN_BORDER;
    });
    row.getCell(4).alignment = { horizontal: 'right' };
    row.getCell(5).numFmt = RP_FORMAT;
    row.getCell(5).alignment = { horizontal: 'right' };
  });

  const s3LastRow = topMenus.length + 1;
  const s3TotalRow = s3.addRow([
    '',
    'TOTAL',
    '',
    topMenus.length > 0 ? { formula: `SUM(D2:D${s3LastRow})`, result: totalCup } : 0,
    topMenus.length > 0 ? { formula: `SUM(E2:E${s3LastRow})`, result: totalMenuRev } : 0,
  ]);
  s3TotalRow.font = { bold: true };
  s3TotalRow.eachCell((c) => {
    c.fill = TOTAL_FILL;
    c.border = THIN_BORDER;
  });
  s3TotalRow.getCell(4).alignment = { horizontal: 'right' };
  s3TotalRow.getCell(5).numFmt = RP_FORMAT;
  s3TotalRow.getCell(5).alignment = { horizontal: 'right' };
  autoFitColumns(s3, 12, 40);

  // =========================================================
  // SHEET 4: Kas Keluar
  // =========================================================
  const s4 = wb.addWorksheet('Kas Keluar');
  const s4Header = s4.addRow(['No', 'Waktu', 'Keterangan Pengeluaran', 'Nominal (Rp)']);
  styleHeaderRow(s4Header);
  s4Header.getCell(4).alignment = { vertical: 'middle', horizontal: 'right' };

  pettyCash.forEach((p, index) => {
    const row = s4.addRow([
      index + 1,
      formatDateTime(p.created_at),
      p.description,
      Number(p.amount) || 0,
    ]);
    row.eachCell((c) => {
      c.border = THIN_BORDER;
    });
    row.getCell(4).numFmt = RP_FORMAT;
    row.getCell(4).alignment = { horizontal: 'right' };
  });

  const s4LastRow = pettyCash.length + 1;
  const s4TotalRow = s4.addRow([
    '',
    'TOTAL KAS KELUAR',
    '',
    pettyCash.length > 0 ? { formula: `SUM(D2:D${s4LastRow})`, result: pettyTotal } : 0,
  ]);
  s4TotalRow.font = { bold: true };
  s4TotalRow.eachCell((c) => {
    c.fill = TOTAL_FILL;
    c.border = THIN_BORDER;
  });
  s4TotalRow.getCell(4).numFmt = RP_FORMAT;
  s4TotalRow.getCell(4).alignment = { horizontal: 'right' };
  autoFitColumns(s4, 10, 46);

  // Generate & download browser Blob
  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
