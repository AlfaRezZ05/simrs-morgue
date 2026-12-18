import React, { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Box,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  LayoutDashboard,
  LayoutGrid,
  LogOut,
  Plus,
  RotateCcw,
  Shield,
  ShieldCheck,
  Snowflake,
  Stethoscope,
  UserCheck,
  UserPlus,
  Users,
  Wallet,
} from 'lucide-react';
import { MorgueProvider, useMorgue } from './context/MorgueContext';
import {
  BED_SLOTS,
  CHILLER_SLOTS,
  ROLES,
  TOTAL_BEDS,
  TOTAL_CHILLERS,
  isChillerSlot,
  isPaymentValidated,
} from './data/seedData';
import { HOSPITAL_INFO } from './data/authAccounts';
import { CorpseRecord, NavTab, PrintDocType, RoleId, TransferOrder } from './types/morgue';
import { LoginPage } from './components/LoginPage';
import { RoleDashboard } from './components/RoleDashboard';
import { BedGrid2D } from './components/BedGrid2D';
const Morgue3DViewer = lazy(() =>
  import('./components/Morgue3DViewer').then((m) => ({ default: m.Morgue3DViewer }))
);
import { BedDetailModal } from './components/BedDetailModal';
import { AdmitCorpseModal } from './components/AdmitCorpseModal';
import { IntakeOrdersView } from './components/IntakeOrdersView';
import { ProceduresBillingView } from './components/ProceduresBillingView';
import { DocumentsMedicalView } from './components/DocumentsMedicalView';
import { SummaryReportsView } from './components/SummaryReportsView';
import { PrintableDocumentModal } from './components/PrintableDocumentModal';
import { WhiteChrysanthemum } from './components/WhiteChrysanthemum';
import { SatusehatModal } from './components/SatusehatModal';
import { ViewerErrorBoundary } from './components/ViewerErrorBoundary';
import { HospitalLogo } from './components/HospitalLogo';
import { MortuaryBedIcon } from './components/MortuaryBedIcon';
import { LilyBackground } from './components/LilyBackground';

const ROLE_ICONS: Record<RoleId, React.ReactNode> = {
  petugas: <MortuaryBedIcon className="w-4 h-4" />,
  dokter: <Stethoscope className="w-4 h-4" />,
  admin: <UserCheck className="w-4 h-4" />,
  kepala: <Shield className="w-4 h-4" />,
  perawat: <Users className="w-4 h-4" />,
  kasir: <Wallet className="w-4 h-4" />,
};

const MorgueDashboardShell: React.FC = () => {
  const {
    currentUser,
    role,
    activeTab,
    setActiveTab,
    logout,
    corpses,
    orders,
    toast,
    getSlotOccupant,
    emptyBedSlots,
    emptyChillerSlots,
    allEmptySlots,
    resetDemoData,
    satusehatStatus,
    rooms,
    activeRoomId,
    setActiveRoomId,
    addRoom,
    addBedToRoom,
    addChillerToRoom,
  } = useMorgue();

  const activeRoom = rooms.find((r) => r.id === activeRoomId) ?? rooms[0];

  const [mapMode, setMapMode] = useState<'3d' | '2d'>('3d');
  const [showSatusehatModal, setShowSatusehatModal] = useState(false);
  const [bedFilter, setBedFilter] = useState<
    'all' | 'occupied' | 'empty' | 'infectious' | 'waiting_cashier' | 'chiller'
  >('all');
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null);
  const [admitModal, setAdmitModal] = useState<{
    slotId: string;
    order?: TransferOrder | null;
  } | null>(null);
  const [printState, setPrintState] = useState<{
    corpse: CorpseRecord;
    docType: PrintDocType;
  } | null>(null);

  const activeRoleMeta = useMemo(
    () => ROLES.find((r) => r.id === role) ?? ROLES[0],
    [role]
  );

  // Close topmost open modal on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (printState) {
        setPrintState(null);
      } else if (showSatusehatModal) {
        setShowSatusehatModal(false);
      } else if (admitModal) {
        setAdmitModal(null);
      } else if (selectedSlotId) {
        setSelectedSlotId(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [printState, showSatusehatModal, admitModal, selectedSlotId]);

  // Require login first
  if (!currentUser) {
    return <LoginPage />;
  }

  const activeCorpses = corpses.filter((c) => c.slotId !== null && c.status !== 'sudah_pulang');
  const bedOccupiedCount = activeCorpses.filter((c) => !isChillerSlot(c.slotId)).length;
  const chillerOccupiedCount = activeCorpses.filter((c) => isChillerSlot(c.slotId)).length;
  const waitingCashierCount = activeCorpses.filter(
    (c) => !isPaymentValidated(c.kasir.statusPembayaran)
  ).length;
  const pendingOrdersCount = orders.filter((o) => o.status === 'menunggu_jemput').length;
  const pendingDoctorCount = activeCorpses.filter((c) => !c.dokter.disetujui).length;

  const selectedOccupant = selectedSlotId ? getSlotOccupant(selectedSlotId) : undefined;

  const handleSelectSlot = (slotId: string) => {
    const occ = getSlotOccupant(slotId);
    if (occ) {
      setSelectedSlotId(slotId);
    } else if (role === 'petugas' || role === 'kepala') {
      setSelectedSlotId(null);
      setAdmitModal({ slotId, order: null });
    } else {
      setSelectedSlotId(null);
    }
  };

  // Build role-filtered navigation items
  const allNavItems: { id: NavTab; label: string; icon: React.ReactNode; badge?: string | number }[] =
    [
      {
        id: 'dashboard',
        label: `Dashboard ${activeRoleMeta.shortLabel}`,
        icon: <LayoutDashboard className="w-4 h-4" />,
      },
      {
        id: 'peta',
        label: 'Peta Bed & Chiller',
        icon: <Box className="w-4 h-4" />,
        badge: `${bedOccupiedCount}/${TOTAL_BEDS}`,
      },
      {
        id: 'penerimaan',
        label: role === 'perawat' ? 'Order Pemindahan' : 'Penerimaan & Order',
        icon: <UserPlus className="w-4 h-4" />,
        badge: pendingOrdersCount > 0 ? pendingOrdersCount : undefined,
      },
      {
        id: 'pemulasaraan',
        label: role === 'kasir' ? 'Rincian Biaya & Validasi' : 'Pemulasaraan & Kasir',
        icon: <ClipboardCheck className="w-4 h-4" />,
        badge: waitingCashierCount > 0 ? waitingCashierCount : undefined,
      },
      {
        id: 'dokumen',
        label: role === 'dokter' ? 'Surat Kematian & Visum' : 'Dokumen & Verifikasi',
        icon: <FileText className="w-4 h-4" />,
        badge: pendingDoctorCount > 0 ? pendingDoctorCount : undefined,
      },
      {
        id: 'laporan',
        label: 'Laporan Ringkas',
        icon: <BarChart3 className="w-4 h-4" />,
      },
    ];

  const visibleNavItems = allNavItems.filter((item) =>
    activeRoleMeta.allowedTabs.includes(item.id)
  );

  const syncedPrintCorpse = printState
    ? corpses.find((c) => c.id === printState.corpse.id) ?? printState.corpse
    : null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#EAF7ED] via-[#E0FAFF]/80 to-[#EEF4FB] text-[#2A3B63] flex flex-col lg:flex-row relative">
      <LilyBackground />
      {/* Left Sidebar (Calm Blue Contrast: Deep Wisteria-Slate + Frosted/Wisteria Blue) — Desktop */}
      <aside className="no-print hidden lg:flex lg:w-64 lg:flex-col bg-[#2A3B63] text-[#EAF7ED] shrink-0 sticky top-0 h-screen justify-between p-4 border-r border-[#80A4D4]/40 z-10">
        <div className="space-y-5">
          {/* Hospital Brand */}
          <div className="flex items-center gap-3 px-1">
            <HospitalLogo className="w-10 h-10 shrink-0 ring-1 ring-[#9FE2EE]/60 rounded-xl" />
            <div className="min-w-0">
              <h1 className="text-sm font-bold leading-tight text-white">
                {HOSPITAL_INFO.shortName}
              </h1>
              <p className="text-[11px] text-[#9FE2EE] font-semibold truncate">SIMRS Kamar Jenazah</p>
            </div>
          </div>

          {/* Logged-in Account Badge */}
          <div className="rounded-xl bg-[#7B75C9] border border-[#80A4D4]/45 p-3 space-y-1">
            <div className="flex items-center gap-2.5">
              <span className="w-7 h-7 rounded-lg bg-[#9FE2EE] text-[#2A3B63] flex items-center justify-center shrink-0">
                {ROLE_ICONS[role]}
              </span>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-white truncate">{currentUser.displayName}</p>
                <p className="text-[10px] text-[#EAF7ED] truncate">{activeRoleMeta.label}</p>
              </div>
            </div>
            <p className="text-[10px] text-[#EAF7ED]/80 pt-1 flex items-center gap-1">
              <ShieldCheck className="w-3 h-3 text-[#80A4D4] shrink-0" />
              Masuk {currentUser.loginAt}
            </p>
          </div>

          {/* Role-Tailored Menu */}
          <nav className="space-y-1">
            <p className="px-3 text-[10px] font-semibold uppercase tracking-wider text-[#80A4D4] mb-2">
              Menu {activeRoleMeta.shortLabel}
            </p>
            {visibleNavItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs transition cursor-pointer ${
                    active
                      ? 'bg-[#9FE2EE] text-[#2A3B63] font-bold shadow-sm'
                      : 'text-[#EAF7ED] font-medium hover:bg-[#7B75C9]/45 hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    {item.icon}
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.badge !== undefined && (
                    <span
                      className={`px-1.5 py-0.5 rounded-md text-[11px] font-bold shrink-0 ${
                        active ? 'bg-[#2A3B63] text-[#EAF7ED]' : 'bg-[#7B75C9] text-[#9FE2EE]'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Status & Logout */}
        <div className="space-y-2.5">
          <div className="rounded-xl bg-[#7B75C9] border border-[#80A4D4]/45 p-3 text-xs space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[#EAF7ED]">Bed Terisi</span>
              <span className="font-bold text-white">
                {bedOccupiedCount}/{TOTAL_BEDS}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#EAF7ED] inline-flex items-center gap-1">
                <Snowflake className="w-3 h-3 text-[#9FE2EE]" />
                Chiller (2°C)
              </span>
              <span className="font-bold text-white">
                {chillerOccupiedCount}/{TOTAL_CHILLERS}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setShowSatusehatModal(true)}
              title="Klik untuk melihat status & log transaksi FHIR R4 SATUSEHAT"
              className="w-full pt-1.5 mt-1 border-t border-[#80A4D4]/35 flex items-center justify-between text-[11px] hover:opacity-85 transition cursor-pointer"
            >
              <span className="text-[#EAF7ED] inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#80A4D4]" />
                SATUSEHAT
              </span>
              <span className="font-semibold text-[#9FE2EE]">
                {satusehatStatus?.hasLiveCredentials ? satusehatStatus.envName : 'FHIR R4 Aktif'}
              </span>
            </button>
          </div>

          <div className="flex gap-2">
            <button
              onClick={resetDemoData}
              title="Reset Data Contoh"
              className="flex-1 py-2 px-2.5 rounded-lg border border-[#80A4D4]/50 bg-[#7B75C9] text-[#EAF7ED] hover:bg-[#625CB3] hover:text-white text-xs font-medium flex items-center justify-center gap-1 transition cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
            <button
              onClick={logout}
              className="flex-1 py-2 px-2.5 rounded-lg bg-[#9FE2EE] hover:bg-[#C48176] text-[#2A3B63] text-xs font-bold flex items-center justify-center gap-1 transition cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Keluar
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="no-print flex-1 flex flex-col min-w-0 relative z-10">
        {/* Top Header */}
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b-2 border-[#B8D4E8] px-4 sm:px-6 py-3 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <HospitalLogo className="lg:hidden w-9 h-9 shrink-0" />
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#7B75C9] truncate">
                  {HOSPITAL_INFO.shortName} · {currentUser.unit}
                </p>
                <h2 className="text-sm sm:text-base font-bold text-[#2A3B63] truncate">
                  {activeRoleMeta.title}
                </h2>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {(role === 'petugas' || role === 'kepala') && allEmptySlots.length > 0 && (
                <button
                  onClick={() => setAdmitModal({ slotId: allEmptySlots[0], order: null })}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#7B75C9] text-white text-xs font-semibold hover:bg-[#2A3B63] transition cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span className="hidden sm:inline">Terima Jenazah Baru</span>
                  <span className="sm:hidden">Terima</span>
                </button>
              )}

              <button
                onClick={logout}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 text-xs font-medium transition cursor-pointer"
                title="Keluar dan ganti akun/role"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Ganti Role / Keluar</span>
              </button>
            </div>
          </div>

          {/* Mobile Navigation */}
          <div className="flex lg:hidden items-center gap-1.5 overflow-x-auto pt-1 border-t border-slate-100">
            {visibleNavItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition cursor-pointer ${
                    active
                      ? 'bg-slate-900 text-white'
                      : 'bg-white text-slate-600 border border-slate-200'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 p-4 sm:p-6 space-y-5 max-w-[1440px] w-full mx-auto">
          {/* Active User & Role Info Strip */}
          <div className="rounded-xl bg-white border border-slate-200 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-7 h-7 rounded-lg bg-slate-100 text-[#2A3B63] flex items-center justify-center shrink-0">
                {ROLE_ICONS[role]}
              </span>
              <p className="text-slate-700">
                <strong className="text-slate-900">
                  {currentUser.displayName} ({activeRoleMeta.label})
                </strong>
              </p>
            </div>
            <span className="text-[11px] font-medium text-slate-500 shrink-0">
              {currentUser.nip}
            </span>
          </div>

          {/* === ACTIVE TAB CONTENT (Smooth View Entrance) === */}
          <div key={activeTab} className="animate-view-enter space-y-5">
          {/* === TAB: DASHBOARD KHUSUS ROLE === */}
          {activeTab === 'dashboard' && (
            <RoleDashboard
              mapMode={mapMode}
              setMapMode={setMapMode}
              bedFilter={bedFilter}
              setBedFilter={setBedFilter}
              selectedSlotId={selectedSlotId ?? admitModal?.slotId ?? null}
              onSelectSlot={handleSelectSlot}
              onOpenAdmitModal={(slotId, order) => setAdmitModal({ slotId, order })}
              onOpenPrint={(corpse, docType) => setPrintState({ corpse, docType })}
            />
          )}

          {/* === TAB: PETA VISUAL 10 BED & 4 CHILLER (STATIS POV ATAS) === */}
          {activeTab === 'peta' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-slate-900">
                    Peta Bed &amp; Chiller
                  </h3>
                  <p className="text-xs text-slate-500">
                    {emptyBedSlots.length} Bed kosong · {emptyChillerSlots.length} Chiller 2°C
                    kosong
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {(
                    [
                      ['all', 'Semua (13)'],
                      ['occupied', 'Terisi'],
                      ['empty', 'Kosong'],
                      ['chiller', 'Chiller (3)'],
                      ['infectious', 'Infeksius'],
                    ] as const
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      onClick={() => setBedFilter(key)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
                        bedFilter === key
                          ? 'bg-slate-900 text-white'
                          : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {label}
                    </button>
                  ))}

                  <div className="inline-flex items-center p-0.5 rounded-lg bg-slate-100 border border-slate-200">
                    <button
                      onClick={() => setMapMode('3d')}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition cursor-pointer ${
                        mapMode === '3d'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <Box className="w-3.5 h-3.5" />
                      3D
                    </button>
                    <button
                      onClick={() => setMapMode('2d')}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition cursor-pointer ${
                        mapMode === '2d'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <LayoutGrid className="w-3.5 h-3.5" />
                      2D
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 bg-white border border-slate-200 rounded-xl px-3 py-2 shadow-xs">
                <div className="flex flex-wrap items-center gap-1.5">
                  {rooms.map((rm) => (
                    <button
                      key={rm.id}
                      onClick={() => setActiveRoomId(rm.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                        rm.id === activeRoom.id
                          ? 'bg-[#7B75C9] text-white shadow-xs'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {rm.name} ({rm.bedSlots.length}B · {rm.chillerSlots.length}C)
                    </button>
                  ))}
                  <button
                    onClick={addRoom}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold border border-dashed border-[#7B75C9] text-[#5B55A8] hover:bg-[#7B75C9]/10 transition cursor-pointer"
                  >
                    + Tambah Ruangan
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    onClick={() => addBedToRoom(activeRoom.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 transition cursor-pointer"
                  >
                    + Tambah Bed
                  </button>
                  <button
                    onClick={() => addChillerToRoom(activeRoom.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-cyan-50 text-cyan-800 border border-cyan-200 hover:bg-cyan-100 transition cursor-pointer"
                  >
                    + Tambah Chiller
                  </button>
                </div>
              </div>

              <div key={mapMode} className="animate-view-enter">
                {mapMode === '3d' ? (
                  <ViewerErrorBoundary onFallback2D={() => setMapMode('2d')}>
                    <Suspense
                      fallback={
                        <div className="h-[520px] rounded-2xl bg-slate-100 border border-slate-200 flex items-center justify-center text-xs text-slate-500 animate-pulse">
                          Memuat peta visual 3D kamar jenazah...
                        </div>
                      }
                    >
                      <Morgue3DViewer
                        corpses={corpses}
                        selectedSlotId={selectedSlotId ?? admitModal?.slotId ?? null}
                        filterStatus={bedFilter}
                        onSelectSlot={handleSelectSlot}
                        onSwitchTo2D={() => setMapMode('2d')}
                        roomId={activeRoom.id}
                        bedSlots={activeRoom.bedSlots}
                        chillerSlots={activeRoom.chillerSlots}
                      />
                    </Suspense>
                  </ViewerErrorBoundary>
                ) : (
                  <BedGrid2D
                    corpses={corpses}
                    selectedSlotId={selectedSlotId ?? admitModal?.slotId ?? null}
                    filterStatus={bedFilter}
                    onSelectSlot={handleSelectSlot}
                    bedSlots={activeRoom.bedSlots}
                    chillerSlots={activeRoom.chillerSlots}
                  />
                )}
              </div>

              {/* Quick Strip of all 10 Beds + 4 Chillers */}
              {mapMode === '3d' && (
                <div className="rounded-xl bg-white border border-slate-200 p-4 space-y-2.5">
                  <p className="text-xs font-semibold text-slate-700">
                    Akses Cepat 10 Bed &amp; 3 Chiller Pendingin
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-7 gap-2">
                    {[...BED_SLOTS, ...CHILLER_SLOTS.map((c) => c.id)].map((sid) => {
                      const occ = getSlotOccupant(sid);
                      const isCh = isChillerSlot(sid);
                      return (
                        <button
                          key={sid}
                          onClick={() => handleSelectSlot(sid)}
                          className={`motion-card px-2.5 py-2 rounded-lg border text-left cursor-pointer ${
                            occ
                              ? occ.infeksius
                                ? 'bg-red-50/70 border-red-200 hover:border-red-400'
                                : isCh
                                  ? 'bg-sky-50/70 border-sky-200 hover:border-sky-400'
                                  : 'bg-[#E0FAFF] border-[#B8D4E8] hover:border-[#80A4D4]'
                              : isCh
                                ? 'bg-white border-dashed border-slate-300 hover:bg-sky-50/40'
                                : 'bg-white border-dashed border-slate-300 hover:bg-slate-50'
                          }`}
                        >
                          <p className="text-[11px] font-semibold text-slate-900 flex items-center gap-1">
                            {isCh && <Snowflake className="w-3 h-3 text-sky-600" />}
                            {sid}
                          </p>
                          <p className="text-[10px] truncate text-slate-500 mt-0.5">
                            {occ ? occ.nama.replace(/^(Tn\.|Ny\.)\s*/i, '') : 'Kosong'}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* === TAB: PENERIMAAN & ORDER RUANGAN === */}
          {activeTab === 'penerimaan' && (
            <IntakeOrdersView
              onOpenAdmitModal={(slotId, order) => setAdmitModal({ slotId, order })}
              onSelectSlot={handleSelectSlot}
            />
          )}

          {/* === TAB: PEMULASARAAN & VALIDASI KASIR === */}
          {activeTab === 'pemulasaraan' && (
            <ProceduresBillingView
              onOpenPrint={(corpse, docType) => setPrintState({ corpse, docType })}
            />
          )}

          {/* === TAB: DOKUMEN & MEDIS === */}
          {activeTab === 'dokumen' && (
            <DocumentsMedicalView
              onOpenPrint={(corpse, docType) => setPrintState({ corpse, docType })}
            />
          )}

          {/* === TAB: LAPORAN RINGKAS === */}
          {activeTab === 'laporan' && (
            <SummaryReportsView
              onSelectSlot={handleSelectSlot}
              onOpenPrint={(corpse, docType) => setPrintState({ corpse, docType })}
            />
          )}
          </div>
        </main>
      </div>

      {/* Modals */}
      {selectedOccupant && (
        <BedDetailModal
          key={selectedOccupant.id}
          corpse={selectedOccupant}
          onClose={() => setSelectedSlotId(null)}
          onSlotMoved={(newSlotId) => setSelectedSlotId(newSlotId)}
          onOpenPrint={(corpse, docType) => setPrintState({ corpse, docType })}
        />
      )}

      {admitModal && (
        <AdmitCorpseModal
          initialSlotId={admitModal.slotId}
          prefillOrder={admitModal.order}
          onClose={() => setAdmitModal(null)}
        />
      )}

      {printState && syncedPrintCorpse && (
        <PrintableDocumentModal
          corpse={syncedPrintCorpse}
          docType={printState.docType}
          onClose={() => setPrintState(null)}
        />
      )}

      {showSatusehatModal && <SatusehatModal onClose={() => setShowSatusehatModal(false)} />}

      {/* Floating Toast */}
      {toast && (
        <div className="no-print fixed bottom-5 right-5 z-50 max-w-sm">
          <div
            key={toast.text}
            className={`animate-toast-in px-4 py-3 rounded-xl shadow-lg border text-xs font-medium flex items-center gap-2.5 ${
              toast.tone === 'success'
                ? 'bg-slate-900 text-white border-slate-700'
                : toast.tone === 'warning'
                  ? 'bg-amber-600 text-white border-amber-500'
                  : 'bg-[#7B75C9] text-white border-[#2A3B63]'
            }`}
          >
            <CheckCircle2 className="w-4 h-4 text-[#80A4D4] shrink-0" />
            <span>{toast.text}</span>
          </div>
        </div>
      )}
    </div>
  );
};

export function App() {
  return (
    <MorgueProvider>
      <MorgueDashboardShell />
    </MorgueProvider>
  );
}

export default App;
