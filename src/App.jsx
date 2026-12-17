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
} from 'lucide-react';
import { supabase } from './lib/supabase';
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
  { id: 'kasir', label: 'Kasir', icon: ShoppingBag, ownerOnly: false },
  { id: 'shift', label: 'Kas & Shift', icon: Wallet, ownerOnly: false },
  { id: 'rekap', label: 'Rekap & Excel', icon: BarChart3, ownerOnly: true },
  { id: 'menu', label: 'Kelola Menu', icon: UtensilsCrossed, ownerOnly: true },
];

function readOpenBills() {
  try {
    const raw = localStorage.getItem(OPEN_BILLS_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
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

  const fetchAllData = useCallback(
    async (silent = false) => {
      if (!session) return;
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
    [session, showToast]
  );

  useEffect(() => {
    if (session) {
      fetchAllData(true);
    }
  }, [session, fetchAllData]);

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

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F5F2EB]">
        <div className="flex items-center gap-2.5 text-sm font-semibold text-[#1C1917]/70">
          <Loader2 className="h-5 w-5 animate-spin text-[#B45309]" />
          <span>Memuat Kopi MbahKung POS...</span>
        </div>
      </div>
    );
  }

  if (!session) {
    return <LoginView />;
  }

  return (
    <div className="min-h-screen bg-[#F5F2EB] text-[#1C1917]">
      {/* Top Navigation Header */}
      <header className="sticky top-0 z-30 border-b border-[#E4DFD5] bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-2.5">
          {/* Brand Logo */}
          <div className="flex items-center gap-2.5">
            <img
              src="/logo.png"
              alt="Logo Kopi MbahKung"
              className="h-9 w-9 rounded-full border border-[#E4DFD5] object-cover"
            />
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-extrabold tracking-tight text-[#1C1917]">
                  Kopi MbahKung POS
                </span>
                <span
                  title={session.user?.email || ''}
                  className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                    isOwner
                      ? 'bg-[#B45309]/15 text-[#B45309]'
                      : 'bg-[#1C1917]/10 text-[#1C1917]/75'
                  }`}
                >
                  {isOwner ? 'Owner' : 'Kasir'}
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-[11px] text-[#1C1917]/60">
                {activeShift ? (
                  <>
                    <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#15803D]" />
                    <span>Shift: {activeShift.cashier_name}</span>
                  </>
                ) : (
                  <>
                    <span className="inline-block h-1.5 w-1.5 rounded-full bg-amber-500" />
                    <span>Belum ada shift aktif</span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Navigation Tabs (filtered by role) */}
          <nav className="order-3 flex w-full gap-1 overflow-x-auto border-t border-[#E4DFD5] pt-2 lg:order-2 lg:w-auto lg:border-t-0 lg:pt-0">
            {visibleTabs.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`tactile-press flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                    active
                      ? 'bg-[#1C1917] text-white'
                      : 'text-[#1C1917]/70 hover:bg-[#F5F2EB] hover:text-[#1C1917]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Header Actions: Open Bill [N] & Logout */}
          <div className="order-2 flex items-center gap-2 lg:order-3">
            {networkError && (
              <span
                className="flex items-center gap-1 rounded-lg bg-red-50 px-2 py-1 text-[11px] font-semibold text-red-700"
                title="Koneksi terputus"
              >
                <WifiOff className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Offline</span>
              </span>
            )}

            <button
              type="button"
              onClick={() => setShowOpenBills(true)}
              className={`tactile-press flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                openBills.length > 0
                  ? 'border-[#B45309] bg-[#B45309]/10 text-[#B45309]'
                  : 'border-[#E4DFD5] bg-white text-[#1C1917]/75 hover:bg-[#F5F2EB]'
              }`}
            >
              <Receipt className="h-3.5 w-3.5" />
              <span>Open Bill [{openBills.length}]</span>
            </button>

            <button
              type="button"
              onClick={handleLogout}
              className="tactile-press flex items-center gap-1.5 rounded-lg border border-[#E4DFD5] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#1C1917]/70 hover:bg-red-50 hover:text-red-700"
              title="Keluar akun"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Keluar</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-4 py-4">
        {activeTab === 'kasir' && (
          <KasirTab
            menus={menus}
            menusLoading={dataLoading && menus.length === 0}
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
