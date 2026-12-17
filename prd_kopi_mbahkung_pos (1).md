# PRD — Kopi MbahKung POS (Token-Efficient)

## 1. Objective & Stack
Aplikasi Point of Sale (POS) web untuk kedai kopi **Kopi MbahKung**. Prioritas: cepat dioperasikan di meja kasir, data aman tersimpan online & dapat dipantau lintas perangkat via **Supabase** (tanpa *WebSocket* berat — cukup *auto-fetch* + tombol *Refresh* manual), serta ekspor rekap `.xlsx` 4 tab asli via `ExcelJS`.

- **Stack:** React (Vite) + Tailwind CSS + Lucide React + `@supabase/supabase-js` + `exceljs`.
- **Styling:** Minimalis *tactile*, bebas AI slop/emoji. Latar kertas unbleached `#F5F2EB`, kartu putih `#FFFFFF` berbingkai `1px solid #E4DFD5`, teks utama `#1C1917`, aksen *Roasted Terracotta* `#B45309`, status aman `#15803D`. Font: `Plus Jakarta Sans` & `JetBrains Mono` (`tabular-nums`).

## 2. Database Schema & Security (Supabase SQL)
Jalankan SQL berikut di **Supabase SQL Editor** sebelum menjalankan aplikasi:

```sql
-- 1. Tabel Menu (Tanpa kode SKU di UI, gunakan ID UUID internal)
create table menus (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  category text not null check (category in ('Kopi', 'Non-Kopi', 'Snack')),
  description text default '',
  base_price integer not null check (base_price >= 0),
  has_variants boolean default true,
  is_sold_out boolean default false,
  created_at timestamptz default now()
);

-- 2. Tabel Shift Harian & Kontrol Laci
create table shifts (
  id uuid default gen_random_uuid() primary key,
  cashier_name text not null,
  opening_cash integer not null default 0,
  closing_cash_actual integer,
  opened_at timestamptz default now(),
  closed_at timestamptz,
  status text not null default 'open' check (status in ('open', 'closed'))
);

-- 3. Tabel Transaksi (Tanpa diskon)
create table transactions (
  id uuid default gen_random_uuid() primary key,
  receipt_no text not null,
  shift_id uuid references shifts(id) on delete set null,
  customer_name text default 'Tamu',
  order_type text not null check (order_type in ('Dine-in', 'Takeaway')),
  payment_method text not null check (payment_method in ('Tunai', 'QRIS')),
  total_amount integer not null check (total_amount >= 0),
  cash_received integer default 0,
  cash_change integer default 0,
  items jsonb not null, -- [{menu_id, name, category, temp, sugar, note, unit_price, qty}]
  created_at timestamptz default now()
);

-- 4. Tabel Kas Keluar (Petty Cash)
create table petty_cash (
  id uuid default gen_random_uuid() primary key,
  shift_id uuid references shifts(id) on delete set null,
  description text not null,
  amount integer not null check (amount > 0),
  created_at timestamptz default now()
);

-- 5. Row Level Security (Wajib Login — Keamanan dari Publik)
alter table menus enable row level security;
alter table shifts enable row level security;
alter table transactions enable row level security;
alter table petty_cash enable row level security;

create policy "Auth read/write menus" on menus for all using (auth.role() = 'authenticated');
create policy "Auth read/write shifts" on shifts for all using (auth.role() = 'authenticated');
create policy "Auth read/write transactions" on transactions for all using (auth.role() = 'authenticated');
create policy "Auth read/write petty_cash" on petty_cash for all using (auth.role() = 'authenticated');
```

## 3. Authentication & Access Control
- **Gerbang Login Tunggal:** Aplikasi wajib dibuka dengan halaman login email & password menggunakan **Supabase Auth**. Tidak ada akses publik tanpa login.
- **Role Sederhana:** Buat 1 akun Owner di Supabase Dashboard (`Authentication -> Users -> Add User`) untuk login di perangkat kasir & HP owner. *(Jangan gunakan PIN `1234` sebagai satu-satunya keamanan di sisi browser).*

## 4. Core Features (4 Tabs)

### Tab 1: Kasir (Split-Screen: 62% Katalog / 38% Struk)
- **Katalog Menu:** Filter kategori (`Semua`, `Kopi`, `Non-Kopi`, `Snack`) + pencarian nama. **Tanpa kode SKU (`CLS`/`KDP`)**. Menu berstatus `is_sold_out` tampil redup dengan label `HABIS` dan tidak bisa diklik.
- **Modal Varian (Jika `has_variants = true`):** Pilihan Suhu (`Hot` harga standar vs `Iced` **+Rp 2.000**), `Sugar Level` (`Normal`, `Less Sugar`, `No Sugar`), catatan singkat barista, dan kuantitas.
- **Struk Kanan (Cart):** Input `Nama Pelanggan / Meja`, toggle `Dine-in / Takeaway`, kontrol `- / +` qty per item.
- **Open Bill (Hold):** Tombol `Tahan` untuk menyimpan keranjang sementara (di `localStorage` perangkat kasir agar ringan & tidak mengotori tabel transaksi belum lunas), bisa dimuat ulang lewat tombol `Open Bill [N]` di header.
- **Pembayaran (Tanpa Diskon):**
  - `Tunai`: Tombol pecahan cepat (`Uang Pas`, `Rp 20.000`, `Rp 50.000`, `Rp 100.000`) & kalkulasi kembalian otomatis.
  - `QRIS`: Tampilkan placeholder QRIS statis + tombol konfirmasi lunas.
- **Struk Digital:** Setelah simpan ke tabel `transactions`, tampilkan struk kertas ringkas + tombol **Salin Rincian WA**.

### Tab 2: Kas & Shift (Kontrol Laci)
- **Buka Shift:** Input nama kasir dan `Modal Awal Laci (Opening Cash)`.
- **Kas Keluar (`Petty Cash`):** Form tambah pengeluaran tunai mendadak (es batu, galon, susu) + tabel riwayat pengeluaran shift aktif.
- **Rekonsiliasi Tutup Shift:** Hitung otomatis `Modal Awal + Penjualan Tunai - Total Kas Keluar = Saldo Seharusnya` (terpisah dari QRIS). Input uang fisik aktual untuk memunculkan indikator status: **PAS**, **LEBIH**, atau **MINUS**.

### Tab 3: Rekap & Excel (Owner Monitor)
- **Sinkronisasi Lintas Perangkat:** Tombol **Refresh Data** untuk menarik data terbaru dari Supabase.
- **4 Kartu Metrik:** `Total Omzet`, `Tunai Laci`, `Non-Tunai QRIS`, `Total Kas Keluar`.
- **Log Transaksi Harian:** Tabel transaksi (klik baris untuk membuka ulang struk digital) + daftar **Menu Terlaris**.
- **Salin Rekap WA:** Format teks ringkas siap tempel ke WhatsApp.
- **Export Excel (`.xlsx` via `exceljs`):** 4 sheet dengan *styling* header gelap (`#1C1917`), format `"Rp "#,##0`, auto-fit lebar kolom, dan **rumus Excel aktif (`=SUM(...)`)**:
  1. `Ringkasan Shift` (Kop, pemisahan Tunai vs QRIS, rekonsiliasi laci).
  2. `Rincian Transaksi` (Log per struk + baris total `SUM`).
  3. `Menu Terlaris` (Agregasi jumlah cup & omzet per `menu_id`/nama).
  4. `Kas Keluar` (Daftar petty cash + total `SUM`).

### Tab 4: Kelola Menu
- Form tambah menu baru (`Nama Menu`, `Kategori`, `Harga Dasar`, `Deskripsi 1 baris`, checkbox `Varian Hot/Iced`).
- Tabel menu: edit harga langsung, sakelar cepat `TERSEDIA / HABIS`, dan tombol hapus.

## 5. Branding, Logo & Ikon Aplikasi (PWA)
- File logo resmi tersedia di: `/public/logo.png` (diakses via path `/logo.png`).
- **Tampilan Aplikasi:** Tampilkan `/logo.png` pada:
  1. Halaman Login (di atas judul Kopi MbahKung POS).
  2. Header navigasi utama (ukuran kecil rapi).
  3. Header Struk Digital (layar pembayaran selesai).
- **Favicon & Ikon Layar Utama HP:**
  - Pasang `<link rel="icon" type="image/png" href="/logo.png" />` dan `<link rel="apple-touch-icon" href="/logo.png" />` di `index.html`.
  - Buat `public/manifest.json` dengan `"name": "Kopi MbahKung POS"`, `"short_name": "MbahKung POS"`, `"display": "standalone"`, `"theme_color": "#F5F2EB"`, dan `"icons"` mengarah ke `/logo.png` agar saat ditambahkan ke *Home Screen* HP, ikon dan nama aplikasinya muncul rapi tanpa bar browser.

## 6. Technical Rules & Token Efficiency
- Gunakan **1 file `src/lib/supabase.js`** untuk inisialisasi klien Supabase membaca `import.meta.env.VITE_SUPABASE_URL` dan `import.meta.env.VITE_SUPABASE_ANON_KEY`.
- Tangani state loading & error jaringan secara jelas (toast pesan gagal konek jika Wi-Fi/hotspot terputus).
- Jangan membuat komponen/file berlebihan atau fitur di luar spesifikasi ini (tanpa diskon, tanpa split bill, tanpa printer thermal, tanpa gramasi stok).