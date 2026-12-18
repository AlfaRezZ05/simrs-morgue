import React, { Suspense, lazy } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BadgeCheck,
  Box,
  CheckCircle2,
  Clock,
  CreditCard,
  FileCheck2,
  LayoutGrid,
  Lock,
  Printer,
  Send,
  ShieldCheck,
  Snowflake,
  Stethoscope,
  Truck,
  UserCheck,
  Wallet,
} from 'lucide-react';
import { useMorgue } from '../context/MorgueContext';
import {
  CHILLER_SLOTS,
  TOTAL_BEDS,
  TOTAL_CHILLERS,
  calculateTotalCost,
  formatRupiah,
  formatSlotLabel,
  getPaymentStatusLabel,
  isChillerSlot,
  isPaymentValidated,
} from '../data/seedData';
import { CorpseRecord, PrintDocType, TransferOrder } from '../types/morgue';
import { BedGrid2D } from './BedGrid2D';
import { ViewerErrorBoundary } from './ViewerErrorBoundary';
import { MortuaryBedIcon } from './MortuaryBedIcon';
const Morgue3DViewer = lazy(() =>
  import('./Morgue3DViewer').then((m) => ({ default: m.Morgue3DViewer }))
);

interface RoleDashboardProps {
  mapMode: '3d' | '2d';
  setMapMode: (m: '3d' | '2d') => void;
  bedFilter: 'all' | 'occupied' | 'empty' | 'infectious' | 'waiting_cashier' | 'chiller';
  setBedFilter: (
    f: 'all' | 'occupied' | 'empty' | 'infectious' | 'waiting_cashier' | 'chiller'
  ) => void;
  selectedSlotId: string | null;
  onSelectSlot: (slotId: string) => void;
  onOpenAdmitModal: (slotId: string, order?: TransferOrder) => void;
  onOpenPrint: (corpse: CorpseRecord, docType: PrintDocType) => void;
}

export const RoleDashboard: React.FC<RoleDashboardProps> = ({
  mapMode,
  setMapMode,
  bedFilter,
  setBedFilter,
  selectedSlotId,
  onSelectSlot,
  onOpenAdmitModal,
  onOpenPrint,
}) => {
  const {
    role,
    corpses,
    orders,
    logs,
    emptyBedSlots,
    emptyChillerSlots,
    allEmptySlots,
    getSlotOccupant,
    setActiveTab,
    openDokumenForCorpse,
    validatePayment,
    rooms,
    activeRoomId,
    setActiveRoomId,
    addRoom,
    addBedToRoom,
    addChillerToRoom,
  } = useMorgue();

  const activeRoom = rooms.find((r) => r.id === activeRoomId) ?? rooms[0];

  const activeCorpses = corpses.filter((c) => c.slotId !== null && c.status !== 'sudah_pulang');
  const bedOccupiedCount = activeCorpses.filter((c) => !isChillerSlot(c.slotId)).length;
  const chillerOccupiedCount = activeCorpses.filter((c) => isChillerSlot(c.slotId)).length;
  const infectiousCount = activeCorpses.filter((c) => c.infeksius).length;
  const pendingOrders = orders.filter((o) => o.status === 'menunggu_jemput');
  const unpaidActive = activeCorpses.filter((c) => !isPaymentValidated(c.kasir.statusPembayaran));
  const paidActive = activeCorpses.filter((c) => isPaymentValidated(c.kasir.statusPembayaran));
  const pendingDoctor = activeCorpses.filter((c) => !c.dokter.disetujui);
  const unverifiedKtp = activeCorpses.filter((c) => !c.admin.ktpKkTerverifikasi);
  const dischargedCount = corpses.filter((c) => c.status === 'sudah_pulang').length;

  // =========================================================================
  // 1. DASHBOARD DOKTER (DPJP / FORENSIK)
  // =========================================================================
  if (role === 'dokter') {
    const approvedCount = corpses.filter((c) => c.dokter.disetujui).length;
    return (
      <div className="space-y-5">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-xl bg-white border border-slate-200 p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">Menunggu Persetujuan SKK</span>
              <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
                <Clock className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-bold text-amber-700 mt-2">{pendingDoctor.length}</p>
            <p className="text-[11px] text-amber-700 mt-0.5">Perlu tanda tangan Dokter DPJP</p>
          </div>

          <div className="rounded-xl bg-white border border-slate-200 p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">SKK Disetujui Hari Ini</span>
              <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                <FileCheck2 className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-bold text-slate-900 mt-2">{approvedCount}</p>
            <p className="text-[11px] text-emerald-700 mt-0.5">Surat Keterangan Kematian sah</p>
          </div>

          <div className="rounded-xl bg-white border border-slate-200 p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">Kasus Penyakit Menular</span>
              <div className="w-9 h-9 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center">
                <AlertTriangle className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-bold text-rose-700 mt-2">{infectiousCount}</p>
            <p className="text-[11px] text-rose-600 mt-0.5">Protokol isolasi infeksius</p>
          </div>

          <div className="rounded-xl bg-white border border-slate-200 p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">Total Jenazah di KMJ</span>
              <div className="w-9 h-9 rounded-xl bg-[#E0FAFF] text-[#2A3B63] flex items-center justify-center">
                <Stethoscope className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-bold text-slate-900 mt-2">{activeCorpses.length}</p>
            <p className="text-[11px] text-slate-500 mt-0.5">
              {bedOccupiedCount} Bed · {chillerOccupiedCount} Chiller
            </p>
          </div>
        </div>

        <div className="rounded-xl bg-white border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-5 py-4 bg-[#7B75C9] text-white flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold">
                Daftar Pasien Meninggal &amp; Status Surat Keterangan Kematian
              </h3>
              <p className="text-xs text-[#EAF7ED]">
                Klik "Isi / Setujui SKK" untuk melengkapi diagnosa penyebab kematian dan catatan
                pemeriksaan luar / visum
              </p>
            </div>
            <button
              onClick={() => setActiveTab('dokumen')}
              className="px-4 py-1.5 rounded-lg bg-white text-[#2A3B63] text-xs font-bold hover:bg-[#E0FAFF] transition cursor-pointer"
            >
              Buka Formulir Medis →
            </button>
          </div>

          <div className="divide-y divide-slate-200">
            {activeCorpses.map((c) => (
              <div
                key={c.id}
                className="p-4 flex flex-wrap items-center justify-between gap-3 hover:bg-slate-50/80 transition"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`px-2.5 py-0.5 rounded-lg text-[11px] font-bold ${
                        isChillerSlot(c.slotId)
                          ? 'bg-cyan-100 text-cyan-900'
                          : 'bg-[#E0FAFF] text-slate-900'
                      }`}
                    >
                      {formatSlotLabel(c.slotId)}
                    </span>
                    <span className="text-sm font-bold text-slate-900">{c.nama}</span>
                    {c.infeksius && (
                      <span className="px-2 py-0.5 rounded-lg text-[11px] font-semibold bg-rose-600 text-white">
                        Infeksius
                      </span>
                    )}
                    <span
                      className={`px-2.5 py-0.5 rounded-lg text-[11px] font-semibold ${
                        c.dokter.disetujui
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {c.dokter.disetujui ? 'SKK Disetujui' : 'Menunggu Persetujuan Anda'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">
                    {c.noRm} · {c.umur} th · Asal: {c.asalRuangan} ({c.detailRuangan}) · Wafat:{' '}
                    {c.jamMeninggal} WIB
                  </p>
                  <p className="text-xs text-slate-900">
                    <span className="text-slate-500">Penyebab:</span>{' '}
                    {c.dokter.penyebabKematian || 'Belum diisi'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => openDokumenForCorpse(c.id)}
                    className={`px-4 py-2 rounded-lg text-xs font-semibold transition cursor-pointer ${
                      c.dokter.disetujui
                        ? 'bg-white border border-slate-200 text-[#2A3B63] hover:bg-slate-50'
                        : 'bg-[#7B75C9] text-white hover:bg-[#7B75C9]'
                    }`}
                  >
                    {c.dokter.disetujui ? 'Lihat Catatan Medis' : 'Isi & Setujui SKK'}
                  </button>
                  <button
                    onClick={() => onOpenPrint(c, 'surat_kematian')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#E0FAFF] text-slate-900 text-xs font-semibold hover:bg-slate-400 cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    Pratinjau SKK
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 2. DASHBOARD ADMIN KAMAR JENAZAH
  // =========================================================================
  if (role === 'admin') {
    return (
      <div className="space-y-5">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-xl bg-white border border-slate-200 p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">KTP/KK Belum Verifikasi</span>
              <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
                <UserCheck className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-bold text-amber-700 mt-2">{unverifiedKtp.length}</p>
            <p className="text-[11px] text-amber-700 mt-0.5">Perlu cek identitas keluarga</p>
          </div>

          <div className="rounded-xl bg-white border border-slate-200 p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">Surat Jalan Siap Cetak</span>
              <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                <Printer className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-bold text-emerald-700 mt-2">{paidActive.length}</p>
            <p className="text-[11px] text-emerald-700 mt-0.5">Sudah divalidasi Kasir</p>
          </div>

          <div className="rounded-xl bg-white border border-slate-200 p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">Surat Jalan Terkunci</span>
              <div className="w-9 h-9 rounded-xl bg-[#E0FAFF] text-[#2A3B63] flex items-center justify-center">
                <Lock className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-bold text-slate-900 mt-2">{unpaidActive.length}</p>
            <p className="text-[11px] text-slate-500 mt-0.5">Menunggu validasi Kasir</p>
          </div>

          <div className="rounded-xl bg-white border border-slate-200 p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">Jadwal Ambulans Aktif</span>
              <div className="w-9 h-9 rounded-xl bg-[#7B75C9] text-white flex items-center justify-center">
                <Truck className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-bold text-slate-900 mt-2">
              {activeCorpses.filter((c) => c.tindakan.ambulans).length}
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">Unit pengantaran terjadwal</p>
          </div>
        </div>

        <div className="rounded-xl bg-white border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-5 py-4 bg-[#7B75C9] text-white flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold">
                Verifikasi Keluarga, Jadwal Ambulans &amp; Cetak Surat Jalan
              </h3>
              <p className="text-xs text-[#EAF7ED]">
                Cetak Surat Keterangan Kematian dan Surat Jalan (terbuka otomatis setelah validasi
                Kasir)
              </p>
            </div>
            <button
              onClick={() => setActiveTab('dokumen')}
              className="px-4 py-1.5 rounded-lg bg-white text-[#2A3B63] text-xs font-bold hover:bg-[#E0FAFF] transition cursor-pointer"
            >
              Kelola Verifikasi &amp; Ambulans →
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50/80 text-[#2A3B63] border-b border-slate-200">
                  <th className="py-3 px-4 font-bold">Lokasi &amp; Jenazah</th>
                  <th className="py-3 px-4 font-bold">Keluarga &amp; KTP/KK</th>
                  <th className="py-3 px-4 font-bold">Jadwal Ambulans</th>
                  <th className="py-3 px-4 font-bold">Status Kasir</th>
                  <th className="py-3 px-4 font-bold text-right">Cetak Dokumen</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {activeCorpses.map((c) => {
                  const paid = isPaymentValidated(c.kasir.statusPembayaran);
                  return (
                    <tr key={c.id} className="hover:bg-slate-50/80">
                      <td className="py-3 px-4">
                        <span className="font-bold text-[#2A3B63]">
                          {formatSlotLabel(c.slotId)}
                        </span>
                        <p className="font-bold text-slate-900">{c.nama}</p>
                        <p className="text-[11px] text-slate-500">{c.noRm}</p>
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-semibold text-slate-900">
                          {c.admin.namaKeluarga || 'Belum dicatat'}
                        </p>
                        <span
                          className={`inline-block mt-1 px-2 py-0.5 rounded-lg text-[10px] font-semibold ${
                            c.admin.ktpKkTerverifikasi
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {c.admin.ktpKkTerverifikasi ? 'KTP/KK Terverifikasi' : 'Belum Verifikasi'}
                        </span>
                      </td>
                      <td className="py-3 px-4 max-w-[200px] text-slate-900">
                        {c.admin.jadwalAmbulans}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-semibold ${
                            paid
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {paid ? (
                            <CheckCircle2 className="w-3 h-3" />
                          ) : (
                            <Lock className="w-3 h-3" />
                          )}
                          {paid ? 'Tervalidasi' : 'Terkunci Kasir'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap space-x-1.5">
                        <button
                          onClick={() => onOpenPrint(c, 'surat_kematian')}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 text-[#2A3B63] font-semibold hover:bg-slate-100 cursor-pointer"
                        >
                          <Printer className="w-3 h-3" />
                          SKK
                        </button>
                        <button
                          disabled={!paid}
                          onClick={() => onOpenPrint(c, 'surat_jalan')}
                          className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg font-semibold ${
                            paid
                              ? 'bg-[#7B75C9] text-white hover:bg-[#7B75C9] cursor-pointer'
                              : 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
                          }`}
                        >
                          {paid ? <Printer className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                          Surat Jalan
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 3. DASHBOARD PERAWAT RUANGAN (IGD / RAWAT INAP / ICU)
  // =========================================================================
  if (role === 'perawat') {
    return (
      <div className="space-y-5">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-xl bg-white border border-slate-200 p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">Bed Kosong Tersedia</span>
              <div className="w-9 h-9 rounded-xl bg-[#E0FAFF] text-[#2A3B63] flex items-center justify-center">
                <MortuaryBedIcon className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-bold text-slate-900 mt-2">
              {emptyBedSlots.length}{' '}
              <span className="text-sm font-medium text-slate-500">/ {TOTAL_BEDS}</span>
            </p>
            <p className="text-[11px] text-emerald-700 mt-0.5">Siap menerima kiriman ruangan</p>
          </div>

          <div className="rounded-xl bg-white border border-slate-200 p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">Chiller Pendingin Kosong</span>
              <div className="w-9 h-9 rounded-xl bg-cyan-100 text-cyan-700 flex items-center justify-center">
                <Snowflake className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-bold text-cyan-900 mt-2">
              {emptyChillerSlots.length}{' '}
              <span className="text-sm font-medium text-cyan-700">/ {TOTAL_CHILLERS}</span>
            </p>
            <p className="text-[11px] text-cyan-700 mt-0.5">Pendingin 1.8°C – 2.1°C</p>
          </div>

          <div className="rounded-xl bg-white border border-slate-200 p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">Order Menunggu Jemput</span>
              <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
                <Clock className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-bold text-amber-700 mt-2">{pendingOrders.length}</p>
            <p className="text-[11px] text-amber-700 mt-0.5">Sedang diproses Petugas KMJ</p>
          </div>

          <div className="rounded-xl bg-white border border-slate-200 p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">Sudah Masuk di Bed/Chiller</span>
              <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                <CheckCircle2 className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-bold text-emerald-700 mt-2">
              {orders.filter((o) => o.status === 'diterima_di_bed').length}
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">Terpantau real-time</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 rounded-2xl bg-[#7B75C9] text-white p-6 flex flex-col justify-between gap-4 shadow-md">
            <div className="space-y-2">
              <span className="px-3 py-1 rounded-lg bg-white/15 text-xs font-semibold">
                Layanan Pemindahan Cepat
              </span>
              <h3 className="text-xl font-bold">
                Kirim Order Pemindahan Pasien Meninggal dari Ruangan
              </h3>
              <p className="text-xs text-[#EAF7ED] leading-relaxed">
                Gunakan formulir order untuk memberitahu Petugas Kamar Jenazah agar segera menjemput
                jenazah dari IGD, ICU, atau Rawat Inap lengkap dengan penanda penyakit menular &amp;
                daftar barang bawaan.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => setActiveTab('penerimaan')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-white text-[#2A3B63] text-xs font-bold hover:bg-[#E0FAFF] transition cursor-pointer"
              >
                <Send className="w-4 h-4" />
                Buat Order Pemindahan Baru
              </button>
              <button
                onClick={() => setActiveTab('peta')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-white/30 text-white text-xs font-semibold hover:bg-white/10 transition cursor-pointer"
              >
                Pantau Peta 3D Bed &amp; Chiller
              </button>
            </div>
          </div>

          <div className="lg:col-span-7 rounded-xl bg-white border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50/80 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                Pelacakan Status Order Ruangan Anda
              </h3>
              <span className="text-xs font-semibold text-slate-500">{orders.length} Order</span>
            </div>
            <div className="p-4 space-y-2.5">
              {orders.map((ord) => (
                <div
                  key={ord.id}
                  className="p-3.5 rounded-2xl border border-slate-200 bg-slate-50/80 flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <p className="font-bold text-slate-900">
                      {ord.namaPasien}{' '}
                      <span className="font-normal text-slate-500">({ord.noRm})</span>
                    </p>
                    <p className="text-slate-500 mt-0.5">
                      {ord.asalRuangan} — {ord.detailRuangan} · Order {ord.waktuOrder}
                    </p>
                  </div>
                  {ord.status === 'menunggu_jemput' ? (
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-amber-100 text-amber-800 font-semibold">
                      <Clock className="w-3.5 h-3.5" />
                      Menunggu Diterima KMJ
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-emerald-100 text-emerald-800 font-semibold">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Sudah di {formatSlotLabel(ord.assignedSlotId)}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 4. DASHBOARD KASIR (BILLING & VALIDASI PEMBAYARAN)
  // =========================================================================
  if (role === 'kasir') {
    const unpaidSum = unpaidActive.reduce(
      (s, c) => s + calculateTotalCost(c.tindakan, c.storageKind),
      0
    );
    const validatedSum = corpses
      .filter((c) => isPaymentValidated(c.kasir.statusPembayaran))
      .reduce((s, c) => s + calculateTotalCost(c.tindakan, c.storageKind), 0);

    return (
      <div className="space-y-5">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-2xl bg-white border border-amber-400 p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">Menunggu Validasi Kasir</span>
              <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
                <Lock className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-bold text-amber-700 mt-2">{unpaidActive.length}</p>
            <p className="text-[11px] text-amber-700 mt-0.5">Surat Jalan menunggu dibuka</p>
          </div>

          <div className="rounded-xl bg-white border border-slate-200 p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">Tagihan Belum Lunas</span>
              <div className="w-9 h-9 rounded-xl bg-[#E0FAFF] text-[#2A3B63] flex items-center justify-center">
                <Wallet className="w-4 h-4" />
              </div>
            </div>
            <p className="text-xl font-bold text-slate-900 mt-2">{formatRupiah(unpaidSum)}</p>
            <p className="text-[11px] text-slate-500 mt-0.5">Akumulasi pasien aktif</p>
          </div>

          <div className="rounded-xl bg-white border border-slate-200 p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">Tervalidasi Hari Ini</span>
              <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                <BadgeCheck className="w-4 h-4" />
              </div>
            </div>
            <p className="text-xl font-bold text-emerald-700 mt-2">{formatRupiah(validatedSum)}</p>
            <p className="text-[11px] text-emerald-700 mt-0.5">Lunas / BPJS / Gratis</p>
          </div>

          <div className="rounded-xl bg-white border border-slate-200 p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">Siap Cetak Surat Jalan</span>
              <div className="w-9 h-9 rounded-xl bg-[#7B75C9] text-white flex items-center justify-center">
                <ShieldCheck className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-bold text-slate-900 mt-2">{paidActive.length}</p>
            <p className="text-[11px] text-slate-500 mt-0.5">Sudah divalidasi Kasir</p>
          </div>
        </div>

        <div className="rounded-xl bg-white border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-5 py-4 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold">
                Antrean Validasi Pembayaran Kasir (1-Klik Buka Surat Jalan)
              </h3>
              <p className="text-xs text-[#EAF7ED]">
                Validasi pembayaran Lunas, BPJS/Asuransi, atau Gratis agar Admin &amp; Petugas dapat
                mencetak Surat Jalan
              </p>
            </div>
            <button
              onClick={() => setActiveTab('pemulasaraan')}
              className="px-4 py-1.5 rounded-lg bg-[#7B75C9] text-white text-xs font-semibold hover:bg-slate-400 hover:text-slate-900 transition cursor-pointer"
            >
              Rincian Lengkap Billing →
            </button>
          </div>

          <div className="divide-y divide-slate-200">
            {activeCorpses.map((c) => {
              const paid = isPaymentValidated(c.kasir.statusPembayaran);
              const cost = calculateTotalCost(c.tindakan, c.storageKind);
              return (
                <div
                  key={c.id}
                  className={`p-4 flex flex-wrap items-center justify-between gap-3 ${
                    c.status === 'siap_pulang' && !paid ? 'bg-amber-50/60' : 'hover:bg-slate-50/80'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-lg text-[11px] font-bold bg-[#7B75C9] text-white">
                        {formatSlotLabel(c.slotId)}
                      </span>
                      <span className="text-sm font-bold text-slate-900">{c.nama}</span>
                      {c.status === 'siap_pulang' && !paid && (
                        <span className="px-2.5 py-0.5 rounded-lg text-[11px] font-bold bg-amber-500 text-white">
                          Prioritas: Siap Pulang
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500">
                      Total Tagihan: <strong className="text-slate-900">{formatRupiah(cost)}</strong>{' '}
                      · Status: <strong>{getPaymentStatusLabel(c.kasir.statusPembayaran)}</strong>
                    </p>
                  </div>

                  {paid ? (
                    <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-100 text-emerald-800 text-xs font-bold">
                      <CheckCircle2 className="w-4 h-4" />
                      Tervalidasi ({c.kasir.waktuValidasi})
                    </span>
                  ) : (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        onClick={() => validatePayment(c.id, 'lunas')}
                        className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 cursor-pointer"
                      >
                        <CreditCard className="w-3.5 h-3.5" />
                        Validasi Lunas
                      </button>
                      <button
                        onClick={() => validatePayment(c.id, 'bpjs_asuransi')}
                        className="px-3.5 py-1.5 rounded-lg bg-[#7B75C9] text-white text-xs font-semibold hover:bg-[#7B75C9] cursor-pointer"
                      >
                        BPJS / Asuransi
                      </button>
                      <button
                        onClick={() => validatePayment(c.id, 'gratis')}
                        className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-[#2A3B63] text-xs font-semibold hover:bg-slate-50 cursor-pointer"
                      >
                        Gratis
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 5 & 6. DASHBOARD PETUGAS KMJ & KEPALA INSTALASI (Peta 3D POV Atas + Chiller)
  // =========================================================================
  return (
    <div className="space-y-5">
      {/* Top 4 Role-Tailored KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4 animate-stagger">
        <button
          onClick={() => setBedFilter(bedFilter === 'occupied' ? 'all' : 'occupied')}
          className={`motion-card text-left rounded-xl bg-white p-4 border cursor-pointer shadow-xs hover:shadow-md ${
            bedFilter === 'occupied'
              ? 'border-[#7B75C9] ring-2 ring-[#80A4D4]/25'
              : 'border-slate-200'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Okupansi 10 Bed</span>
            <div className="w-9 h-9 rounded-xl bg-[#E0FAFF] text-[#2A3B63] flex items-center justify-center">
              <MortuaryBedIcon className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2">
            {bedOccupiedCount}{' '}
            <span className="text-sm font-medium text-slate-500">/ {TOTAL_BEDS}</span>
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">{emptyBedSlots.length} bed kosong</p>
        </button>

        <button
          onClick={() => setBedFilter(bedFilter === 'chiller' ? 'all' : 'chiller')}
          className={`motion-card text-left rounded-xl bg-white p-4 border cursor-pointer shadow-xs hover:shadow-md ${
            bedFilter === 'chiller'
              ? 'border-sky-600 ring-2 ring-sky-200'
              : 'border-slate-200'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Chiller Pendingin</span>
            <div className="w-9 h-9 rounded-xl bg-cyan-100 text-cyan-700 flex items-center justify-center">
              <Snowflake className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-cyan-900 mt-2">
            {chillerOccupiedCount}{' '}
            <span className="text-sm font-medium text-cyan-700">/ {TOTAL_CHILLERS}</span>
          </p>
          <p className="text-[11px] text-cyan-700 mt-0.5">
            {emptyChillerSlots.length} loker 2°C tersedia
          </p>
        </button>

        <button
          onClick={() => setBedFilter(bedFilter === 'infectious' ? 'all' : 'infectious')}
          className={`motion-card text-left rounded-xl bg-white p-4 border cursor-pointer shadow-xs hover:shadow-md ${
            bedFilter === 'infectious'
              ? 'border-rose-500 ring-2 ring-rose-200'
              : 'border-slate-200'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Kasus Menular</span>
            <div className="w-9 h-9 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-rose-700 mt-2">{infectiousCount}</p>
          <p className="text-[11px] text-rose-600 mt-0.5">Protokol APD lengkap</p>
        </button>

        {role === 'kepala' ? (
          <div className="rounded-2xl bg-white p-4 border border-slate-200 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">Masuk / Pulang Hari Ini</span>
              <div className="w-9 h-9 rounded-xl bg-[#7B75C9] text-white flex items-center justify-center">
                <Activity className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-bold text-slate-900 mt-2">
              {corpses.length}{' '}
              <span className="text-sm font-medium text-emerald-700">/ {dischargedCount} keluar</span>
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">Klik unit untuk koreksi data</p>
          </div>
        ) : (
          <button
            onClick={() => setActiveTab('penerimaan')}
            className="motion-card text-left rounded-xl bg-white p-4 border border-slate-200 cursor-pointer shadow-xs hover:shadow-md"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">Order Ruangan Masuk</span>
              <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
                <Send className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-bold text-amber-700 mt-2">{pendingOrders.length}</p>
            <p className="text-[11px] text-amber-700 mt-0.5">Menunggu penjemputan KMJ</p>
          </button>
        )}
      </div>

      {/* Incoming Nurse Order Alert Strip for Petugas */}
      {pendingOrders.length > 0 && (
        <div className="rounded-xl bg-amber-50/70 border border-amber-200 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 text-amber-950">
            <Clock className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              <strong>Order Pemindahan Baru:</strong> {pendingOrders[0].namaPasien} dari{' '}
              <strong>
                {pendingOrders[0].asalRuangan} ({pendingOrders[0].detailRuangan})
              </strong>{' '}
              menunggu ditempatkan ke Bed / Chiller.
            </span>
          </div>
          {allEmptySlots.length > 0 && (
            <button
              onClick={() => onOpenAdmitModal(allEmptySlots[0], pendingOrders[0])}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#7B75C9] text-white font-semibold hover:bg-[#7B75C9] cursor-pointer"
            >
              Terima &amp; Masukkan Unit
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}

      {/* Map Header + Toggle 3D/2D */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base sm:text-lg font-bold text-slate-900">
            Peta Bed &amp; Chiller — {activeRoom.name}
          </h3>
          <p className="text-xs text-slate-500">
            {activeRoom.bedSlots.length} Bed · {activeRoom.chillerSlots.length} Chiller Pendingin · Pemulasaraan &amp; Pos Petugas
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {bedFilter !== 'all' && (
            <button
              onClick={() => setBedFilter('all')}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#E0FAFF] text-slate-900 hover:bg-slate-400 cursor-pointer"
            >
              Tampilkan Semua
            </button>
          )}
          <div className="inline-flex items-center p-1 rounded-lg bg-white border border-slate-200 shadow-xs">
            <button
              onClick={() => setMapMode('3d')}
              className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                mapMode === '3d'
                  ? 'bg-[#7B75C9] text-white shadow-xs'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <Box className="w-3.5 h-3.5" />
              Ruangan 3D
            </button>
            <button
              onClick={() => setMapMode('2d')}
              className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                mapMode === '2d'
                  ? 'bg-[#7B75C9] text-white shadow-xs'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              Grid 2D
            </button>
          </div>
        </div>
      </div>

      {/* Room Tabs & Add Room / Bed / Chiller Controls */}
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

      {/* Main Visual Map */}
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
                selectedSlotId={selectedSlotId}
                filterStatus={bedFilter}
                onSelectSlot={onSelectSlot}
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
            selectedSlotId={selectedSlotId}
            filterStatus={bedFilter}
            onSelectSlot={onSelectSlot}
            bedSlots={activeRoom.bedSlots}
            chillerSlots={activeRoom.chillerSlots}
          />
        )}
      </div>

      {/* Kepala Instalasi Exclusive Panel: Chiller Temp Monitor + Live Activity Audit */}
      {role === 'kepala' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 rounded-xl bg-white border border-slate-200/80 p-4 space-y-3 shadow-xs">
            <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Snowflake className="w-4 h-4 text-cyan-600" />
              Monitoring Suhu 3 Unit Chiller Pendingin
            </h4>
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              {CHILLER_SLOTS.map((ch) => {
                const occ = getSlotOccupant(ch.id);
                return (
                  <button
                    key={ch.id}
                    onClick={() => onSelectSlot(ch.id)}
                    className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                      occ
                        ? 'bg-cyan-50 border-cyan-400 hover:border-cyan-600'
                        : 'bg-slate-50/80 border-slate-200 hover:border-cyan-400'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900">{ch.label}</span>
                      <span className="font-mono font-bold text-cyan-700">{ch.temp}</span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1 truncate">
                      {occ ? occ.nama : 'Kosong / Siap Pakai'}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-7 rounded-xl bg-white border border-slate-200 p-4 space-y-3 shadow-xs">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Activity className="w-4 h-4 text-slate-500" />
                Audit Aktivitas Petugas Real-Time
              </h4>
              <button
                onClick={() => setActiveTab('laporan')}
                className="text-xs font-semibold text-slate-500 hover:text-[#2A3B63] cursor-pointer"
              >
                Lihat Laporan Lengkap →
              </button>
            </div>
            <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
              {logs.slice(0, 5).map((log) => (
                <div
                  key={log.id}
                  className="p-2.5 rounded-xl bg-slate-50/80 border border-slate-200 text-xs flex items-start gap-2.5"
                >
                  <span className="px-2 py-0.5 rounded-lg bg-[#E0FAFF] text-slate-900 font-semibold text-[11px] shrink-0">
                    {log.waktu}
                  </span>
                  <div className="min-w-0">
                    <p className="text-slate-900">{log.pesan}</p>
                    <p className="text-[11px] text-slate-500">{log.actor}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
