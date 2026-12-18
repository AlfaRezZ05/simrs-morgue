import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Send,
  UserPlus,
} from 'lucide-react';
import { useMorgue } from '../context/MorgueContext';
import { MortuaryBedIcon } from './MortuaryBedIcon';
import { OriginUnit, TransferOrder } from '../types/morgue';
import { formatSlotLabel, getSlotTemperature } from '../data/seedData';

interface IntakeOrdersViewProps {
  onOpenAdmitModal: (slotId: string, order?: TransferOrder) => void;
  onSelectSlot: (slotId: string) => void;
}

export const IntakeOrdersView: React.FC<IntakeOrdersViewProps> = ({
  onOpenAdmitModal,
  onSelectSlot,
}) => {
  const {
    role,
    currentUser,
    orders,
    emptyBedSlots,
    emptyChillerSlots,
    allEmptySlots,
    createTransferOrder,
    admitCorpse,
  } = useMorgue();

  // Order form state (Perawat Ruangan)
  const [ordNama, setOrdNama] = useState('');
  const [ordRm, setOrdRm] = useState('');
  const [ordUmur, setOrdUmur] = useState('');
  const [ordJk, setOrdJk] = useState<'Laki-laki' | 'Perempuan'>('Laki-laki');
  const [ordAsal, setOrdAsal] = useState<Exclude<OriginUnit, 'Kiriman Luar RS'>>('IGD');
  const [ordDetail, setOrdDetail] = useState('');
  const [ordJam, setOrdJam] = useState('12:00');
  const [ordInf, setOrdInf] = useState(false);
  const [ordInfNote, setOrdInfNote] = useState('');
  const [ordBarang, setOrdBarang] = useState('');
  const [ordPerawat, setOrdPerawat] = useState(
    currentUser?.displayName || 'Ns. Faila Lestari, S.Kep'
  );

  // Direct admit form state (Petugas / Kepala — termasuk Kiriman Luar RS & Chiller)
  const [dirSlot, setDirSlot] = useState<string>(allEmptySlots[0] ?? 'B03');
  const [dirNama, setDirNama] = useState('');
  const [dirRm, setDirRm] = useState('');
  const [dirUmur, setDirUmur] = useState('');
  const [dirJk, setDirJk] = useState<'Laki-laki' | 'Perempuan'>('Laki-laki');
  const [dirAsal, setDirAsal] = useState<OriginUnit>('Kiriman Luar RS');
  const [dirDetail, setDirDetail] = useState('');
  const [dirJam, setDirJam] = useState('12:00');
  const [dirInf, setDirInf] = useState(false);
  const [dirInfNote, setDirInfNote] = useState('');
  const [dirBarang, setDirBarang] = useState('');

  const pendingOrders = orders.filter((o) => o.status === 'menunggu_jemput');

  const handleOrderSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ordNama.trim()) return;
    createTransferOrder({
      namaPasien: ordNama.trim(),
      noRm: ordRm.trim() || `RM-2026-04${Math.floor(220 + Math.random() * 700)}`,
      umur: Number(ordUmur) || 60,
      jenisKelamin: ordJk,
      asalRuangan: ordAsal,
      detailRuangan: ordDetail.trim() || ordAsal,
      jamMeninggal: ordJam,
      infeksius: ordInf,
      catatanInfeksius: ordInf ? ordInfNote : undefined,
      barangBawaan: ordBarang.trim() || 'Tidak ada barang berharga',
      pengirimPerawat: ordPerawat.trim() || 'Perawat Ruangan',
    });
    setOrdNama('');
    setOrdRm('');
    setOrdUmur('');
    setOrdDetail('');
    setOrdInf(false);
    setOrdInfNote('');
    setOrdBarang('');
  };

  const handleDirectAdmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!dirNama.trim() || allEmptySlots.length === 0) return;
    const targetSlot = allEmptySlots.includes(dirSlot) ? dirSlot : allEmptySlots[0];
    const ok = admitCorpse({
      slotId: targetSlot,
      nama: dirNama,
      noRm: dirRm,
      nik: '',
      umur: Number(dirUmur) || 55,
      jenisKelamin: dirJk,
      agama: 'Islam',
      alamat: '',
      asalRuangan: dirAsal,
      detailRuangan: dirDetail,
      jamMeninggal: dirJam,
      infeksius: dirInf,
      catatanInfeksius: dirInfNote,
      barangBawaan: dirBarang,
    });
    if (ok) {
      setDirNama('');
      setDirRm('');
      setDirUmur('');
      setDirDetail('');
      setDirInf(false);
      setDirInfNote('');
      setDirBarang('');
    }
  };

  const isNurseView = role === 'perawat';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      <div className="lg:col-span-6 rounded-xl bg-white border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 bg-[#7B75C9] text-white flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold flex items-center gap-2">
              {isNurseView ? <Send className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
              {isNurseView
                ? 'Kirim Order Pemindahan Pasien Meninggal'
                : 'Form Penerimaan Jenazah Langsung'}
            </h2>
            <p className="text-xs text-[#EAF7ED] mt-0.5">
              {isNurseView
                ? 'Perawat IGD / Rawat Inap / ICU mengirim permintaan jemput ke Kamar Jenazah'
                : 'Terima jenazah langsung ke 10 Bed atau 4 Chiller Pendingin (2°C)'}
            </p>
          </div>
          <span className="px-3 py-1 rounded-lg bg-white/15 text-xs font-semibold shrink-0">
            {emptyBedSlots.length} Bed · {emptyChillerSlots.length} Chiller
          </span>
        </div>

        {isNurseView ? (
          <form onSubmit={handleOrderSubmit} className="p-5 space-y-3.5 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="font-semibold text-[#2A3B63]">Nama Pasien Meninggal *</span>
                <input
                  required
                  value={ordNama}
                  onChange={(e) => setOrdNama(e.target.value)}
                  placeholder="Contoh: Ny. Kartini Sari"
                  className="w-full px-3 py-2.5 rounded-xl bg-white border border-slate-200"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-[#2A3B63]">No. RM</span>
                <input
                  value={ordRm}
                  onChange={(e) => setOrdRm(e.target.value)}
                  placeholder="RM-2026-04xxx"
                  className="w-full px-3 py-2.5 rounded-xl bg-white border border-slate-200"
                />
              </label>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <label className="space-y-1">
                <span className="font-semibold text-[#2A3B63]">Asal Ruangan *</span>
                <select
                  value={ordAsal}
                  onChange={(e) =>
                    setOrdAsal(e.target.value as Exclude<OriginUnit, 'Kiriman Luar RS'>)
                  }
                  className="w-full px-3 py-2.5 rounded-xl bg-white border border-slate-200"
                >
                  <option value="IGD">IGD</option>
                  <option value="ICU">ICU</option>
                  <option value="Rawat Inap">Rawat Inap</option>
                </select>
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-[#2A3B63]">Kamar / Bed Asal</span>
                <input
                  value={ordDetail}
                  onChange={(e) => setOrdDetail(e.target.value)}
                  placeholder="Mis. Ruang Mawar 205"
                  className="w-full px-3 py-2.5 rounded-xl bg-white border border-slate-200"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-[#2A3B63]">Jam Meninggal *</span>
                <input
                  type="time"
                  required
                  value={ordJam}
                  onChange={(e) => setOrdJam(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-white border border-slate-200"
                />
              </label>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <label className="space-y-1">
                <span className="font-semibold text-[#2A3B63]">Umur (Th) *</span>
                <input
                  type="number"
                  required
                  value={ordUmur}
                  onChange={(e) => setOrdUmur(e.target.value)}
                  placeholder="62"
                  className="w-full px-3 py-2.5 rounded-xl bg-white border border-slate-200"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-[#2A3B63]">Jenis Kelamin</span>
                <select
                  value={ordJk}
                  onChange={(e) => setOrdJk(e.target.value as 'Laki-laki' | 'Perempuan')}
                  className="w-full px-3 py-2.5 rounded-xl bg-white border border-slate-200"
                >
                  <option value="Laki-laki">Laki-laki</option>
                  <option value="Perempuan">Perempuan</option>
                </select>
              </label>
              <label className="space-y-1 col-span-2 sm:col-span-1">
                <span className="font-semibold text-[#2A3B63]">Perawat Pengirim</span>
                <input
                  value={ordPerawat}
                  onChange={(e) => setOrdPerawat(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-white border border-slate-200"
                />
              </label>
            </div>

            <div
              className={`rounded-xl p-3 border ${
                ordInf ? 'bg-rose-50 border-rose-300' : 'bg-slate-50 border-slate-200'
              }`}
            >
              <label className="flex items-center gap-2 font-semibold text-slate-900 cursor-pointer">
                <input
                  type="checkbox"
                  checked={ordInf}
                  onChange={(e) => setOrdInf(e.target.checked)}
                  className="w-4 h-4 accent-rose-600"
                />
                Pasien dengan Penyakit Menular (Infeksius — perlu APD &amp; kantong kedap)
              </label>
              {ordInf && (
                <input
                  value={ordInfNote}
                  onChange={(e) => setOrdInfNote(e.target.value)}
                  placeholder="Tulis keterangan penyakit menular..."
                  className="mt-2 w-full px-3 py-2 rounded-xl bg-white border border-rose-300"
                />
              )}
            </div>

            <label className="block space-y-1">
              <span className="font-semibold text-[#2A3B63]">Catatan Barang Bawaan Pasien</span>
              <input
                value={ordBarang}
                onChange={(e) => setOrdBarang(e.target.value)}
                placeholder="Mis. KTP, jam tangan, kartu BPJS"
                className="w-full px-3 py-2.5 rounded-xl bg-white border border-slate-200"
              />
            </label>

            <button
              type="submit"
              className="w-full py-2.5 rounded-lg bg-[#7B75C9] text-white font-semibold hover:bg-[#7B75C9] transition flex items-center justify-center gap-2 cursor-pointer"
            >
              <Send className="w-4 h-4" />
              Kirim Order ke Kamar Jenazah
            </button>
          </form>
        ) : (
          <form onSubmit={handleDirectAdmit} className="p-5 space-y-3.5 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="font-semibold text-[#2A3B63]">Pilih Bed / Chiller Kosong *</span>
                <select
                  value={allEmptySlots.includes(dirSlot) ? dirSlot : allEmptySlots[0] ?? ''}
                  onChange={(e) => setDirSlot(e.target.value)}
                  disabled={allEmptySlots.length === 0}
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 font-semibold text-slate-900"
                >
                  {emptyBedSlots.length > 0 && (
                    <optgroup label="10 Bed Jenazah (Kosong)">
                      {emptyBedSlots.map((sid) => (
                        <option key={sid} value={sid}>
                          {formatSlotLabel(sid)} — Kosong
                        </option>
                      ))}
                    </optgroup>
                  )}
                  {emptyChillerSlots.length > 0 && (
                    <optgroup label="Unit Chiller Pendingin 2°C (Kosong)">
                      {emptyChillerSlots.map((sid) => (
                        <option key={sid} value={sid}>
                          {formatSlotLabel(sid)} — {getSlotTemperature(sid)}
                        </option>
                      ))}
                    </optgroup>
                  )}
                </select>
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-[#2A3B63]">Asal Jenazah *</span>
                <select
                  value={dirAsal}
                  onChange={(e) => setDirAsal(e.target.value as OriginUnit)}
                  className="w-full px-3 py-2.5 rounded-xl bg-white border border-slate-200"
                >
                  <option value="IGD">IGD</option>
                  <option value="ICU">ICU</option>
                  <option value="Rawat Inap">Rawat Inap</option>
                  <option value="Kiriman Luar RS">Kiriman Luar RS</option>
                </select>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="font-semibold text-[#2A3B63]">Nama Lengkap Jenazah *</span>
                <input
                  required
                  value={dirNama}
                  onChange={(e) => setDirNama(e.target.value)}
                  placeholder="Nama jenazah / Mr. X"
                  className="w-full px-3 py-2.5 rounded-xl bg-white border border-slate-200"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-[#2A3B63]">No. RM (Opsional)</span>
                <input
                  value={dirRm}
                  onChange={(e) => setDirRm(e.target.value)}
                  placeholder="Otomatis jika dikosongkan"
                  className="w-full px-3 py-2.5 rounded-xl bg-white border border-slate-200"
                />
              </label>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <label className="space-y-1">
                <span className="font-semibold text-[#2A3B63]">Umur (Th) *</span>
                <input
                  type="number"
                  required
                  value={dirUmur}
                  onChange={(e) => setDirUmur(e.target.value)}
                  placeholder="55"
                  className="w-full px-3 py-2.5 rounded-xl bg-white border border-slate-200"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-[#2A3B63]">Jenis Kelamin</span>
                <select
                  value={dirJk}
                  onChange={(e) => setDirJk(e.target.value as 'Laki-laki' | 'Perempuan')}
                  className="w-full px-3 py-2.5 rounded-xl bg-white border border-slate-200"
                >
                  <option value="Laki-laki">Laki-laki</option>
                  <option value="Perempuan">Perempuan</option>
                </select>
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-[#2A3B63]">Jam Wafat *</span>
                <input
                  type="time"
                  required
                  value={dirJam}
                  onChange={(e) => setDirJam(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-white border border-slate-200"
                />
              </label>
            </div>

            <label className="block space-y-1">
              <span className="font-semibold text-[#2A3B63]">Detail Ruangan / Instansi Pengirim</span>
              <input
                value={dirDetail}
                onChange={(e) => setDirDetail(e.target.value)}
                placeholder="Mis. Kiriman Ambulans Puskesmas / Ruang Dahlia 102"
                className="w-full px-3 py-2.5 rounded-xl bg-white border border-slate-200"
              />
            </label>

            <div
              className={`rounded-xl p-3 border ${
                dirInf ? 'bg-rose-50 border-rose-300' : 'bg-slate-50 border-slate-200'
              }`}
            >
              <label className="flex items-center gap-2 font-semibold text-slate-900 cursor-pointer">
                <input
                  type="checkbox"
                  checked={dirInf}
                  onChange={(e) => setDirInf(e.target.checked)}
                  className="w-4 h-4 accent-rose-600"
                />
                Penyakit Menular / Infeksius
              </label>
              {dirInf && (
                <input
                  value={dirInfNote}
                  onChange={(e) => setDirInfNote(e.target.value)}
                  placeholder="Catatan protokol infeksius..."
                  className="mt-2 w-full px-3 py-2 rounded-xl bg-white border border-rose-300"
                />
              )}
            </div>

            <label className="block space-y-1">
              <span className="font-semibold text-[#2A3B63]">Pencatatan Barang Bawaan</span>
              <input
                value={dirBarang}
                onChange={(e) => setDirBarang(e.target.value)}
                placeholder="Catat barang pribadi / identitas yang menyertai jenazah"
                className="w-full px-3 py-2.5 rounded-xl bg-white border border-slate-200"
              />
            </label>

            <button
              type="submit"
              disabled={allEmptySlots.length === 0}
              className="w-full py-2.5 rounded-lg bg-[#7B75C9] text-white font-semibold hover:bg-[#7B75C9] disabled:opacity-40 transition flex items-center justify-center gap-2 cursor-pointer"
            >
              <MortuaryBedIcon className="w-4 h-4" />
              Terima Jenazah &amp; Tempatkan ke Unit
            </button>
          </form>
        )}
      </div>

      {/* Right Column: Order Pemindahan dari Perawat Ruangan */}
      <div className="lg:col-span-6 rounded-xl bg-white border border-slate-200 shadow-sm overflow-hidden flex flex-col">
        <div className="px-5 py-4 border-b border-slate-200 bg-slate-50/80 flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Antrean Order Pemindahan dari Ruangan
            </h2>
            <p className="text-xs text-slate-500">
              Pantau order dari IGD / ICU / Rawat Inap dan status penempatan di Bed atau Chiller
            </p>
          </div>
          <span className="px-3 py-1 rounded-lg bg-[#E0FAFF] text-slate-900 text-xs font-bold shrink-0">
            {pendingOrders.length} Menunggu
          </span>
        </div>

        <div className="p-5 space-y-3 flex-1">
          {orders.length === 0 && (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 p-8 text-center text-xs text-slate-500">
              Tidak ada antrean order pemindahan saat ini.
            </div>
          )}
          {orders.map((ord) => {
            const isPending = ord.status === 'menunggu_jemput';
            return (
              <div
                key={ord.id}
                className={`rounded-2xl p-4 border transition ${
                  isPending ? 'bg-slate-50/80 border-slate-300' : 'bg-white border-slate-200'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-bold text-slate-900">{ord.namaPasien}</span>
                      <span className="px-2.5 py-0.5 rounded-lg text-[11px] font-semibold bg-[#E0FAFF] text-slate-900">
                        {ord.asalRuangan}
                      </span>
                      {ord.infeksius && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] font-semibold bg-rose-600 text-white">
                          <AlertTriangle className="w-3 h-3" />
                          Menular
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {ord.noRm} · {ord.umur} th ({ord.jenisKelamin}) · {ord.detailRuangan}
                    </p>
                  </div>

                  {isPending ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-amber-100 text-amber-800">
                      <Clock className="w-3 h-3" />
                      Menunggu Diterima KMJ
                    </span>
                  ) : (
                    <button
                      onClick={() => ord.assignedSlotId && onSelectSlot(ord.assignedSlotId)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-emerald-100 text-emerald-800 hover:bg-emerald-200 transition cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Sudah di {formatSlotLabel(ord.assignedSlotId)}
                    </button>
                  )}
                </div>

                <div className="mt-2.5 pt-2.5 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                  <div>
                    <p>
                      Wafat: <strong className="text-slate-900">{ord.jamMeninggal} WIB</strong> ·
                      Order: {ord.waktuOrder} ({ord.pengirimPerawat})
                    </p>
                    <p className="mt-0.5">Barang: {ord.barangBawaan}</p>
                  </div>

                  {isPending && role !== 'perawat' && allEmptySlots.length > 0 && (
                    <button
                      onClick={() => onOpenAdmitModal(allEmptySlots[0], ord)}
                      className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#7B75C9] text-white text-xs font-semibold hover:bg-[#7B75C9] transition cursor-pointer"
                    >
                      Terima &amp; Masuk Unit
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
