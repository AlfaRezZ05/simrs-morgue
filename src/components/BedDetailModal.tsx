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
  Snowflake,
  UserCheck,
  X,
} from 'lucide-react';
import { CorpseRecord, OriginUnit, PaymentStatus, PrintDocType } from '../types/morgue';
import { useMorgue } from '../context/MorgueContext';
import {
  PROCEDURE_CATALOG,
  calculateTotalCost,
  formatRupiah,
  formatSlotLabel,
  getPaymentStatusLabel,
  getSlotTemperature,
  isChillerSlot,
  isPaymentValidated,
} from '../data/seedData';

interface BedDetailModalProps {
  corpse: CorpseRecord;
  onClose: () => void;
  onSlotMoved: (targetSlotId: string) => void;
  onOpenPrint: (corpse: CorpseRecord, docType: PrintDocType) => void;
}

export const BedDetailModal: React.FC<BedDetailModalProps> = ({
  corpse,
  onClose,
  onSlotMoved,
  onOpenPrint,
}) => {
  const {
    role,
    emptyBedSlots,
    emptyChillerSlots,
    allEmptySlots,
    moveSlot,
    toggleProcedure,
    validatePayment,
    completeHandover,
    supervisorEditCorpse,
    openDokumenForCorpse,
    resyncCorpseSatusehat,
  } = useMorgue();

  const [showMoveBox, setShowMoveBox] = useState(false);
  const [targetSlot, setTargetSlot] = useState<string>(allEmptySlots[0] ?? '');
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
  const isChiller = isChillerSlot(corpse.slotId);
  const totalCost = calculateTotalCost(corpse.tindakan, corpse.storageKind);
  const slotLabel = formatSlotLabel(corpse.slotId);
  const slotTemp = getSlotTemperature(corpse.slotId);

  const handleMoveSubmit = () => {
    if (!targetSlot) return;
    const ok = moveSlot(corpse.id, targetSlot);
    if (ok) {
      setShowMoveBox(false);
      onSlotMoved(targetSlot);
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
      className="animate-backdrop-in fixed inset-0 z-50 bg-slate-900/35 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="animate-modal-pop w-full max-w-3xl rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className={`text-white px-5 py-4 flex items-start justify-between gap-3 ${
            isChiller ? 'bg-gradient-to-r from-slate-900 to-sky-900' : 'bg-slate-900'
          }`}
        >
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1 px-3 py-0.5 rounded-lg text-xs font-bold ${
                  isChiller ? 'bg-cyan-500 text-white' : 'bg-[#7B75C9] text-white'
                }`}
              >
                {isChiller && <Snowflake className="w-3.5 h-3.5" />}
                {slotLabel} · {slotTemp}
              </span>
              {corpse.infeksius ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-xs font-semibold bg-rose-600 text-white">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Penyakit Menular (Infeksius)
                </span>
              ) : (
                <span className="px-2.5 py-0.5 rounded-lg text-xs font-semibold bg-[#E0FAFF] text-slate-900">
                  Non-Infeksius
                </span>
              )}
              {paid ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-xs font-semibold bg-emerald-500/20 text-emerald-200 border border-emerald-400/40">
                  <BadgeCheck className="w-3.5 h-3.5" />
                  {getPaymentStatusLabel(corpse.kasir.statusPembayaran)}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-xs font-semibold bg-amber-500/20 text-amber-200 border border-amber-400/40">
                  <Lock className="w-3.5 h-3.5" />
                  Menunggu Validasi Kasir
                </span>
              )}
            </div>
            <h2 className="text-lg sm:text-xl font-bold truncate">{corpse.nama}</h2>
            <p className="text-xs text-[#EAF7ED]">
              No. RM: <span className="font-semibold text-white">{corpse.noRm}</span> · Umur:{' '}
              {corpse.umur} th ({corpse.jenisKelamin}) · Asal: {corpse.asalRuangan} (
              {corpse.detailRuangan})
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center shrink-0 transition cursor-pointer"
            aria-label="Tutup"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 max-h-[75vh] overflow-y-auto space-y-4">
          {corpse.infeksius && (
            <div className="rounded-2xl bg-rose-50 border border-rose-300 p-3.5 flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              <div className="text-xs text-rose-900 space-y-0.5">
                <p className="font-bold">Protokol Kasus Penyakit Menular Aktif</p>
                <p>{corpse.catatanInfeksius}</p>
              </div>
            </div>
          )}

          {editingSupervisor ? (
            <form
              onSubmit={handleSupervisorSave}
              className="rounded-2xl bg-slate-50 border border-slate-300 p-4 space-y-3"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Edit3 className="w-4 h-4 text-[#2A3B63]" />
                  Koreksi Data Pasien (Kepala Instalasi)
                </h3>
                <button
                  type="button"
                  onClick={() => setEditingSupervisor(false)}
                  className="text-xs text-slate-500 hover:underline cursor-pointer"
                >
                  Batal
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <label className="space-y-1">
                  <span className="font-medium text-[#2A3B63]">Nama Jenazah</span>
                  <input
                    value={editNama}
                    onChange={(e) => setEditNama(e.target.value)}
                    required
                    className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-medium text-[#2A3B63]">No. Rekam Medis (RM)</span>
                  <input
                    value={editNoRm}
                    onChange={(e) => setEditNoRm(e.target.value)}
                    required
                    className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-medium text-[#2A3B63]">Umur (Tahun)</span>
                  <input
                    type="number"
                    value={editUmur}
                    onChange={(e) => setEditUmur(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-medium text-[#2A3B63]">Jam Meninggal</span>
                  <input
                    value={editJamMeninggal}
                    onChange={(e) => setEditJamMeninggal(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-medium text-[#2A3B63]">Asal Ruangan</span>
                  <select
                    value={editAsal}
                    onChange={(e) => setEditAsal(e.target.value as OriginUnit)}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200"
                  >
                    <option value="IGD">IGD</option>
                    <option value="ICU">ICU</option>
                    <option value="Rawat Inap">Rawat Inap</option>
                    <option value="Kiriman Luar RS">Kiriman Luar RS</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="font-medium text-[#2A3B63]">Detail Ruangan</span>
                  <input
                    value={editDetailRuang}
                    onChange={(e) => setEditDetailRuang(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200"
                  />
                </label>
                <label className="sm:col-span-2 space-y-1">
                  <span className="font-medium text-[#2A3B63]">Barang Bawaan</span>
                  <input
                    value={editBarang}
                    onChange={(e) => setEditBarang(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200"
                  />
                </label>
                <label className="sm:col-span-2 flex items-center gap-2 pt-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editInfeksius}
                    onChange={(e) => setEditInfeksius(e.target.checked)}
                    className="w-4 h-4 accent-[#7B75C9]"
                  />
                  <span className="font-medium text-slate-900">
                    Tandai sebagai kasus Penyakit Menular (Infeksius)
                  </span>
                </label>
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#7B75C9] text-white text-xs font-semibold hover:bg-[#7B75C9] cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  Simpan Koreksi Data
                </button>
              </div>
            </form>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3.5 space-y-2 text-xs">
                <h3 className="font-bold text-[#2A3B63] uppercase tracking-wider text-[11px]">
                  Data Jenazah &amp; Lokasi
                </h3>
                <div className="grid grid-cols-2 gap-y-1.5 gap-x-2">
                  <span className="text-slate-500">Lokasi / Suhu</span>
                  <span className="font-semibold text-slate-900">
                    {slotLabel} ({slotTemp})
                  </span>
                  <span className="text-slate-500">Jam Wafat / Masuk</span>
                  <span className="font-semibold text-slate-900">
                    {corpse.jamMeninggal} / {corpse.jamMasuk} WIB
                  </span>
                  <span className="text-slate-500">Agama</span>
                  <span className="font-semibold text-slate-900">{corpse.agama}</span>
                  <span className="text-slate-500">Alamat</span>
                  <span className="font-medium text-slate-900">{corpse.alamat}</span>
                  <span className="text-slate-500">SATUSEHAT IHS</span>
                  <span className="font-semibold text-emerald-700 inline-flex items-center gap-1.5 flex-wrap">
                    <span className="font-mono">
                      {corpse.satusehat?.ihsNumber || 'Menunggu'}
                    </span>
                    <button
                      type="button"
                      onClick={() => void resyncCorpseSatusehat(corpse.id)}
                      className="text-[10px] underline text-[#2A3B63] hover:text-slate-500 cursor-pointer"
                    >
                      Sinkronkan
                    </button>
                  </span>
                </div>
              </div>

              <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3.5 space-y-2 text-xs">
                <h3 className="font-bold text-[#2A3B63] uppercase tracking-wider text-[11px]">
                  Status Dokumen &amp; Keluarga
                </h3>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500">Surat Kematian (Dokter)</span>
                    <span
                      className={`px-2 py-0.5 rounded-lg font-semibold ${
                        corpse.dokter.disetujui
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {corpse.dokter.disetujui ? 'Disetujui' : 'Menunggu Dokter'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500">KTP / KK Keluarga</span>
                    <span
                      className={`px-2 py-0.5 rounded-lg font-semibold ${
                        corpse.admin.ktpKkTerverifikasi
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-[#E0FAFF] text-[#2A3B63]'
                      }`}
                    >
                      {corpse.admin.ktpKkTerverifikasi ? 'Terverifikasi' : 'Belum Verifikasi'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500">Keluarga Pengambil</span>
                    <span className="font-semibold text-slate-900 truncate max-w-[165px]">
                      {corpse.admin.namaKeluarga || 'Belum dicatat'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500">Jadwal Ambulans</span>
                    <span className="font-medium text-slate-900 truncate max-w-[165px]">
                      {corpse.admin.jadwalAmbulans}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Belongings */}
          <div className="rounded-2xl bg-white border border-slate-200 p-3.5 flex items-start gap-2.5 text-xs">
            <Package className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold text-[#2A3B63]">Barang Bawaan Tercatat: </span>
              <span className="text-slate-900">{corpse.barangBawaan}</span>
            </div>
          </div>

          {/* Checklist Tindakan Pemulasaraan */}
          <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <ClipboardCheck className="w-4 h-4 text-slate-500" />
                Tindakan Pemulasaraan &amp; Biaya
              </h3>
              <span className="px-3 py-1 rounded-lg bg-[#E0FAFF] text-slate-900 text-xs font-bold">
                Total: {formatRupiah(totalCost)}
              </span>
            </div>
            {corpse.storageKind === 'chiller' && (
              <div className="px-3 py-2 rounded-xl bg-cyan-50 border border-cyan-300 flex items-center justify-between text-xs text-cyan-950">
                <span className="inline-flex items-center gap-1.5 font-semibold">
                  <Snowflake className="w-3.5 h-3.5 text-cyan-600" />
                  Fasilitas Chiller Pendingin ({slotTemp})
                </span>
                <span className="font-bold">{formatRupiah(300000)}</span>
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {PROCEDURE_CATALOG.map((proc) => {
                const checked = corpse.tindakan[proc.id];
                const canToggle = role === 'petugas' || role === 'kepala';
                return (
                  <label
                    key={proc.id}
                    className={`flex items-center justify-between gap-2 p-2.5 rounded-xl border text-xs transition ${
                      checked
                        ? 'bg-slate-50 border-slate-300 text-slate-900'
                        : 'bg-white border-slate-200 text-slate-500'
                    } ${canToggle ? 'cursor-pointer hover:border-[#7B75C9]' : 'opacity-85'}`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={!canToggle}
                        onChange={() => toggleProcedure(corpse.id, proc.id)}
                        className="w-4 h-4 accent-[#7B75C9] rounded cursor-pointer"
                      />
                      <span className="font-medium truncate">{proc.label}</span>
                    </span>
                    <span className="font-semibold text-[#2A3B63] shrink-0">
                      {formatRupiah(proc.price)}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Inline Sub-Panels: Move Bed/Chiller | Kasir Validate | Handover */}
          {showMoveBox && (
            <div className="rounded-2xl bg-slate-50 border border-slate-300 p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5 text-xs">
                <ArrowRightLeft className="w-4 h-4 text-[#2A3B63]" />
                <span className="font-semibold text-slate-900">
                  Pindahkan ke Bed atau Chiller Kosong:
                </span>
                {allEmptySlots.length > 0 ? (
                  <select
                    value={targetSlot}
                    onChange={(e) => setTargetSlot(e.target.value)}
                    className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 font-semibold text-slate-900"
                  >
                    {emptyBedSlots.length > 0 && (
                      <optgroup label="Bed Jenazah (Kosong)">
                        {emptyBedSlots.map((sid) => (
                          <option key={sid} value={sid}>
                            {formatSlotLabel(sid)} (Kosong)
                          </option>
                        ))}
                      </optgroup>
                    )}
                    {emptyChillerSlots.length > 0 && (
                      <optgroup label="Chiller Pendingin 2°C (Kosong)">
                        {emptyChillerSlots.map((sid) => (
                          <option key={sid} value={sid}>
                            {formatSlotLabel(sid)} — {getSlotTemperature(sid)} (Kosong)
                          </option>
                        ))}
                      </optgroup>
                    )}
                  </select>
                ) : (
                  <span className="text-rose-600 font-medium">Semua Bed &amp; Chiller terisi</span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setShowMoveBox(false)}
                  className="px-3.5 py-1.5 rounded-lg text-xs font-medium border border-slate-200 bg-white text-slate-900 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  disabled={allEmptySlots.length === 0}
                  onClick={handleMoveSubmit}
                  className="px-4 py-1.5 rounded-lg text-xs font-semibold bg-[#7B75C9] text-white hover:bg-[#7B75C9] disabled:opacity-40 cursor-pointer"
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
                        ? 'bg-[#7B75C9] text-white border-[#7B75C9]'
                        : 'bg-white text-slate-900 border-emerald-300 hover:bg-emerald-100/60'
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
                  className="flex-1 min-w-[200px] px-3 py-2 rounded-xl bg-white border border-emerald-300"
                />
                <button
                  onClick={() => {
                    validatePayment(corpse.id, payChoice, payNote);
                    setShowPayBox(false);
                  }}
                  className="px-4 py-2 rounded-lg bg-emerald-600 text-white font-semibold hover:bg-emerald-700 cursor-pointer"
                >
                  Validasi Lunas / Jaminan
                </button>
              </div>
            </div>
          )}

          {showHandoverBox && (
            <div className="rounded-2xl bg-slate-50 border border-[#7B75C9] p-4 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <p className="font-bold text-slate-900 flex items-center gap-1.5">
                  <UserCheck className="w-4 h-4 text-[#2A3B63]" />
                  Konfirmasi Serah Terima Jenazah Pulang
                </p>
                <button
                  onClick={() => setShowHandoverBox(false)}
                  className="text-slate-500 hover:underline cursor-pointer"
                >
                  Batal
                </button>
              </div>
              <p className="text-slate-500">
                Setelah serah terima dikonfirmasi, <strong>{slotLabel}</strong> akan otomatis
                kembali berstatus <strong>Kosong / Tersedia</strong>.
              </p>
              <div className="flex flex-wrap gap-2">
                <input
                  value={handoverNote}
                  onChange={(e) => setHandoverNote(e.target.value)}
                  placeholder="Catatan serah terima dengan pihak keluarga..."
                  className="flex-1 min-w-[220px] px-3 py-2 rounded-xl bg-white border border-slate-200"
                />
                <button
                  onClick={handleHandoverSubmit}
                  className="px-4 py-2 rounded-lg bg-[#7B75C9] text-white font-semibold hover:bg-[#7B75C9] cursor-pointer"
                >
                  Selesaikan Serah Terima
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Action Footer */}
        <div className="px-5 py-3.5 bg-slate-50/80 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {(role === 'petugas' || role === 'kepala') && corpse.slotId !== null && (
              <button
                onClick={() => {
                  setTargetSlot(allEmptySlots[0] ?? '');
                  setShowMoveBox((v) => !v);
                  setShowHandoverBox(false);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-white text-slate-900 border border-slate-200 hover:bg-slate-100 transition cursor-pointer"
              >
                <ArrowRightLeft className="w-3.5 h-3.5 text-slate-500" />
                Pindah Bed / Chiller
              </button>
            )}

            {role === 'kepala' && (
              <button
                onClick={() => setEditingSupervisor((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#E0FAFF] text-slate-900 hover:bg-slate-400 transition cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" />
                Koreksi Data
              </button>
            )}

            {!paid && (role === 'kasir' || role === 'kepala') && (
              <button
                onClick={() => setShowPayBox((v) => !v)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 transition cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                Validasi Kasir
              </button>
            )}

            {role === 'dokter' && (
              <button
                onClick={() => {
                  onClose();
                  openDokumenForCorpse(corpse.id);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[#7B75C9] text-white hover:bg-[#7B75C9] transition cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5" />
                Isi / Setujui Surat Kematian
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => onOpenPrint(corpse, 'surat_kematian')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-white text-[#2A3B63] border border-slate-300 hover:bg-slate-100 transition cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              Surat Kematian
            </button>

            <button
              disabled={!paid}
              onClick={() => onOpenPrint(corpse, 'surat_jalan')}
              title={
                paid
                  ? 'Cetak Berita Acara Serah Terima & Surat Jalan'
                  : 'Terkunci: Menunggu Validasi Lunas / Jaminan dari Kasir'
              }
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition ${
                paid
                  ? 'bg-[#7B75C9] text-white hover:bg-[#7B75C9] cursor-pointer'
                  : 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
              }`}
            >
              {paid ? <Printer className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
              Surat Jalan
            </button>

            {(role === 'petugas' || role === 'admin' || role === 'kepala') &&
              corpse.slotId !== null && (
                <button
                  disabled={!paid}
                  onClick={() => {
                    setShowHandoverBox((v) => !v);
                    setShowMoveBox(false);
                  }}
                  title={
                    paid
                      ? 'Catat serah terima jenazah pulang & kosongkan unit'
                      : 'Menunggu validasi pembayaran Kasir sebelum serah terima pulang'
                  }
                  className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold transition ${
                    paid
                      ? 'bg-[#7B75C9] text-white hover:bg-slate-900 cursor-pointer'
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
