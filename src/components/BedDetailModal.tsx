import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRightLeft,
  BadgeCheck,
  CheckCircle2,
  ClipboardCheck,
  Edit3,
  FileText,
  Lock,
  Package,
  Printer,
  Save,
  ShieldCheck,
  UserCheck,
  X,
} from 'lucide-react';
import { CorpseRecord, OriginUnit, PaymentStatus, PrintDocType } from '../types/morgue';
import { useMorgue } from '../context/MorgueContext';
import {
  PROCEDURE_CATALOG,
  calculateTotalCost,
  formatRupiah,
  getPaymentStatusLabel,
  isPaymentValidated,
} from '../data/seedData';

interface BedDetailModalProps {
  corpse: CorpseRecord;
  onClose: () => void;
  onBedMoved: (targetBedId: number) => void;
  onOpenPrint: (corpse: CorpseRecord, docType: PrintDocType) => void;
}

export const BedDetailModal: React.FC<BedDetailModalProps> = ({
  corpse,
  onClose,
  onBedMoved,
  onOpenPrint,
}) => {
  const {
    role,
    emptyBedIds,
    moveBed,
    toggleProcedure,
    validatePayment,
    completeHandover,
    supervisorEditCorpse,
    setActiveTab,
  } = useMorgue();

  const [showMoveBox, setShowMoveBox] = useState(false);
  const [targetBed, setTargetBed] = useState<number>(emptyBedIds[0] ?? 0);
  const [showHandoverBox, setShowHandoverBox] = useState(false);
  const [handoverNote, setHandoverNote] = useState('');
  const [showPayBox, setShowPayBox] = useState(false);
  const [payChoice, setPayChoice] = useState<PaymentStatus>('lunas');
  const [payNote, setPayNote] = useState('');

  // Supervisor edit state (Role: Kepala Instalasi)
  const [editingSupervisor, setEditingSupervisor] = useState(false);
  const [editNama, setEditNama] = useState(corpse.nama);
  const [editNoRm, setEditNoRm] = useState(corpse.noRm);
  const [editUmur, setEditUmur] = useState(String(corpse.umur));
  const [editAsal, setEditAsal] = useState<OriginUnit>(corpse.asalRuangan);
  const [editDetailRuang, setEditDetailRuang] = useState(corpse.detailRuangan);
  const [editJamMeninggal, setEditJamMeninggal] = useState(corpse.jamMeninggal);
  const [editInfeksius, setEditInfeksius] = useState(corpse.infeksius);
  const [editBarang, setEditBarang] = useState(corpse.barangBawaan);

  const paid = isPaymentValidated(corpse.kasir.statusPembayaran);
  const totalCost = calculateTotalCost(corpse.tindakan);
  const bedCode = corpse.bedId ? `Bed ${String(corpse.bedId).padStart(2, '0')}` : 'Sudah Pulang';

  const handleMoveSubmit = () => {
    if (!targetBed) return;
    const ok = moveBed(corpse.id, targetBed);
    if (ok) {
      setShowMoveBox(false);
      onBedMoved(targetBed);
    }
  };

  const handleHandoverSubmit = () => {
    const ok = completeHandover(corpse.id, handoverNote);
    if (ok) {
      onClose();
    }
  };

  const handleSupervisorSave = (e: React.FormEvent) => {
    e.preventDefault();
    supervisorEditCorpse(corpse.id, {
      nama: editNama,
      noRm: editNoRm,
      umur: Number(editUmur) || corpse.umur,
      asalRuangan: editAsal,
      detailRuangan: editDetailRuang,
      jamMeninggal: editJamMeninggal,
      infeksius: editInfeksius,
      barangBawaan: editBarang,
    });
    setEditingSupervisor(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#17172B]/55 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl rounded-2xl bg-white border border-[#A5A5DF] shadow-2xl overflow-hidden my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-[#17172B] text-white px-5 py-4 flex items-start justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-0.5 rounded-full text-xs font-bold bg-[#6565A8] text-white">
                {bedCode}
              </span>
              {corpse.infeksius ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-600 text-white">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Penyakit Menular (Infeksius)
                </span>
              ) : (
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#D7D5FF] text-[#17172B]">
                  Non-Infeksius
                </span>
              )}
              {paid ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/20 text-emerald-200 border border-emerald-400/40">
                  <BadgeCheck className="w-3.5 h-3.5" />
                  {getPaymentStatusLabel(corpse.kasir.statusPembayaran)}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-500/20 text-amber-200 border border-amber-400/40">
                  <Lock className="w-3.5 h-3.5" />
                  Menunggu Validasi Kasir
                </span>
              )}
            </div>
            <h2 className="text-lg sm:text-xl font-bold truncate">{corpse.nama}</h2>
            <p className="text-xs text-[#D7D5FF]">
              No. RM: <span className="font-semibold text-white">{corpse.noRm}</span> · Umur:{' '}
              {corpse.umur} th ({corpse.jenisKelamin}) · Asal: {corpse.asalRuangan} ({corpse.detailRuangan})
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center shrink-0 transition cursor-pointer"
            aria-label="Tutup"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 max-h-[76vh] overflow-y-auto space-y-5">
          {/* Infectious Alert Banner */}
          {corpse.infeksius && (
            <div className="rounded-2xl bg-rose-50 border border-rose-300 p-3.5 flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              <div className="text-xs text-rose-900 space-y-0.5">
                <p className="font-bold">Protokol Kasus Penyakit Menular Aktif</p>
                <p>{corpse.catatanInfeksius}</p>
              </div>
            </div>
          )}

          {/* Supervisor Correction Mode (Kepala Instalasi) */}
          {editingSupervisor ? (
            <form
              onSubmit={handleSupervisorSave}
              className="rounded-2xl bg-[#F5F2FF] border border-[#6565A8] p-4 space-y-3"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-[#17172B] flex items-center gap-2">
                  <Edit3 className="w-4 h-4 text-[#34346A]" />
                  Koreksi Data Pasien (Kepala Instalasi)
                </h3>
                <button
                  type="button"
                  onClick={() => setEditingSupervisor(false)}
                  className="text-xs text-[#6565A8] hover:underline cursor-pointer"
                >
                  Batal
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <label className="space-y-1">
                  <span className="font-medium text-[#34346A]">Nama Jenazah</span>
                  <input
                    value={editNama}
                    onChange={(e) => setEditNama(e.target.value)}
                    required
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#A5A5DF] focus:outline-none focus:border-[#34346A]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-medium text-[#34346A]">No. Rekam Medis (RM)</span>
                  <input
                    value={editNoRm}
                    onChange={(e) => setEditNoRm(e.target.value)}
                    required
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#A5A5DF] focus:outline-none focus:border-[#34346A]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-medium text-[#34346A]">Umur (Tahun)</span>
                  <input
                    type="number"
                    value={editUmur}
                    onChange={(e) => setEditUmur(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#A5A5DF] focus:outline-none focus:border-[#34346A]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-medium text-[#34346A]">Jam Meninggal</span>
                  <input
                    value={editJamMeninggal}
                    onChange={(e) => setEditJamMeninggal(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#A5A5DF] focus:outline-none focus:border-[#34346A]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-medium text-[#34346A]">Asal Ruangan</span>
                  <select
                    value={editAsal}
                    onChange={(e) => setEditAsal(e.target.value as OriginUnit)}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#A5A5DF] focus:outline-none focus:border-[#34346A]"
                  >
                    <option value="IGD">IGD</option>
                    <option value="ICU">ICU</option>
                    <option value="Rawat Inap">Rawat Inap</option>
                    <option value="Kiriman Luar RS">Kiriman Luar RS</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="font-medium text-[#34346A]">Detail Ruangan</span>
                  <input
                    value={editDetailRuang}
                    onChange={(e) => setEditDetailRuang(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#A5A5DF] focus:outline-none focus:border-[#34346A]"
                  />
                </label>
                <label className="sm:col-span-2 space-y-1">
                  <span className="font-medium text-[#34346A]">Barang Bawaan</span>
                  <input
                    value={editBarang}
                    onChange={(e) => setEditBarang(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#A5A5DF] focus:outline-none focus:border-[#34346A]"
                  />
                </label>
                <label className="sm:col-span-2 flex items-center gap-2 pt-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editInfeksius}
                    onChange={(e) => setEditInfeksius(e.target.checked)}
                    className="w-4 h-4 accent-[#34346A]"
                  />
                  <span className="font-medium text-[#17172B]">
                    Tandai sebagai kasus Penyakit Menular (Infeksius)
                  </span>
                </label>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#34346A] text-white text-xs font-semibold hover:bg-[#6565A8] transition cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  Simpan Koreksi Data
                </button>
              </div>
            </form>
          ) : (
            /* Core Patient Information Grid */
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="rounded-2xl bg-[#F5F2FF] border border-[#D7D5FF] p-3.5 space-y-2 text-xs">
                <h3 className="font-bold text-[#34346A] uppercase tracking-wider text-[11px]">
                  Data Jenazah & Waktu
                </h3>
                <div className="grid grid-cols-2 gap-y-1.5 gap-x-2">
                  <span className="text-[#6565A8]">Tanggal / Jam Wafat</span>
                  <span className="font-semibold text-[#17172B]">
                    {corpse.jamMeninggal} WIB
                  </span>
                  <span className="text-[#6565A8]">Jam Masuk Kamar</span>
                  <span className="font-semibold text-[#17172B]">{corpse.jamMasuk} WIB</span>
                  <span className="text-[#6565A8]">Agama</span>
                  <span className="font-semibold text-[#17172B]">{corpse.agama}</span>
                  <span className="text-[#6565A8]">Alamat</span>
                  <span className="font-medium text-[#17172B]">{corpse.alamat}</span>
                </div>
              </div>

              <div className="rounded-2xl bg-[#F5F2FF] border border-[#D7D5FF] p-3.5 space-y-2 text-xs">
                <h3 className="font-bold text-[#34346A] uppercase tracking-wider text-[11px]">
                  Status Dokumen & Keluarga
                </h3>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#6565A8]">Surat Kematian (Dokter)</span>
                    <span
                      className={`px-2 py-0.5 rounded-full font-semibold ${
                        corpse.dokter.disetujui
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {corpse.dokter.disetujui ? 'Disetujui' : 'Menunggu Dokter'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#6565A8]">KTP / KK Keluarga (Admin)</span>
                    <span
                      className={`px-2 py-0.5 rounded-full font-semibold ${
                        corpse.admin.ktpKkTerverifikasi
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-[#D7D5FF] text-[#34346A]'
                      }`}
                    >
                      {corpse.admin.ktpKkTerverifikasi ? 'Terverifikasi' : 'Belum Verifikasi'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#6565A8]">Keluarga Pengambil</span>
                    <span className="font-semibold text-[#17172B] truncate max-w-[165px]">
                      {corpse.admin.namaKeluarga || 'Belum dicatat'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#6565A8]">Jadwal Ambulans</span>
                    <span className="font-medium text-[#17172B] truncate max-w-[165px]">
                      {corpse.admin.jadwalAmbulans}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Belongings */}
          <div className="rounded-2xl bg-white border border-[#D7D5FF] p-3.5 flex items-start gap-2.5 text-xs">
            <Package className="w-4 h-4 text-[#6565A8] shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold text-[#34346A]">Barang Bawaan Tercatat: </span>
              <span className="text-[#17172B]">{corpse.barangBawaan}</span>
            </div>
          </div>

          {/* Interactive Pemulasaraan Checklist & Live Cost */}
          <div className="rounded-2xl bg-white border border-[#A5A5DF] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[#17172B] flex items-center gap-2">
                <ClipboardCheck className="w-4 h-4 text-[#6565A8]" />
                Tindakan Pemulasaraan & Rincian Biaya
              </h3>
              <span className="px-3 py-1 rounded-full bg-[#D7D5FF] text-[#17172B] text-xs font-bold">
                Total: {formatRupiah(totalCost)}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {PROCEDURE_CATALOG.map((proc) => {
                const checked = corpse.tindakan[proc.id];
                const canToggle = role === 'petugas' || role === 'kepala' || role === 'admin';
                return (
                  <label
                    key={proc.id}
                    className={`flex items-center justify-between gap-2 p-2.5 rounded-xl border text-xs transition ${
                      checked
                        ? 'bg-[#F5F2FF] border-[#6565A8] text-[#17172B]'
                        : 'bg-white border-[#D7D5FF] text-[#6565A8]'
                    } ${canToggle ? 'cursor-pointer hover:border-[#34346A]' : 'opacity-85'}`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={!canToggle}
                        onChange={() => toggleProcedure(corpse.id, proc.id)}
                        className="w-4 h-4 accent-[#34346A] rounded cursor-pointer"
                      />
                      <span className="font-medium truncate">{proc.label}</span>
                    </span>
                    <span className="font-semibold text-[#34346A] shrink-0">
                      {formatRupiah(proc.price)}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Inline Sub-Panels: Move Bed / Kasir Validate / Handover */}
          {showMoveBox && (
            <div className="rounded-2xl bg-[#F5F2FF] border border-[#6565A8] p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-xs">
                <ArrowRightLeft className="w-4 h-4 text-[#34346A]" />
                <span className="font-semibold text-[#17172B]">Pindahkan ke Bed Kosong:</span>
                {emptyBedIds.length > 0 ? (
                  <select
                    value={targetBed}
                    onChange={(e) => setTargetBed(Number(e.target.value))}
                    className="px-3 py-1.5 rounded-full bg-white border border-[#A5A5DF] font-semibold text-[#17172B]"
                  >
                    {emptyBedIds.map((id) => (
                      <option key={id} value={id}>
                        Bed {String(id).padStart(2, '0')} (Kosong)
                      </option>
                    ))}
                  </select>
                ) : (
                  <span className="text-rose-600 font-medium">Semua bed sedang terisi</span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setShowMoveBox(false)}
                  className="px-3.5 py-1.5 rounded-full text-xs font-medium border border-[#A5A5DF] bg-white text-[#17172B] cursor-pointer"
                >
                  Batal
                </button>
                <button
                  disabled={emptyBedIds.length === 0}
                  onClick={handleMoveSubmit}
                  className="px-4 py-1.5 rounded-full text-xs font-semibold bg-[#34346A] text-white hover:bg-[#6565A8] disabled:opacity-40 cursor-pointer"
                >
                  Konfirmasi Pindah
                </button>
              </div>
            </div>
          )}

          {showPayBox && (
            <div className="rounded-2xl bg-emerald-50 border border-emerald-300 p-4 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <p className="font-bold text-emerald-900 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4" />
                  Validasi Pembayaran Kasir (Total {formatRupiah(totalCost)})
                </p>
                <button
                  onClick={() => setShowPayBox(false)}
                  className="text-emerald-700 hover:underline cursor-pointer"
                >
                  Batal
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {(
                  [
                    ['lunas', 'Lunas (Tunai/Transfer)'],
                    ['bpjs_asuransi', 'BPJS / Asuransi'],
                    ['gratis', 'Gratis / Bebas Biaya'],
                  ] as const
                ).map(([val, lbl]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setPayChoice(val)}
                    className={`px-3 py-2 rounded-xl font-semibold border text-left transition cursor-pointer ${
                      payChoice === val
                        ? 'bg-[#34346A] text-white border-[#34346A]'
                        : 'bg-white text-[#17172B] border-emerald-300 hover:bg-emerald-100/60'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  value={payNote}
                  onChange={(e) => setPayNote(e.target.value)}
                  placeholder="Catatan kasir (opsional, mis. No. kwitansi / SEP)"
                  className="flex-1 min-w-[200px] px-3 py-2 rounded-xl bg-white border border-emerald-300 focus:outline-none focus:border-[#34346A]"
                />
                <button
                  onClick={() => {
                    validatePayment(corpse.id, payChoice, payNote);
                    setShowPayBox(false);
                  }}
                  className="px-4 py-2 rounded-full bg-emerald-600 text-white font-semibold hover:bg-emerald-700 transition cursor-pointer"
                >
                  Validasi Lunas / Jaminan
                </button>
              </div>
            </div>
          )}

          {showHandoverBox && (
            <div className="rounded-2xl bg-[#F5F2FF] border border-[#34346A] p-4 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <p className="font-bold text-[#17172B] flex items-center gap-1.5">
                  <UserCheck className="w-4 h-4 text-[#34346A]" />
                  Konfirmasi Serah Terima Jenazah Pulang
                </p>
                <button
                  onClick={() => setShowHandoverBox(false)}
                  className="text-[#6565A8] hover:underline cursor-pointer"
                >
                  Batal
                </button>
              </div>
              <p className="text-[#6565A8]">
                Setelah serah terima dikonfirmasi, <strong>{bedCode}</strong> akan otomatis berstatus{' '}
                <strong>Kosong / Tersedia</strong> dan tercatat pada Laporan Ringkas hari ini.
              </p>
              <div className="flex flex-wrap gap-2">
                <input
                  value={handoverNote}
                  onChange={(e) => setHandoverNote(e.target.value)}
                  placeholder="Catatan serah terima (mis. diterima langsung oleh anak kandung & ambulans berangkat)"
                  className="flex-1 min-w-[220px] px-3 py-2 rounded-xl bg-white border border-[#A5A5DF] focus:outline-none focus:border-[#34346A]"
                />
                <button
                  onClick={handleHandoverSubmit}
                  className="px-4 py-2 rounded-full bg-[#34346A] text-white font-semibold hover:bg-[#6565A8] transition cursor-pointer"
                >
                  Selesaikan Serah Terima
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Action Footer */}
        <div className="px-5 py-3.5 bg-[#FAF9FF] border-t border-[#D7D5FF] flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {/* Pindah Bed */}
            {(role === 'petugas' || role === 'kepala') && corpse.bedId !== null && (
              <button
                onClick={() => {
                  setTargetBed(emptyBedIds[0] ?? 0);
                  setShowMoveBox((v) => !v);
                  setShowHandoverBox(false);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold bg-white text-[#17172B] border border-[#A5A5DF] hover:bg-[#D7D5FF]/60 transition cursor-pointer"
              >
                <ArrowRightLeft className="w-3.5 h-3.5 text-[#6565A8]" />
                Pindah Bed
              </button>
            )}

            {/* Koreksi Data for Kepala Instalasi */}
            {role === 'kepala' && (
              <button
                onClick={() => setEditingSupervisor((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold bg-[#D7D5FF] text-[#17172B] hover:bg-[#A5A5DF] transition cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" />
                Koreksi Data
              </button>
            )}

            {/* Validasi Kasir shortcut (for Kasir or Kepala) */}
            {!paid && (role === 'kasir' || role === 'kepala') && (
              <button
                onClick={() => setShowPayBox((v) => !v)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 transition cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                Validasi Kasir
              </button>
            )}

            {/* Dokter shortcut */}
            {role === 'dokter' && (
              <button
                onClick={() => {
                  onClose();
                  setActiveTab('dokumen');
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-[#34346A] text-white hover:bg-[#6565A8] transition cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5" />
                Isi / Setujui Surat Kematian
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Cetak Surat Keterangan Kematian */}
            <button
              onClick={() => onOpenPrint(corpse, 'surat_kematian')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold bg-white text-[#34346A] border border-[#6565A8] hover:bg-[#D7D5FF]/60 transition cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              Surat Kematian
            </button>

            {/* Cetak Surat Jalan — LOCKED until Kasir validates! */}
            <button
              disabled={!paid}
              onClick={() => onOpenPrint(corpse, 'surat_jalan')}
              title={
                paid
                  ? 'Cetak Berita Acara Serah Terima & Surat Jalan'
                  : 'Terkunci: Menunggu Validasi Lunas / Jaminan dari Kasir'
              }
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold transition ${
                paid
                  ? 'bg-[#6565A8] text-white hover:bg-[#34346A] cursor-pointer'
                  : 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
              }`}
            >
              {paid ? <Printer className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
              Surat Jalan
            </button>

            {/* Serah Terima Pulang */}
            {(role === 'petugas' || role === 'admin' || role === 'kepala') && corpse.bedId !== null && (
              <button
                disabled={!paid}
                onClick={() => {
                  setShowHandoverBox((v) => !v);
                  setShowMoveBox(false);
                }}
                title={
                  paid
                    ? 'Catat serah terima jenazah pulang & kosongkan bed'
                    : 'Menunggu validasi pembayaran Kasir sebelum serah terima pulang'
                }
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold transition ${
                  paid
                    ? 'bg-[#34346A] text-white hover:bg-[#17172B] cursor-pointer'
                    : 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
                }`}
              >
                <UserCheck className="w-3.5 h-3.5" />
                Serah Terima Pulang
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
