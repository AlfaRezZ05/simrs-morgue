import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  BedDouble,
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
import { Morgue3DViewer } from './components/Morgue3DViewer';
import { BedGrid2D } from './components/BedGrid2D';
import { BedDetailModal } from './components/BedDetailModal';
import { AdmitCorpseModal } from './components/AdmitCorpseModal';
import { IntakeOrdersView } from './components/IntakeOrdersView';
import { ProceduresBillingView } from './components/ProceduresBillingView';
import { DocumentsMedicalView } from './components/DocumentsMedicalView';
import { SummaryReportsView } from './components/SummaryReportsView';
import { PrintableDocumentModal } from './components/PrintableDocumentModal';
import { SatusehatModal } from './components/SatusehatModal';

const ROLE_ICONS: Record<RoleId, React.ReactNode> = {
  petugas: <BedDouble className="w-4 h-4" />,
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
  } = useMorgue();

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
    <div className="min-h-screen bg-[#F5F2FF] text-[#17172B] flex flex-col lg:flex-row">
      {/* Left Sidebar (Primary Dark #17172B) — Desktop */}
      <aside className="no-print hidden lg:flex lg:w-64 lg:flex-col bg-[#17172B] text-white shrink-0 sticky top-0 h-screen justify-between p-5">
        <div className="space-y-6">
          {/* Hospital Brand */}
          <div className="flex items-center gap-3 px-1">
            <div className="w-11 h-11 rounded-2xl bg-[#34346A] border border-[#6565A8] flex items-center justify-center shadow-md shrink-0">
              <BedDouble className="w-5 h-5 text-[#D7D5FF]" />
            </div>
            <div className="min-w-0">
              <h1 className="text-sm font-bold leading-tight text-white">
                {HOSPITAL_INFO.shortName}
              </h1>
              <p className="text-[11px] text-[#A5A5DF] truncate">SIMRS Kamar Jenazah</p>
            </div>
          </div>

          {/* Logged-in Account Badge */}
          <div className="rounded-2xl bg-[#34346A]/65 border border-[#6565A8]/50 p-3 space-y-1">
            <div className="flex items-center gap-2">
              <span className="w-7 h-7 rounded-xl bg-[#6565A8] text-white flex items-center justify-center shrink-0">
                {ROLE_ICONS[role]}
              </span>
              <div className="min-w-0">
                <p className="text-xs font-bold text-white truncate">{currentUser.displayName}</p>
                <p className="text-[10px] text-[#D7D5FF] truncate">{activeRoleMeta.label}</p>
              </div>
            </div>
            <p className="text-[10px] text-[#A5A5DF] pt-1 flex items-center gap-1">
              <ShieldCheck className="w-3 h-3 text-emerald-400 shrink-0" />
              Sesi aman · Masuk {currentUser.loginAt}
            </p>
          </div>

          {/* Role-Tailored Menu */}
          <nav className="space-y-1.5">
            <p className="px-3 text-[10px] font-semibold uppercase tracking-widest text-[#A5A5DF]/80 mb-2">
              Menu {activeRoleMeta.shortLabel}
            </p>
            {visibleNavItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl text-xs font-semibold transition cursor-pointer ${
                    active
                      ? 'bg-[#6565A8] text-white shadow-sm'
                      : 'text-[#D7D5FF] hover:bg-[#34346A]/80 hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    {item.icon}
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.badge !== undefined && (
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-bold shrink-0 ${
                        active ? 'bg-white text-[#17172B]' : 'bg-[#34346A] text-[#D7D5FF]'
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
          <div className="rounded-2xl bg-[#34346A]/55 border border-[#6565A8]/40 p-3 text-xs space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[#D7D5FF]">Bed Terisi</span>
              <span className="font-bold text-white">
                {bedOccupiedCount}/{TOTAL_BEDS}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-cyan-200 inline-flex items-center gap-1">
                <Snowflake className="w-3 h-3" />
                Chiller (2°C)
              </span>
              <span className="font-bold text-cyan-200">
                {chillerOccupiedCount}/{TOTAL_CHILLERS}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setShowSatusehatModal(true)}
              title="Klik untuk melihat status & log transaksi FHIR R4 SATUSEHAT"
              className="w-full pt-1.5 mt-1 border-t border-[#6565A8]/40 flex items-center justify-between text-[11px] hover:opacity-90 transition cursor-pointer"
            >
              <span className="text-emerald-300 inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                SATUSEHAT
              </span>
              <span className="font-semibold text-emerald-200">
                {satusehatStatus?.hasLiveCredentials ? satusehatStatus.envName : 'FHIR R4 Aktif'}
              </span>
            </button>
          </div>

          <div className="flex gap-2">
            <button
              onClick={resetDemoData}
              title="Reset Data Contoh"
              className="flex-1 py-2 px-2.5 rounded-full border border-[#6565A8]/70 text-[#D7D5FF] hover:bg-[#34346A] text-xs font-medium flex items-center justify-center gap-1 transition cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
            <button
              onClick={logout}
              className="flex-1 py-2 px-2.5 rounded-full bg-rose-600/85 hover:bg-rose-600 text-white text-xs font-semibold flex items-center justify-center gap-1 transition cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Keluar
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="no-print flex-1 flex flex-col min-w-0">
        {/* Top Header */}
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#D7D5FF] px-4 sm:px-6 py-3 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="lg:hidden w-9 h-9 rounded-xl bg-[#17172B] text-[#D7D5FF] flex items-center justify-center shrink-0">
                <BedDouble className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6565A8] truncate">
                  {HOSPITAL_INFO.shortName} · {currentUser.unit}
                </p>
                <h2 className="text-sm sm:text-base font-bold text-[#17172B] truncate">
                  {activeRoleMeta.title}
                </h2>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {(role === 'petugas' || role === 'kepala') && allEmptySlots.length > 0 && (
                <button
                  onClick={() => setAdmitModal({ slotId: allEmptySlots[0], order: null })}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#34346A] text-white text-xs font-semibold hover:bg-[#6565A8] shadow-xs transition cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span className="hidden sm:inline">Terima Jenazah Baru</span>
                  <span className="sm:hidden">Terima</span>
                </button>
              )}

              <button
                onClick={logout}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[#A5A5DF] bg-[#F5F2FF] text-[#34346A] hover:bg-[#D7D5FF] text-xs font-semibold transition cursor-pointer"
                title="Keluar dan ganti akun/role"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Ganti Role / Keluar</span>
              </button>
            </div>
          </div>

          {/* Mobile Navigation Pills */}
          <div className="flex lg:hidden items-center gap-1.5 overflow-x-auto pt-1 border-t border-[#F5F2FF]">
            {visibleNavItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                    active
                      ? 'bg-[#17172B] text-white'
                      : 'bg-white text-[#6565A8] border border-[#D7D5FF]'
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
          {/* Active User & Role Guidance Banner */}
          <div className="rounded-2xl bg-[#D7D5FF]/55 border border-[#A5A5DF] px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-8 h-8 rounded-xl bg-[#34346A] text-white flex items-center justify-center shrink-0">
                {ROLE_ICONS[role]}
              </span>
              <p className="text-[#17172B]">
                <strong className="text-[#34346A]">
                  {currentUser.displayName} ({activeRoleMeta.label}):
                </strong>{' '}
                {activeRoleMeta.accentNote}
              </p>
            </div>
            <span className="text-[11px] font-medium text-[#34346A] shrink-0">
              {currentUser.nip}
            </span>
          </div>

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
                  <h3 className="text-base sm:text-lg font-bold text-[#17172B]">
                    Peta Visual 10 Bed &amp; 4 Chiller Pendingin (POV Atas Statis)
                  </h3>
                  <p className="text-xs text-[#6565A8]">
                    {emptyBedSlots.length} Bed kosong · {emptyChillerSlots.length} Chiller 2°C
                    kosong · Klik unit untuk animasi detail
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {(
                    [
                      ['all', 'Semua (14)'],
                      ['occupied', 'Terisi'],
                      ['empty', 'Kosong'],
                      ['chiller', 'Chiller (4)'],
                      ['infectious', 'Infeksius'],
                    ] as const
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      onClick={() => setBedFilter(key)}
                      className={`px-3 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                        bedFilter === key
                          ? 'bg-[#34346A] text-white'
                          : 'bg-white border border-[#A5A5DF] text-[#34346A] hover:bg-[#D7D5FF]/60'
                      }`}
                    >
                      {label}
                    </button>
                  ))}

                  <div className="inline-flex items-center p-1 rounded-full bg-white border border-[#A5A5DF] shadow-xs">
                    <button
                      onClick={() => setMapMode('3d')}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                        mapMode === '3d'
                          ? 'bg-[#34346A] text-white'
                          : 'text-[#6565A8] hover:text-[#17172B]'
                      }`}
                    >
                      <Box className="w-3.5 h-3.5" />
                      3D
                    </button>
                    <button
                      onClick={() => setMapMode('2d')}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                        mapMode === '2d'
                          ? 'bg-[#34346A] text-white'
                          : 'text-[#6565A8] hover:text-[#17172B]'
                      }`}
                    >
                      <LayoutGrid className="w-3.5 h-3.5" />
                      2D
                    </button>
                  </div>
                </div>
              </div>

              {mapMode === '3d' ? (
                <Morgue3DViewer
                  corpses={corpses}
                  selectedSlotId={selectedSlotId ?? admitModal?.slotId ?? null}
                  filterStatus={bedFilter}
                  onSelectSlot={handleSelectSlot}
                  onSwitchTo2D={() => setMapMode('2d')}
                />
              ) : (
                <BedGrid2D
                  corpses={corpses}
                  selectedSlotId={selectedSlotId ?? admitModal?.slotId ?? null}
                  filterStatus={bedFilter}
                  onSelectSlot={handleSelectSlot}
                />
              )}

              {/* Quick Strip of all 10 Beds + 4 Chillers */}
              {mapMode === '3d' && (
                <div className="rounded-2xl bg-white border border-[#D7D5FF] p-4 space-y-2.5">
                  <p className="text-xs font-bold text-[#34346A]">
                    Akses Cepat 10 Bed &amp; 4 Chiller Pendingin
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-7 gap-2">
                    {[...BED_SLOTS, ...CHILLER_SLOTS.map((c) => c.id)].map((sid) => {
                      const occ = getSlotOccupant(sid);
                      const isCh = isChillerSlot(sid);
                      return (
                        <button
                          key={sid}
                          onClick={() => handleSelectSlot(sid)}
                          className={`px-2.5 py-2 rounded-xl border text-left transition cursor-pointer ${
                            occ
                              ? occ.infeksius
                                ? 'bg-rose-50 border-rose-300 hover:border-rose-500'
                                : isCh
                                  ? 'bg-cyan-50 border-cyan-400 hover:border-cyan-600'
                                  : 'bg-[#F5F2FF] border-[#A5A5DF] hover:border-[#34346A]'
                              : isCh
                                ? 'bg-cyan-50/30 border-dashed border-cyan-400 hover:bg-cyan-50'
                                : 'bg-white border-dashed border-[#A5A5DF] hover:bg-[#FAF9FF]'
                          }`}
                        >
                          <p className="text-[11px] font-bold text-[#17172B] flex items-center gap-1">
                            {isCh && <Snowflake className="w-3 h-3 text-cyan-600" />}
                            {sid}
                          </p>
                          <p className="text-[10px] truncate text-[#6565A8] mt-0.5">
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
            className={`px-4 py-3 rounded-2xl shadow-xl border text-xs font-semibold flex items-center gap-2.5 ${
              toast.tone === 'success'
                ? 'bg-[#17172B] text-white border-[#6565A8]'
                : toast.tone === 'warning'
                  ? 'bg-amber-600 text-white border-amber-400'
                  : 'bg-[#34346A] text-white border-[#A5A5DF]'
            }`}
          >
            <CheckCircle2 className="w-4 h-4 text-[#D7D5FF] shrink-0" />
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
