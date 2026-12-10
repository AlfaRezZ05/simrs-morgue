import React from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BadgeCheck,
  BedDouble,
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
import { Morgue3DViewer } from './Morgue3DViewer';
import { BedGrid2D } from './BedGrid2D';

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
    validatePayment,
  } = useMorgue();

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
          <div className="rounded-2xl bg-white border border-amber-300 p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#6565A8]">Menunggu Persetujuan SKK</span>
              <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
                <Clock className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-bold text-amber-700 mt-2">{pendingDoctor.length}</p>
            <p className="text-[11px] text-amber-700 mt-0.5">Perlu tanda tangan Dokter DPJP</p>
          </div>

          <div className="rounded-2xl bg-white border border-[#A5A5DF]/70 p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#6565A8]">SKK Disetujui Hari Ini</span>
              <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                <FileCheck2 className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-bold text-[#17172B] mt-2">{approvedCount}</p>
            <p className="text-[11px] text-emerald-700 mt-0.5">Surat Keterangan Kematian sah</p>
          </div>

          <div className="rounded-2xl bg-white border border-[#A5A5DF]/70 p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#6565A8]">Kasus Penyakit Menular</span>
              <div className="w-9 h-9 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center">
                <AlertTriangle className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-bold text-rose-700 mt-2">{infectiousCount}</p>
            <p className="text-[11px] text-rose-600 mt-0.5">Protokol isolasi infeksius</p>
          </div>

          <div className="rounded-2xl bg-white border border-[#A5A5DF]/70 p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#6565A8]">Total Jenazah di KMJ</span>
              <div className="w-9 h-9 rounded-xl bg-[#D7D5FF] text-[#34346A] flex items-center justify-center">
                <Stethoscope className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-bold text-[#17172B] mt-2">{activeCorpses.length}</p>
            <p className="text-[11px] text-[#6565A8] mt-0.5">
              {bedOccupiedCount} Bed · {chillerOccupiedCount} Chiller
            </p>
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-[#A5A5DF]/70 shadow-sm overflow-hidden">
          <div className="px-5 py-4 bg-[#34346A] text-white flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold">
                Daftar Pasien Meninggal &amp; Status Surat Keterangan Kematian
              </h3>
              <p className="text-xs text-[#D7D5FF]">
                Klik "Isi / Setujui SKK" untuk melengkapi diagnosa penyebab kematian dan catatan
                pemeriksaan luar / visum
              </p>
            </div>
            <button
              onClick={() => setActiveTab('dokumen')}
              className="px-4 py-1.5 rounded-full bg-white text-[#34346A] text-xs font-bold hover:bg-[#D7D5FF] transition cursor-pointer"
            >
              Buka Formulir Medis →
            </button>
          </div>

          <div className="divide-y divide-[#D7D5FF]">
            {activeCorpses.map((c) => (
              <div
                key={c.id}
                className="p-4 flex flex-wrap items-center justify-between gap-3 hover:bg-[#FAF9FF] transition"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                        isChillerSlot(c.slotId)
                          ? 'bg-cyan-100 text-cyan-900'
                          : 'bg-[#D7D5FF] text-[#17172B]'
                      }`}
                    >
                      {formatSlotLabel(c.slotId)}
                    </span>
                    <span className="text-sm font-bold text-[#17172B]">{c.nama}</span>
                    {c.infeksius && (
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-rose-600 text-white">
                        Infeksius
                      </span>
                    )}
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                        c.dokter.disetujui
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {c.dokter.disetujui ? 'SKK Disetujui' : 'Menunggu Persetujuan Anda'}
                    </span>
                  </div>
                  <p className="text-xs text-[#6565A8]">
                    {c.noRm} · {c.umur} th · Asal: {c.asalRuangan} ({c.detailRuangan}) · Wafat:{' '}
                    {c.jamMeninggal} WIB
                  </p>
                  <p className="text-xs text-[#17172B]">
                    <span className="text-[#6565A8]">Penyebab:</span>{' '}
                    {c.dokter.penyebabKematian || 'Belum diisi'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => setActiveTab('dokumen')}
                    className={`px-4 py-2 rounded-full text-xs font-semibold transition cursor-pointer ${
                      c.dokter.disetujui
                        ? 'bg-white border border-[#A5A5DF] text-[#34346A] hover:bg-[#F5F2FF]'
                        : 'bg-[#34346A] text-white hover:bg-[#6565A8]'
                    }`}
                  >
                    {c.dokter.disetujui ? 'Lihat Catatan Medis' : 'Isi & Setujui SKK'}
                  </button>
                  <button
                    onClick={() => onOpenPrint(c, 'surat_kematian')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#D7D5FF] text-[#17172B] text-xs font-semibold hover:bg-[#A5A5DF] cursor-pointer"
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
          <div className="rounded-2xl bg-white border border-amber-300 p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#6565A8]">KTP/KK Belum Verifikasi</span>
              <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
                <UserCheck className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-bold text-amber-700 mt-2">{unverifiedKtp.length}</p>
            <p className="text-[11px] text-amber-700 mt-0.5">Perlu cek identitas keluarga</p>
          </div>

          <div className="rounded-2xl bg-white border border-[#A5A5DF]/70 p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#6565A8]">Surat Jalan Siap Cetak</span>
              <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                <Printer className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-bold text-emerald-700 mt-2">{paidActive.length}</p>
            <p className="text-[11px] text-emerald-700 mt-0.5">Sudah divalidasi Kasir</p>
          </div>

          <div className="rounded-2xl bg-white border border-[#A5A5DF]/70 p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#6565A8]">Surat Jalan Terkunci</span>
              <div className="w-9 h-9 rounded-xl bg-[#D7D5FF] text-[#34346A] flex items-center justify-center">
                <Lock className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-bold text-[#17172B] mt-2">{unpaidActive.length}</p>
            <p className="text-[11px] text-[#6565A8] mt-0.5">Menunggu validasi Kasir</p>
          </div>

          <div className="rounded-2xl bg-white border border-[#A5A5DF]/70 p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#6565A8]">Jadwal Ambulans Aktif</span>
              <div className="w-9 h-9 rounded-xl bg-[#34346A] text-white flex items-center justify-center">
                <Truck className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-bold text-[#17172B] mt-2">
              {activeCorpses.filter((c) => c.tindakan.ambulans).length}
            </p>
            <p className="text-[11px] text-[#6565A8] mt-0.5">Unit pengantaran terjadwal</p>
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-[#A5A5DF]/70 shadow-sm overflow-hidden">
          <div className="px-5 py-4 bg-[#34346A] text-white flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold">
                Verifikasi Keluarga, Jadwal Ambulans &amp; Cetak Surat Jalan
              </h3>
              <p className="text-xs text-[#D7D5FF]">
                Cetak Surat Keterangan Kematian dan Surat Jalan (terbuka otomatis setelah validasi
                Kasir)
              </p>
            </div>
            <button
              onClick={() => setActiveTab('dokumen')}
              className="px-4 py-1.5 rounded-full bg-white text-[#34346A] text-xs font-bold hover:bg-[#D7D5FF] transition cursor-pointer"
            >
              Kelola Verifikasi &amp; Ambulans →
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#FAF9FF] text-[#34346A] border-b border-[#D7D5FF]">
                  <th className="py-3 px-4 font-bold">Lokasi &amp; Jenazah</th>
                  <th className="py-3 px-4 font-bold">Keluarga &amp; KTP/KK</th>
                  <th className="py-3 px-4 font-bold">Jadwal Ambulans</th>
                  <th className="py-3 px-4 font-bold">Status Kasir</th>
                  <th className="py-3 px-4 font-bold text-right">Cetak Dokumen</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D7D5FF]">
                {activeCorpses.map((c) => {
                  const paid = isPaymentValidated(c.kasir.statusPembayaran);
                  return (
                    <tr key={c.id} className="hover:bg-[#FAF9FF]">
                      <td className="py-3 px-4">
                        <span className="font-bold text-[#34346A]">
                          {formatSlotLabel(c.slotId)}
                        </span>
                        <p className="font-bold text-[#17172B]">{c.nama}</p>
                        <p className="text-[11px] text-[#6565A8]">{c.noRm}</p>
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-semibold text-[#17172B]">
                          {c.admin.namaKeluarga || 'Belum dicatat'}
                        </p>
                        <span
                          className={`inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                            c.admin.ktpKkTerverifikasi
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {c.admin.ktpKkTerverifikasi ? 'KTP/KK Terverifikasi' : 'Belum Verifikasi'}
                        </span>
                      </td>
                      <td className="py-3 px-4 max-w-[200px] text-[#17172B]">
                        {c.admin.jadwalAmbulans}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-semibold ${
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
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-[#6565A8] text-[#34346A] font-semibold hover:bg-[#D7D5FF]/50 cursor-pointer"
                        >
                          <Printer className="w-3 h-3" />
                          SKK
                        </button>
                        <button
                          disabled={!paid}
                          onClick={() => onOpenPrint(c, 'surat_jalan')}
                          className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full font-semibold ${
                            paid
                              ? 'bg-[#34346A] text-white hover:bg-[#6565A8] cursor-pointer'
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
          <div className="rounded-2xl bg-white border border-[#A5A5DF]/70 p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#6565A8]">Bed Kosong Tersedia</span>
              <div className="w-9 h-9 rounded-xl bg-[#D7D5FF] text-[#34346A] flex items-center justify-center">
                <BedDouble className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-bold text-[#17172B] mt-2">
              {emptyBedSlots.length}{' '}
              <span className="text-sm font-medium text-[#6565A8]">/ {TOTAL_BEDS}</span>
            </p>
            <p className="text-[11px] text-emerald-700 mt-0.5">Siap menerima kiriman ruangan</p>
          </div>

          <div className="rounded-2xl bg-white border border-cyan-300 p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#6565A8]">Chiller Pendingin Kosong</span>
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

          <div className="rounded-2xl bg-white border border-amber-300 p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#6565A8]">Order Menunggu Jemput</span>
              <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
                <Clock className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-bold text-amber-700 mt-2">{pendingOrders.length}</p>
            <p className="text-[11px] text-amber-700 mt-0.5">Sedang diproses Petugas KMJ</p>
          </div>

          <div className="rounded-2xl bg-white border border-[#A5A5DF]/70 p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#6565A8]">Sudah Masuk di Bed/Chiller</span>
              <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                <CheckCircle2 className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-bold text-emerald-700 mt-2">
              {orders.filter((o) => o.status === 'diterima_di_bed').length}
            </p>
            <p className="text-[11px] text-[#6565A8] mt-0.5">Terpantau real-time</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 rounded-2xl bg-[#34346A] text-white p-6 flex flex-col justify-between gap-4 shadow-md">
            <div className="space-y-2">
              <span className="px-3 py-1 rounded-full bg-white/15 text-xs font-semibold">
                Layanan Pemindahan Cepat
              </span>
              <h3 className="text-xl font-bold">
                Kirim Order Pemindahan Pasien Meninggal dari Ruangan
              </h3>
              <p className="text-xs text-[#D7D5FF] leading-relaxed">
                Gunakan formulir order untuk memberitahu Petugas Kamar Jenazah agar segera menjemput
                jenazah dari IGD, ICU, atau Rawat Inap lengkap dengan penanda penyakit menular &amp;
                daftar barang bawaan.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => setActiveTab('penerimaan')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white text-[#34346A] text-xs font-bold hover:bg-[#D7D5FF] transition cursor-pointer"
              >
                <Send className="w-4 h-4" />
                Buat Order Pemindahan Baru
              </button>
              <button
                onClick={() => setActiveTab('peta')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full border border-white/30 text-white text-xs font-semibold hover:bg-white/10 transition cursor-pointer"
              >
                Pantau Peta 3D Bed &amp; Chiller
              </button>
            </div>
          </div>

          <div className="lg:col-span-7 rounded-2xl bg-white border border-[#A5A5DF]/70 shadow-sm overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#D7D5FF] bg-[#FAF9FF] flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#17172B]">
                Pelacakan Status Order Ruangan Anda
              </h3>
              <span className="text-xs font-semibold text-[#6565A8]">{orders.length} Order</span>
            </div>
            <div className="p-4 space-y-2.5">
              {orders.map((ord) => (
                <div
                  key={ord.id}
                  className="p-3.5 rounded-2xl border border-[#D7D5FF] bg-[#FAF9FF] flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <p className="font-bold text-[#17172B]">
                      {ord.namaPasien}{' '}
                      <span className="font-normal text-[#6565A8]">({ord.noRm})</span>
                    </p>
                    <p className="text-[#6565A8] mt-0.5">
                      {ord.asalRuangan} — {ord.detailRuangan} · Order {ord.waktuOrder}
                    </p>
                  </div>
                  {ord.status === 'menunggu_jemput' ? (
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-amber-100 text-amber-800 font-semibold">
                      <Clock className="w-3.5 h-3.5" />
                      Menunggu Diterima KMJ
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 font-semibold">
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
              <span className="text-xs font-medium text-[#6565A8]">Menunggu Validasi Kasir</span>
              <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
                <Lock className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-bold text-amber-700 mt-2">{unpaidActive.length}</p>
            <p className="text-[11px] text-amber-700 mt-0.5">Surat Jalan menunggu dibuka</p>
          </div>

          <div className="rounded-2xl bg-white border border-[#A5A5DF]/70 p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#6565A8]">Tagihan Belum Lunas</span>
              <div className="w-9 h-9 rounded-xl bg-[#D7D5FF] text-[#34346A] flex items-center justify-center">
                <Wallet className="w-4 h-4" />
              </div>
            </div>
            <p className="text-xl font-bold text-[#17172B] mt-2">{formatRupiah(unpaidSum)}</p>
            <p className="text-[11px] text-[#6565A8] mt-0.5">Akumulasi pasien aktif</p>
          </div>

          <div className="rounded-2xl bg-white border border-emerald-300 p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#6565A8]">Tervalidasi Hari Ini</span>
              <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                <BadgeCheck className="w-4 h-4" />
              </div>
            </div>
            <p className="text-xl font-bold text-emerald-700 mt-2">{formatRupiah(validatedSum)}</p>
            <p className="text-[11px] text-emerald-700 mt-0.5">Lunas / BPJS / Gratis</p>
          </div>

          <div className="rounded-2xl bg-white border border-[#A5A5DF]/70 p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#6565A8]">Siap Cetak Surat Jalan</span>
              <div className="w-9 h-9 rounded-xl bg-[#34346A] text-white flex items-center justify-center">
                <ShieldCheck className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-bold text-[#17172B] mt-2">{paidActive.length}</p>
            <p className="text-[11px] text-[#6565A8] mt-0.5">Sudah divalidasi Kasir</p>
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-[#A5A5DF]/70 shadow-sm overflow-hidden">
          <div className="px-5 py-4 bg-[#17172B] text-white flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold">
                Antrean Validasi Pembayaran Kasir (1-Klik Buka Surat Jalan)
              </h3>
              <p className="text-xs text-[#D7D5FF]">
                Validasi pembayaran Lunas, BPJS/Asuransi, atau Gratis agar Admin &amp; Petugas dapat
                mencetak Surat Jalan
              </p>
            </div>
            <button
              onClick={() => setActiveTab('pemulasaraan')}
              className="px-4 py-1.5 rounded-full bg-[#6565A8] text-white text-xs font-semibold hover:bg-[#A5A5DF] hover:text-[#17172B] transition cursor-pointer"
            >
              Rincian Lengkap Billing →
            </button>
          </div>

          <div className="divide-y divide-[#D7D5FF]">
            {activeCorpses.map((c) => {
              const paid = isPaymentValidated(c.kasir.statusPembayaran);
              const cost = calculateTotalCost(c.tindakan, c.storageKind);
              return (
                <div
                  key={c.id}
                  className={`p-4 flex flex-wrap items-center justify-between gap-3 ${
                    c.status === 'siap_pulang' && !paid ? 'bg-amber-50/60' : 'hover:bg-[#FAF9FF]'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#34346A] text-white">
                        {formatSlotLabel(c.slotId)}
                      </span>
                      <span className="text-sm font-bold text-[#17172B]">{c.nama}</span>
                      {c.status === 'siap_pulang' && !paid && (
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-500 text-white">
                          Prioritas: Siap Pulang
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#6565A8]">
                      Total Tagihan: <strong className="text-[#17172B]">{formatRupiah(cost)}</strong>{' '}
                      · Status: <strong>{getPaymentStatusLabel(c.kasir.statusPembayaran)}</strong>
                    </p>
                  </div>

                  {paid ? (
                    <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">
                      <CheckCircle2 className="w-4 h-4" />
                      Tervalidasi ({c.kasir.waktuValidasi})
                    </span>
                  ) : (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        onClick={() => validatePayment(c.id, 'lunas')}
                        className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 cursor-pointer"
                      >
                        <CreditCard className="w-3.5 h-3.5" />
                        Validasi Lunas
                      </button>
                      <button
                        onClick={() => validatePayment(c.id, 'bpjs_asuransi')}
                        className="px-3.5 py-1.5 rounded-full bg-[#34346A] text-white text-xs font-semibold hover:bg-[#6565A8] cursor-pointer"
                      >
                        BPJS / Asuransi
                      </button>
                      <button
                        onClick={() => validatePayment(c.id, 'gratis')}
                        className="px-3 py-1.5 rounded-full border border-[#A5A5DF] bg-white text-[#34346A] text-xs font-semibold hover:bg-[#F5F2FF] cursor-pointer"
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
            <span className="text-xs font-medium text-[#6565A8]">Okupansi 10 Bed</span>
            <div className="w-9 h-9 rounded-xl bg-[#D7D5FF] text-[#34346A] flex items-center justify-center">
              <BedDouble className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-[#17172B] mt-2">
            {bedOccupiedCount}{' '}
            <span className="text-sm font-medium text-[#6565A8]">/ {TOTAL_BEDS}</span>
          </p>
          <p className="text-[11px] text-[#6565A8] mt-0.5">{emptyBedSlots.length} bed kosong</p>
        </button>

        <button
          onClick={() => setBedFilter(bedFilter === 'chiller' ? 'all' : 'chiller')}
          className={`text-left rounded-2xl bg-white p-4 border transition cursor-pointer shadow-xs hover:shadow-md ${
            bedFilter === 'chiller'
              ? 'border-cyan-600 ring-2 ring-cyan-200'
              : 'border-cyan-300/80'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#6565A8]">Chiller Pendingin</span>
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
          <p className="text-[11px] text-rose-600 mt-0.5">Protokol APD lengkap</p>
        </button>

        {role === 'kepala' ? (
          <div className="rounded-2xl bg-white p-4 border border-[#A5A5DF]/70 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#6565A8]">Masuk / Pulang Hari Ini</span>
              <div className="w-9 h-9 rounded-xl bg-[#34346A] text-white flex items-center justify-center">
                <Activity className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-bold text-[#17172B] mt-2">
              {corpses.length}{' '}
              <span className="text-sm font-medium text-emerald-700">/ {dischargedCount} keluar</span>
            </p>
            <p className="text-[11px] text-[#6565A8] mt-0.5">Klik unit untuk koreksi data</p>
          </div>
        ) : (
          <button
            onClick={() => setActiveTab('penerimaan')}
            className="text-left rounded-2xl bg-white p-4 border border-amber-300 transition cursor-pointer shadow-xs hover:shadow-md"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#6565A8]">Order Ruangan Masuk</span>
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
        <div className="rounded-2xl bg-amber-50 border border-amber-300 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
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
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#34346A] text-white font-semibold hover:bg-[#6565A8] cursor-pointer"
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
          <h3 className="text-base sm:text-lg font-bold text-[#17172B]">
            Peta Visual 10 Bed &amp; 4 Chiller Pendingin (POV Atas Statis)
          </h3>
          <p className="text-xs text-[#6565A8]">
            Klik langsung Bed (B01–B10) atau Chiller (CH01–CH04) untuk melihat animasi fokus &amp;
            detail operasional.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {bedFilter !== 'all' && (
            <button
              onClick={() => setBedFilter('all')}
              className="px-3 py-1.5 rounded-full text-xs font-semibold bg-[#D7D5FF] text-[#17172B] hover:bg-[#A5A5DF] cursor-pointer"
            >
              Tampilkan Semua
            </button>
          )}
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
              Grid 2D
            </button>
          </div>
        </div>
      </div>

      {/* Main Visual Map */}
      {mapMode === '3d' ? (
        <Morgue3DViewer
          corpses={corpses}
          selectedSlotId={selectedSlotId}
          filterStatus={bedFilter}
          onSelectSlot={onSelectSlot}
          onSwitchTo2D={() => setMapMode('2d')}
        />
      ) : (
        <BedGrid2D
          corpses={corpses}
          selectedSlotId={selectedSlotId}
          filterStatus={bedFilter}
          onSelectSlot={onSelectSlot}
        />
      )}

      {/* Kepala Instalasi Exclusive Panel: Chiller Temp Monitor + Live Activity Audit */}
      {role === 'kepala' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 rounded-2xl bg-white border border-cyan-300/80 p-4 space-y-3 shadow-xs">
            <h4 className="text-sm font-bold text-[#17172B] flex items-center gap-2">
              <Snowflake className="w-4 h-4 text-cyan-600" />
              Monitoring Suhu 4 Unit Chiller Pendingin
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
                        : 'bg-[#FAF9FF] border-[#D7D5FF] hover:border-cyan-400'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[#17172B]">{ch.label}</span>
                      <span className="font-mono font-bold text-cyan-700">{ch.temp}</span>
                    </div>
                    <p className="text-[11px] text-[#6565A8] mt-1 truncate">
                      {occ ? occ.nama : 'Kosong / Siap Pakai'}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-7 rounded-2xl bg-white border border-[#A5A5DF]/70 p-4 space-y-3 shadow-xs">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-[#17172B] flex items-center gap-2">
                <Activity className="w-4 h-4 text-[#6565A8]" />
                Audit Aktivitas Petugas Real-Time
              </h4>
              <button
                onClick={() => setActiveTab('laporan')}
                className="text-xs font-semibold text-[#6565A8] hover:text-[#34346A] cursor-pointer"
              >
                Lihat Laporan Lengkap →
              </button>
            </div>
            <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
              {logs.slice(0, 5).map((log) => (
                <div
                  key={log.id}
                  className="p-2.5 rounded-xl bg-[#FAF9FF] border border-[#D7D5FF]/70 text-xs flex items-start gap-2.5"
                >
                  <span className="px-2 py-0.5 rounded-full bg-[#D7D5FF] text-[#17172B] font-semibold text-[11px] shrink-0">
                    {log.waktu}
                  </span>
                  <div className="min-w-0">
                    <p className="text-[#17172B]">{log.pesan}</p>
                    <p className="text-[11px] text-[#6565A8]">{log.actor}</p>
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
