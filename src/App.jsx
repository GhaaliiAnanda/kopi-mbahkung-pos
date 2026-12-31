import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ShoppingBag,
  Wallet,
  BarChart3,
  UtensilsCrossed,
  LogOut,
  Receipt,
  Loader2,
  WifiOff,
  AlertCircle,
} from 'lucide-react';
import { supabase, supabaseInitError } from './lib/supabase';
import LoginView from './components/LoginView';
import KasirTab from './components/KasirTab';
import ShiftTab from './components/ShiftTab';
import RekapTab from './components/RekapTab';
import MenuTab from './components/MenuTab';
import OpenBillsModal from './components/OpenBillsModal';
import ReceiptModal from './components/ReceiptModal';
import Toast from './components/Toast';

const OPEN_BILLS_STORAGE_KEY = 'mbahkung_open_bills_v1';

const TABS = [
  { id: 'kasir', label: 'Kasir', shortLabel: 'Kasir', icon: ShoppingBag, ownerOnly: false },
  { id: 'shift', label: 'Kas & Shift', shortLabel: 'Shift', icon: Wallet, ownerOnly: false },
  { id: 'rekap', label: 'Rekap & Excel', shortLabel: 'Rekap', icon: BarChart3, ownerOnly: true },
  { id: 'menu', label: 'Kelola Menu', shortLabel: 'Menu', icon: UtensilsCrossed, ownerOnly: true },
];

function readOpenBills() {
  try {
    const raw = localStorage.getItem(OPEN_BILLS_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [session, setSession] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  const [activeTab, setActiveTab] = useState('kasir');

  // Remote data from Supabase
  const [menus, setMenus] = useState([]);
  const [shifts, setShifts] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [pettyCash, setPettyCash] = useState([]);
  const [dataLoading, setDataLoading] = useState(false);
  const [networkError, setNetworkError] = useState(false);

  // Kasir active cart & held bills
  const [cart, setCart] = useState([]);
  const [customerName, setCustomerName] = useState('');
  const [orderType, setOrderType] = useState('Dine-in');
  const [openBills, setOpenBills] = useState(readOpenBills);
  const [showOpenBills, setShowOpenBills] = useState(false);

  // Receipt modal (from checkout or Rekap row click)
  const [receiptTx, setReceiptTx] = useState(null);

  // Toast
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type, id: Date.now() });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  // Persist openBills to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(OPEN_BILLS_STORAGE_KEY, JSON.stringify(openBills));
    } catch {
      // ignore storage quota issues
    }
  }, [openBills]);

  // Auth lifecycle
  useEffect(() => {
    if (!supabase) {
      setAuthLoading(false);
      return undefined;
    }

    let mounted = true;
    supabase.auth.getSession().then(({ data, error }) => {
      if (!mounted) return;
      if (error) {
        console.error(error);
      }
      setSession(data?.session ?? null);
      setAuthLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (mounted) setSession(nextSession);
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  const userId = session?.user?.id ?? null;

  const fetchAllData = useCallback(
    async (silent = false) => {
      if (!userId || !supabase) return;
      setDataLoading(true);
      setNetworkError(false);
      try {
        const [menusRes, shiftsRes, txRes, pcRes] = await Promise.all([
          supabase.from('menus').select('*').order('category').order('name'),
          supabase.from('shifts').select('*').order('opened_at', { ascending: false }).limit(20),
          supabase
            .from('transactions')
            .select('*')
            .order('created_at', { ascending: false })
            .limit(500),
          supabase
            .from('petty_cash')
            .select('*')
            .order('created_at', { ascending: false })
            .limit(200),
        ]);

        if (menusRes.error) throw menusRes.error;
        if (shiftsRes.error) throw shiftsRes.error;
        if (txRes.error) throw txRes.error;
        if (pcRes.error) throw pcRes.error;

        setMenus(menusRes.data || []);
        setShifts(shiftsRes.data || []);
        setTransactions(txRes.data || []);
        setPettyCash(pcRes.data || []);
        if (!silent) {
          showToast('Data berhasil disinkronkan dari server.');
        }
      } catch (err) {
        console.error(err);
        setNetworkError(true);
        showToast(
          'Gagal mengambil data dari Supabase. Periksa koneksi Wi-Fi / internet.',
          'error'
        );
      } finally {
        setDataLoading(false);
      }
    },
    [userId, showToast]
  );

  useEffect(() => {
    if (userId) {
      fetchAllData(true);
    }
  }, [userId, fetchAllData]);

  const userRole = session?.user?.app_metadata?.role === 'owner' ? 'owner' : 'kasir';
  const isOwner = userRole === 'owner';

  const visibleTabs = useMemo(
    () => TABS.filter((tab) => !tab.ownerOnly || isOwner),
    [isOwner]
  );

  useEffect(() => {
    if (!isOwner && (activeTab === 'rekap' || activeTab === 'menu')) {
      setActiveTab('kasir');
    }
  }, [isOwner, activeTab]);

  const activeShift = useMemo(
    () => shifts.find((s) => s.status === 'open') || null,
    [shifts]
  );

  function handleHoldBill() {
    if (cart.length === 0) return;
    const held = {
      id: `bill-${Date.now()}`,
      customerName: customerName.trim() || 'Tamu',
      orderType,
      items: cart,
      heldAt: new Date().toISOString(),
    };
    setOpenBills((prev) => [held, ...prev]);
    setCart([]);
    setCustomerName('');
    showToast(`Pesanan "${held.customerName}" ditahan ke Open Bill.`);
  }

  function handleLoadOpenBill(bill) {
    if (cart.length > 0) {
      const ok = window.confirm(
        'Keranjang aktif saat ini berisi pesanan. Tahan pesanan aktif dulu sebelum memuat Open Bill?'
      );
      if (ok) {
        const currentHeld = {
          id: `bill-${Date.now()}`,
          customerName: customerName.trim() || 'Tamu',
          orderType,
          items: cart,
          heldAt: new Date().toISOString(),
        };
        setOpenBills((prev) => [currentHeld, ...prev.filter((b) => b.id !== bill.id)]);
      } else {
        setOpenBills((prev) => prev.filter((b) => b.id !== bill.id));
      }
    } else {
      setOpenBills((prev) => prev.filter((b) => b.id !== bill.id));
    }

    setCart(bill.items || []);
    setCustomerName(bill.customerName === 'Tamu' ? '' : bill.customerName);
    setOrderType(bill.orderType || 'Dine-in');
    setShowOpenBills(false);
    setActiveTab('kasir');
    showToast(`Open Bill "${bill.customerName}" dimuat ke kasir.`);
  }

  function handleDeleteOpenBill(id) {
    setOpenBills((prev) => prev.filter((b) => b.id !== id));
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    setActiveTab('kasir');
    setCart([]);
    setMenus([]);
    setShifts([]);
    setTransactions([]);
    setPettyCash([]);
  }

  if (supabaseInitError || !supabase) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-[#F2F2F7] px-4 py-8 text-[#1C1C1E]">
        <div
          role="alert"
          className="ios-card w-full max-w-md p-6"
        >
          <div className="flex items-start gap-3 border-b border-[#E5E5EA] pb-4">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#991B1B]" aria-hidden="true" />
            <div>
              <h1 className="text-base font-semibold text-[#1C1C1E]">
                Konfigurasi Supabase Bermasalah
              </h1>
              <p className="mt-1 text-xs text-[#5C5C62]">
                Aplikasi tidak bisa terhubung ke server karena environment variable belum benar.
              </p>
            </div>
          </div>

          <p className="font-mono-num mt-4 break-words rounded-[10px] border border-[#FECACA] bg-[#FEF2F2] p-3 text-xs text-[#991B1B]">
            {supabaseInitError || 'Koneksi Supabase tidak tersedia.'}
          </p>

          <p className="mt-3 text-xs leading-relaxed text-[#5C5C62]">
            Periksa <span className="font-mono-num font-semibold text-[#1C1C1E]">VITE_SUPABASE_URL</span> dan{' '}
            <span className="font-mono-num font-semibold text-[#1C1C1E]">VITE_SUPABASE_ANON_KEY</span> di file{' '}
            <span className="font-mono-num font-semibold text-[#1C1C1E]">.env</span> atau pengaturan Environment Variables di Vercel, lalu deploy ulang.
          </p>
        </div>
      </main>
    );
  }

  if (authLoading) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex min-h-dvh items-center justify-center bg-[#F2F2F7] px-4"
      >
        <div className="ios-card flex items-center gap-2.5 px-5 py-3.5 text-sm font-medium text-[#1C1C1E]">
          <Loader2 className="h-5 w-5 animate-spin text-[#92400E]" aria-hidden="true" />
          <span>Memuat Kopi MbahKung POS...</span>
        </div>
      </div>
    );
  }

  if (!session) {
    return <LoginView />;
  }

  return (
    <div className="min-h-dvh bg-[#F2F2F7] text-[#1C1C1E]">
      <header className="sticky top-0 z-30 border-b border-[#D1D1D6] bg-[#F9F9FB]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3.5 py-2 sm:px-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <img
              src="/logo.png"
              alt="Logo Kopi MbahKung"
              width="36"
              height="36"
              className="h-9 w-9 shrink-0 rounded-full border border-[#D1D1D6] object-cover"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="truncate text-[15px] font-semibold tracking-tight text-[#1C1C1E]">
                  Kopi MbahKung
                </span>
                <span
                  title={session.user?.email || ''}
                  className={`shrink-0 rounded-[6px] px-1.5 py-0.5 text-[10px] font-semibold ${
                    isOwner
                      ? 'bg-[#F8EEE6] text-[#92400E]'
                      : 'bg-[#E5E5EA] text-[#1C1C1E]'
                  }`}
                >
                  {isOwner ? 'Owner' : 'Kasir'}
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#5C5C62]">
                {activeShift ? (
                  <>
                    <span
                      className="inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-[#15803D]"
                      aria-hidden="true"
                    />
                    <span className="truncate">Shift: {activeShift.cashier_name}</span>
                  </>
                ) : (
                  <>
                    <span
                      className="inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-[#92400E]"
                      aria-hidden="true"
                    />
                    <span>Shift belum aktif</span>
                  </>
                )}
              </div>
            </div>
          </div>

          <nav
            aria-label="Navigasi utama"
            className="ios-segmented hidden items-center gap-0.5 lg:flex"
          >
            {visibleTabs.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  aria-current={active ? 'page' : undefined}
                  onClick={() => setActiveTab(tab.id)}
                  className={`tactile-press flex min-h-[38px] shrink-0 items-center gap-1.5 px-3.5 text-[13px] font-semibold ${
                    active
                      ? 'ios-segmented-active'
                      : 'rounded-[7px] text-[#5C5C62] hover:text-[#1C1C1E]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {networkError && (
              <span
                role="status"
                className="flex min-h-[44px] items-center gap-1 rounded-[10px] border border-[#FECACA] bg-[#FEF2F2] px-2.5 text-[11px] font-semibold text-[#991B1B]"
                title="Koneksi terputus"
              >
                <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Offline</span>
              </span>
            )}

            <button
              type="button"
              onClick={() => setShowOpenBills(true)}
              aria-label={`Buka daftar Open Bill, ${openBills.length} pesanan`}
              className={`tactile-press flex min-h-[44px] items-center gap-1.5 rounded-[10px] border px-3 text-[13px] font-semibold ${
                openBills.length > 0
                  ? 'border-[#D9A782] bg-[#F8EEE6] text-[#92400E] hover:bg-[#F4E5DA]'
                  : 'border-[#D1D1D6] bg-white text-[#1C1C1E] hover:bg-[#F2F2F7]'
              }`}
            >
              <Receipt className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Open Bill</span>
              <span className="font-mono-num">{openBills.length}</span>
            </button>

            <button
              type="button"
              onClick={handleLogout}
              aria-label="Keluar akun"
              className="tactile-press flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-[10px] border border-[#D1D1D6] bg-white px-2.5 text-[13px] font-medium text-[#5C5C62] hover:border-[#FECACA] hover:bg-[#FEF2F2] hover:text-[#991B1B]"
              title="Keluar akun"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Keluar</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-3.5 pb-24 pt-3.5 sm:px-4 lg:pb-6 lg:pt-4">
        {activeTab === 'kasir' && (
          <KasirTab
            menus={menus}
            menusLoading={dataLoading && menus.length === 0}
            networkError={networkError}
            onRetry={() => fetchAllData(false)}
            activeShift={activeShift}
            cart={cart}
            setCart={setCart}
            customerName={customerName}
            setCustomerName={setCustomerName}
            orderType={orderType}
            setOrderType={setOrderType}
            onHoldBill={handleHoldBill}
            onTransactionSaved={(savedTx) => {
              setReceiptTx(savedTx);
              fetchAllData(true);
            }}
            onNavigateShift={() => setActiveTab('shift')}
            showToast={showToast}
          />
        )}

        {activeTab === 'shift' && (
          <ShiftTab
            activeShift={activeShift}
            recentShifts={shifts}
            transactions={transactions}
            pettyCash={pettyCash}
            onRefresh={() => fetchAllData(true)}
            showToast={showToast}
          />
        )}

        {isOwner && activeTab === 'rekap' && (
          <RekapTab
            transactions={transactions}
            pettyCash={pettyCash}
            activeShift={activeShift}
            recentShifts={shifts}
            refreshing={dataLoading}
            onRefresh={() => fetchAllData(false)}
            onSelectTransaction={(tx) => setReceiptTx(tx)}
            showToast={showToast}
          />
        )}

        {isOwner && activeTab === 'menu' && (
          <MenuTab
            menus={menus}
            onRefresh={() => fetchAllData(true)}
            showToast={showToast}
          />
        )}
      </main>

      {/* Fixed iOS Bottom Tab Bar for mobile & tablet */}
      <nav
        aria-label="Tab navigasi bawah"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-[#C6C6C8] bg-[#F9F9FB]/90 backdrop-blur-md pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        <div
          className={`mx-auto grid max-w-lg ${
            visibleTabs.length === 4 ? 'grid-cols-4' : 'grid-cols-2'
          }`}
        >
          {visibleTabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => setActiveTab(tab.id)}
                className={`tactile-press flex min-h-[56px] flex-col items-center justify-center gap-0.5 px-1 py-1.5 text-[11px] font-semibold ${
                  active ? 'text-[#92400E]' : 'text-[#5C5C62] hover:text-[#1C1C1E]'
                }`}
              >
                <Icon className="h-5 w-5" strokeWidth={active ? 2.25 : 1.75} aria-hidden="true" />
                <span>{tab.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {showOpenBills && (
        <OpenBillsModal
          bills={openBills}
          onClose={() => setShowOpenBills(false)}
          onLoadBill={handleLoadOpenBill}
          onDeleteBill={handleDeleteOpenBill}
        />
      )}

      {receiptTx && (
        <ReceiptModal transaction={receiptTx} onClose={() => setReceiptTx(null)} />
      )}

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
