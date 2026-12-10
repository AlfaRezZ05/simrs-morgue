import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  BedDouble,
  Box,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  LayoutGrid,
  Lock,
  Plus,
  RotateCcw,
  Shield,
  Stethoscope,
  UserCheck,
  UserPlus,
  Users,
  Wallet,
} from 'lucide-react';
import { MorgueProvider, useMorgue } from './context/MorgueContext';
import { ROLES, TOTAL_BEDS, isPaymentValidated } from './data/seedData';
import { CorpseRecord, NavTab, PrintDocType, RoleId, TransferOrder } from './types/morgue';
import { Morgue3DViewer } from './components/Morgue3DViewer';
import { BedGrid2D } from './components/BedGrid2D';
import { BedDetailModal } from './components/BedDetailModal';
import { AdmitCorpseModal } from './components/AdmitCorpseModal';
import { IntakeOrdersView } from './components/IntakeOrdersView';
import { ProceduresBillingView } from './components/ProceduresBillingView';
import { DocumentsMedicalView } from './components/DocumentsMedicalView';
import { SummaryReportsView } from './components/SummaryReportsView';
import { PrintableDocumentModal } from './components/PrintableDocumentModal';

const ROLE_ICONS: Record<RoleId, React.ReactNode> = {
  petugas: <BedDouble className="w-3.5 h-3.5" />,
  dokter: <Stethoscope className="w-3.5 h-3.5" />,
  admin: <UserCheck className="w-3.5 h-3.5" />,
  kepala: <Shield className="w-3.5 h-3.5" />,
  perawat: <Users className="w-3.5 h-3.5" />,
  kasir: <Wallet className="w-3.5 h-3.5" />,
};

const MorgueDashboardShell: React.FC = () => {
  const {
    role,
    setRole,
    activeTab,
    setActiveTab,
    corpses,
    orders,
    toast,
    getBedOccupant,
    emptyBedIds,
    resetDemoData,
  } = useMorgue();

  const [mapMode, setMapMode] = useState<'3d' | '2d'>('3d');
  const [bedFilter, setBedFilter] = useState<
    'all' | 'occupied' | 'empty' | 'infectious' | 'waiting_cashier'
  >('all');
  const [selectedBedId, setSelectedBedId] = useState<number | null>(null);
  const [admitModal, setAdmitModal] = useState<{
    bedId: number;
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

  // Live metrics
  const activeCorpses = useMemo(
    () => corpses.filter((c) => c.bedId !== null && c.status !== 'sudah_pulang'),
    [corpses]
  );
  const occupiedCount = activeCorpses.length;
  const emptyCount = emptyBedIds.length;
  const infectiousCount = activeCorpses.filter((c) => c.infeksius).length;
  const waitingCashierCount = activeCorpses.filter(
    (c) => !isPaymentValidated(c.kasir.statusPembayaran)
  ).length;
  const pendingOrdersCount = orders.filter((o) => o.status === 'menunggu_jemput').length;
  const pendingDoctorCount = activeCorpses.filter((c) => !c.dokter.disetujui).length;

  const selectedOccupant = selectedBedId ? getBedOccupant(selectedBedId) : undefined;

  const handleSelectBed = (bedId: number) => {
    const occ = getBedOccupant(bedId);
    if (occ) {
      setSelectedBedId(bedId);
    } else {
      setSelectedBedId(null);
      setAdmitModal({ bedId, order: null });
    }
  };

  const navItems: { id: NavTab; label: string; icon: React.ReactNode; badge?: number }[] = [
    {
      id: 'peta',
      label: 'Peta 10 Bed',
      icon: <Box className="w-4 h-4" />,
      badge: occupiedCount,
    },
    {
      id: 'penerimaan',
      label: 'Penerimaan & Order',
      icon: <UserPlus className="w-4 h-4" />,
      badge: pendingOrdersCount > 0 ? pendingOrdersCount : undefined,
    },
    {
      id: 'pemulasaraan',
      label: 'Pemulasaraan & Kasir',
      icon: <ClipboardCheck className="w-4 h-4" />,
      badge: waitingCashierCount > 0 ? waitingCashierCount : undefined,
    },
    {
      id: 'dokumen',
      label: 'Dokumen & Medis',
      icon: <FileText className="w-4 h-4" />,
      badge: pendingDoctorCount > 0 ? pendingDoctorCount : undefined,
    },
    {
      id: 'laporan',
      label: 'Laporan Ringkas',
      icon: <BarChart3 className="w-4 h-4" />,
    },
  ];

  // Keep printed record synced if updated while modal closed/open
  const syncedPrintCorpse = printState
    ? corpses.find((c) => c.id === printState.corpse.id) ?? printState.corpse
    : null;

  return (
    <div className="min-h-screen bg-[#F5F2FF] text-[#17172B] flex flex-col lg:flex-row">
      {/* Left Sidebar (Primary Dark #17172B) — Desktop */}
      <aside className="no-print hidden lg:flex lg:w-64 lg:flex-col bg-[#17172B] text-white shrink-0 sticky top-0 h-screen justify-between p-5">
        <div className="space-y-7">
          {/* Brand Logo */}
          <div className="flex items-center gap-3 px-1">
            <div className="w-11 h-11 rounded-2xl bg-[#34346A] border border-[#6565A8] flex items-center justify-center shadow-md shrink-0">
              <BedDouble className="w-5 h-5 text-[#D7D5FF]" />
            </div>
            <div className="min-w-0">
              <h1 className="text-sm font-bold leading-tight text-white">SIMRS Kamar Jenazah</h1>
              <p className="text-[11px] text-[#A5A5DF] truncate">RSU Harapan Medika</p>
            </div>
          </div>

          {/* Menu Items */}
          <nav className="space-y-1.5">
            <p className="px-3 text-[10px] font-semibold uppercase tracking-widest text-[#A5A5DF]/80 mb-2">
              Menu Operasional
            </p>
            {navItems.map((item) => {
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
                  <span className="flex items-center gap-2.5">
                    {item.icon}
                    <span>{item.label}</span>
                  </span>
                  {item.badge !== undefined && (
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                        active ? 'bg-white text-[#17172B]' : 'bg-[#34346A] text-[#D7D5FF]'
                      }`}
                    >
                      {item.id === 'peta' ? `${item.badge}/${TOTAL_BEDS}` : item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Status Card */}
        <div className="space-y-3">
          <div className="rounded-2xl bg-[#34346A]/70 border border-[#6565A8]/50 p-3.5 text-xs space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[#D7D5FF] font-medium">Okupansi 10 Bed</span>
              <span className="font-bold text-white">
                {occupiedCount}/{TOTAL_BEDS}
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-[#17172B] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#A5A5DF] transition-all duration-300"
                style={{ width: `${(occupiedCount / TOTAL_BEDS) * 100}%` }}
              />
            </div>
            <p className="text-[11px] text-[#A5A5DF]">
              {emptyCount} bed tersedia · Suhu 4°C stabil
            </p>
          </div>

          <button
            onClick={resetDemoData}
            className="w-full py-2 px-3 rounded-full border border-[#6565A8]/70 text-[#D7D5FF] hover:bg-[#34346A] text-xs font-medium flex items-center justify-center gap-1.5 transition cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Data Contoh
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="no-print flex-1 flex flex-col min-w-0">
        {/* Top Bar with 1-Click 6-Role Switcher */}
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#D7D5FF] px-4 sm:px-6 py-3 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="lg:hidden w-9 h-9 rounded-xl bg-[#17172B] text-[#D7D5FF] flex items-center justify-center">
                <BedDouble className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6565A8]">
                  Pindah Role Cepat (1-Klik) · Uji Tampilan 6 Petugas
                </p>
                <h2 className="text-sm sm:text-base font-bold text-[#17172B]">
                  {activeRoleMeta.label} —{' '}
                  <span className="font-medium text-[#6565A8]">{activeRoleMeta.title}</span>
                </h2>
              </div>
            </div>

            {emptyCount > 0 && (
              <button
                onClick={() => setAdmitModal({ bedId: emptyBedIds[0], order: null })}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#34346A] text-white text-xs font-semibold hover:bg-[#6565A8] shadow-xs transition cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Terima Jenazah Baru
              </button>
            )}
          </div>

          {/* 1-Click 6-Role Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {ROLES.map((r) => {
              const active = r.id === role;
              return (
                <button
                  key={r.id}
                  onClick={() => setRole(r.id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                    active
                      ? 'bg-[#34346A] text-white shadow-xs'
                      : 'bg-[#F5F2FF] text-[#34346A] border border-[#D7D5FF] hover:bg-[#D7D5FF]'
                  }`}
                >
                  {ROLE_ICONS[r.id]}
                  <span>{r.shortLabel}</span>
                </button>
              );
            })}
          </div>

          {/* Mobile Navigation Pills */}
          <div className="flex lg:hidden items-center gap-1.5 overflow-x-auto pt-1 border-t border-[#F5F2FF]">
            {navItems.map((item) => {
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
          {/* Active Role Guidance Banner */}
          <div className="rounded-2xl bg-[#D7D5FF]/55 border border-[#A5A5DF] px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-8 h-8 rounded-xl bg-[#34346A] text-white flex items-center justify-center shrink-0">
                {ROLE_ICONS[role]}
              </span>
              <p className="text-[#17172B]">
                <strong className="text-[#34346A]">Tugas {activeRoleMeta.label}:</strong>{' '}
                {activeRoleMeta.accentNote}
              </p>
            </div>
            {activeTab !== activeRoleMeta.defaultTab && (
              <button
                onClick={() => setActiveTab(activeRoleMeta.defaultTab)}
                className="px-3.5 py-1.5 rounded-full bg-[#34346A] text-white font-semibold hover:bg-[#6565A8] transition shrink-0 cursor-pointer"
              >
                Buka Menu Utama {activeRoleMeta.shortLabel} →
              </button>
            )}
          </div>

          {/* === TAB 1: PETA VISUAL 10 BED (3D & 2D) === */}
          {activeTab === 'peta' && (
            <div className="space-y-5">
              {/* Top 4 KPI Summary Cards */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
                <button
                  onClick={() => setBedFilter(bedFilter === 'occupied' ? 'all' : 'occupied')}
                  className={`text-left rounded-2xl bg-white p-4 border transition cursor-pointer shadow-xs hover:shadow-md ${
                    bedFilter === 'occupied'
                      ? 'border-[#34346A] ring-2 ring-[#D7D5FF]'
                      : 'border-[#A5A5DF]/70'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-[#6565A8]">Bed Terisi</span>
                    <div className="w-9 h-9 rounded-xl bg-[#D7D5FF] text-[#34346A] flex items-center justify-center">
                      <BedDouble className="w-4 h-4" />
                    </div>
                  </div>
                  <p className="text-2xl font-bold text-[#17172B] mt-2">
                    {occupiedCount}{' '}
                    <span className="text-sm font-medium text-[#6565A8]">/ {TOTAL_BEDS}</span>
                  </p>
                  <p className="text-[11px] text-[#6565A8] mt-0.5">Klik untuk saring bed terisi</p>
                </button>

                <button
                  onClick={() => setBedFilter(bedFilter === 'empty' ? 'all' : 'empty')}
                  className={`text-left rounded-2xl bg-white p-4 border transition cursor-pointer shadow-xs hover:shadow-md ${
                    bedFilter === 'empty'
                      ? 'border-[#34346A] ring-2 ring-[#D7D5FF]'
                      : 'border-[#A5A5DF]/70'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-[#6565A8]">Kosong / Tersedia</span>
                    <div className="w-9 h-9 rounded-xl bg-[#F5F2FF] border border-[#D7D5FF] text-[#6565A8] flex items-center justify-center">
                      <CheckCircle2 className="w-4 h-4" />
                    </div>
                  </div>
                  <p className="text-2xl font-bold text-[#17172B] mt-2">{emptyCount}</p>
                  <p className="text-[11px] text-[#6565A8] mt-0.5">Siap terima jenazah baru</p>
                </button>

                <button
                  onClick={() => setBedFilter(bedFilter === 'infectious' ? 'all' : 'infectious')}
                  className={`text-left rounded-2xl bg-white p-4 border transition cursor-pointer shadow-xs hover:shadow-md ${
                    bedFilter === 'infectious'
                      ? 'border-rose-500 ring-2 ring-rose-200'
                      : 'border-[#A5A5DF]/70'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-[#6565A8]">Kasus Menular</span>
                    <div className="w-9 h-9 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center">
                      <AlertTriangle className="w-4 h-4" />
                    </div>
                  </div>
                  <p className="text-2xl font-bold text-rose-700 mt-2">{infectiousCount}</p>
                  <p className="text-[11px] text-rose-600 mt-0.5">Protokol APD & isolasi</p>
                </button>

                <button
                  onClick={() =>
                    setBedFilter(bedFilter === 'waiting_cashier' ? 'all' : 'waiting_cashier')
                  }
                  className={`text-left rounded-2xl bg-white p-4 border transition cursor-pointer shadow-xs hover:shadow-md ${
                    bedFilter === 'waiting_cashier'
                      ? 'border-amber-500 ring-2 ring-amber-200'
                      : 'border-[#A5A5DF]/70'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-[#6565A8]">Menunggu Kasir</span>
                    <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
                      <Lock className="w-4 h-4" />
                    </div>
                  </div>
                  <p className="text-2xl font-bold text-amber-700 mt-2">{waitingCashierCount}</p>
                  <p className="text-[11px] text-amber-700 mt-0.5">Surat jalan masih terkunci</p>
                </button>
              </div>

              {/* Section Header + 3D / 2D Switcher + Quick Filters */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-[#17172B]">
                    Peta Visual 10 Bed / Loker Jenazah Interaktif
                  </h3>
                  <p className="text-xs text-[#6565A8]">
                    Klik bed terisi untuk lihat detail & aksi cepat, atau klik bed kosong untuk
                    penerimaan baru.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {bedFilter !== 'all' && (
                    <button
                      onClick={() => setBedFilter('all')}
                      className="px-3 py-1.5 rounded-full text-xs font-semibold bg-[#D7D5FF] text-[#17172B] hover:bg-[#A5A5DF] cursor-pointer"
                    >
                      Tampilkan Semua (10)
                    </button>
                  )}

                  {/* 3D <-> 2D Pill Toggle */}
                  <div className="inline-flex items-center p-1 rounded-full bg-white border border-[#A5A5DF] shadow-xs">
                    <button
                      onClick={() => setMapMode('3d')}
                      className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                        mapMode === '3d'
                          ? 'bg-[#34346A] text-white shadow-xs'
                          : 'text-[#6565A8] hover:text-[#17172B]'
                      }`}
                    >
                      <Box className="w-3.5 h-3.5" />
                      Ruangan 3D
                    </button>
                    <button
                      onClick={() => setMapMode('2d')}
                      className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                        mapMode === '2d'
                          ? 'bg-[#34346A] text-white shadow-xs'
                          : 'text-[#6565A8] hover:text-[#17172B]'
                      }`}
                    >
                      <LayoutGrid className="w-3.5 h-3.5" />
                      Grid Kartu 2D
                    </button>
                  </div>
                </div>
              </div>

              {/* 3D Interactive Room OR 2D Card Grid */}
              {mapMode === '3d' ? (
                <Morgue3DViewer
                  corpses={corpses}
                  selectedBedId={selectedBedId}
                  filterStatus={bedFilter}
                  onSelectBed={handleSelectBed}
                  onSwitchTo2D={() => setMapMode('2d')}
                />
              ) : (
                <BedGrid2D
                  corpses={corpses}
                  selectedBedId={selectedBedId}
                  filterStatus={bedFilter}
                  onSelectBed={handleSelectBed}
                />
              )}

              {/* Compact Quick-Strip under 3D showing occupied beds for instant 1-tap access */}
              {mapMode === '3d' && (
                <div className="rounded-2xl bg-white border border-[#D7D5FF] p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold text-[#34346A]">
                      Akses Cepat 10 Bed (Klik untuk Buka Detail / Isi Bed)
                    </p>
                    <span className="text-[11px] text-[#6565A8]">
                      Sinkron otomatis dengan tampilan 3D di atas
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-10 gap-2">
                    {Array.from({ length: TOTAL_BEDS }, (_, idx) => {
                      const id = idx + 1;
                      const occ = getBedOccupant(id);
                      const paid = occ ? isPaymentValidated(occ.kasir.statusPembayaran) : false;
                      return (
                        <button
                          key={id}
                          onClick={() => handleSelectBed(id)}
                          className={`px-2.5 py-2 rounded-xl border text-left transition cursor-pointer ${
                            occ
                              ? occ.infeksius
                                ? 'bg-rose-50 border-rose-300 hover:border-rose-500'
                                : occ.status === 'siap_pulang' && !paid
                                  ? 'bg-amber-50 border-amber-300 hover:border-amber-500'
                                  : 'bg-[#F5F2FF] border-[#A5A5DF] hover:border-[#34346A]'
                              : 'bg-white border-dashed border-[#A5A5DF] hover:bg-[#FAF9FF]'
                          }`}
                        >
                          <p className="text-[11px] font-bold text-[#17172B]">
                            Bed {String(id).padStart(2, '0')}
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

          {/* === TAB 2: PENERIMAAN & ORDER RUANGAN === */}
          {activeTab === 'penerimaan' && (
            <IntakeOrdersView
              onOpenAdmitModal={(bedId, order) => setAdmitModal({ bedId, order })}
              onSelectBed={handleSelectBed}
            />
          )}

          {/* === TAB 3: PEMULASARAAN & VALIDASI KASIR === */}
          {activeTab === 'pemulasaraan' && (
            <ProceduresBillingView
              onOpenPrint={(corpse, docType) => setPrintState({ corpse, docType })}
            />
          )}

          {/* === TAB 4: DOKUMEN & MEDIS (DOKTER & ADMIN) === */}
          {activeTab === 'dokumen' && (
            <DocumentsMedicalView
              onOpenPrint={(corpse, docType) => setPrintState({ corpse, docType })}
            />
          )}

          {/* === TAB 5: LAPORAN RINGKAS === */}
          {activeTab === 'laporan' && (
            <SummaryReportsView
              onSelectBed={handleSelectBed}
              onOpenPrint={(corpse, docType) => setPrintState({ corpse, docType })}
            />
          )}
        </main>
      </div>

      {/* Interactive Modals */}
      {selectedOccupant && (
        <BedDetailModal
          key={selectedOccupant.id}
          corpse={selectedOccupant}
          onClose={() => setSelectedBedId(null)}
          onBedMoved={(newBedId) => setSelectedBedId(newBedId)}
          onOpenPrint={(corpse, docType) => setPrintState({ corpse, docType })}
        />
      )}

      {admitModal && (
        <AdmitCorpseModal
          initialBedId={admitModal.bedId}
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

      {/* Floating Toast Notification */}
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
