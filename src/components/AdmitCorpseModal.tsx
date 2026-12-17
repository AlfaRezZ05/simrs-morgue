import React, { useState } from 'react';
import { AlertTriangle, PlusCircle, Snowflake, X } from 'lucide-react';
import { MortuaryBedIcon } from './MortuaryBedIcon';
import { OriginUnit, TransferOrder } from '../types/morgue';
import { useMorgue } from '../context/MorgueContext';
import { formatSlotLabel, getSlotTemperature, isChillerSlot } from '../data/seedData';

interface AdmitCorpseModalProps {
  initialSlotId: string;
  prefillOrder?: TransferOrder | null;
  onClose: () => void;
}

export const AdmitCorpseModal: React.FC<AdmitCorpseModalProps> = ({
  initialSlotId,
  prefillOrder,
  onClose,
}) => {
  const { emptyBedSlots, emptyChillerSlots, allEmptySlots, admitCorpse, lookupPatientIhs } =
    useMorgue();
  const [slotId, setSlotId] = useState<string>(initialSlotId || allEmptySlots[0] || 'B03');
  const [nama, setNama] = useState(prefillOrder?.namaPasien ?? '');
  const [noRm, setNoRm] = useState(prefillOrder?.noRm ?? '');
  const [nik, setNik] = useState('');
  const [ihsLookupInfo, setIhsLookupInfo] = useState<string | null>(null);
  const [umur, setUmur] = useState(prefillOrder ? String(prefillOrder.umur) : '');
  const [jenisKelamin, setJenisKelamin] = useState<'Laki-laki' | 'Perempuan'>(
    prefillOrder?.jenisKelamin ?? 'Laki-laki'
  );
  const [agama, setAgama] = useState('Islam');
  const [alamat, setAlamat] = useState('');
  const [asalRuangan, setAsalRuangan] = useState<OriginUnit>(prefillOrder?.asalRuangan ?? 'IGD');
  const [detailRuangan, setDetailRuangan] = useState(prefillOrder?.detailRuangan ?? '');
  const [jamMeninggal, setJamMeninggal] = useState(prefillOrder?.jamMeninggal ?? '11:45');
  const [infeksius, setInfeksius] = useState(prefillOrder?.infeksius ?? false);
  const [catatanInfeksius, setCatatanInfeksius] = useState(prefillOrder?.catatanInfeksius ?? '');
  const [barangBawaan, setBarangBawaan] = useState(prefillOrder?.barangBawaan ?? '');

  const isChiller = isChillerSlot(slotId);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nama.trim()) return;
    const created = admitCorpse({
      slotId,
      nama,
      noRm,
      nik,
      umur: Number(umur) || 55,
      jenisKelamin,
      agama,
      alamat,
      asalRuangan,
      detailRuangan,
      jamMeninggal,
      infeksius,
      catatanInfeksius,
      barangBawaan,
      fromOrderId: prefillOrder?.id,
    });
    if (created) {
      onClose();
    }
  };

  return (
    <div
      className="animate-backdrop-in fixed inset-0 z-50 bg-slate-900/35 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="animate-modal-pop w-full max-w-2xl rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className={`text-white px-5 py-4 flex items-center justify-between gap-3 ${
            isChiller ? 'bg-gradient-to-r from-slate-900 to-sky-900' : 'bg-[#635F9E]'
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white/15 flex items-center justify-center">
              {isChiller ? <Snowflake className="w-5 h-5" /> : <MortuaryBedIcon className="w-5 h-5" />}
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold">
                Penerimaan Jenazah Baru — {formatSlotLabel(slotId)}
              </h2>
              <p className="text-xs text-[#E6E4F7]">
                {isChiller
                  ? `Penempatan di Unit Chiller Pendingin (${getSlotTemperature(slotId)})`
                  : prefillOrder
                    ? `Dari Order Perawat Ruangan (${prefillOrder.asalRuangan} — ${prefillOrder.detailRuangan})`
                    : 'Isi data singkat penerimaan dari IGD, ICU, Rawat Inap, atau kiriman luar RS'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
            aria-label="Tutup"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 max-h-[75vh] overflow-y-auto space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="space-y-1">
              <span className="font-semibold text-[#524E8A]">Penempatan Bed / Chiller *</span>
              <select
                value={slotId}
                onChange={(e) => setSlotId(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 font-semibold text-slate-900"
              >
                {emptyBedSlots.length > 0 && (
                  <optgroup label="10 Bed Jenazah (Kosong)">
                    {emptyBedSlots.map((sid) => (
                      <option key={sid} value={sid}>
                        {formatSlotLabel(sid)} (Kosong)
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
              <span className="font-semibold text-[#524E8A]">Asal Ruangan *</span>
              <select
                value={asalRuangan}
                onChange={(e) => setAsalRuangan(e.target.value as OriginUnit)}
                className="w-full px-3 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-900"
              >
                <option value="IGD">IGD</option>
                <option value="ICU">ICU</option>
                <option value="Rawat Inap">Rawat Inap</option>
                <option value="Kiriman Luar RS">Kiriman Luar RS</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[#524E8A]">Detail Ruangan / Asal</span>
              <input
                value={detailRuangan}
                onChange={(e) => setDetailRuangan(e.target.value)}
                placeholder="Mis. Ruang Melati 302 / Kiriman Polisi"
                className="w-full px-3 py-2.5 rounded-xl bg-white border border-slate-200"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="space-y-1">
              <span className="font-semibold text-[#524E8A]">Nama Lengkap Jenazah *</span>
              <input
                required
                value={nama}
                onChange={(e) => setNama(e.target.value)}
                placeholder="Contoh: Tn. Agus Prasetyo"
                className="w-full px-3 py-2.5 rounded-xl bg-white border border-slate-200"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[#524E8A]">No. Rekam Medis (RM)</span>
              <input
                value={noRm}
                onChange={(e) => setNoRm(e.target.value)}
                placeholder="Otomatis jika dikosongkan"
                className="w-full px-3 py-2.5 rounded-xl bg-white border border-slate-200"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <label className="space-y-1">
              <span className="font-semibold text-[#524E8A]">Umur (Th) *</span>
              <input
                type="number"
                required
                min={0}
                max={130}
                value={umur}
                onChange={(e) => setUmur(e.target.value)}
                placeholder="60"
                className="w-full px-3 py-2.5 rounded-xl bg-white border border-slate-200"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[#524E8A]">Jenis Kelamin</span>
              <select
                value={jenisKelamin}
                onChange={(e) => setJenisKelamin(e.target.value as 'Laki-laki' | 'Perempuan')}
                className="w-full px-3 py-2.5 rounded-xl bg-white border border-slate-200"
              >
                <option value="Laki-laki">Laki-laki</option>
                <option value="Perempuan">Perempuan</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[#524E8A]">Agama</span>
              <select
                value={agama}
                onChange={(e) => setAgama(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-white border border-slate-200"
              >
                <option value="Islam">Islam</option>
                <option value="Kristen">Kristen</option>
                <option value="Katolik">Katolik</option>
                <option value="Hindu">Hindu</option>
                <option value="Buddha">Buddha</option>
                <option value="Konghucu">Konghucu</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[#524E8A]">Jam Meninggal *</span>
              <input
                type="time"
                required
                value={jamMeninggal}
                onChange={(e) => setJamMeninggal(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-white border border-slate-200"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="space-y-1">
              <span className="font-semibold text-[#524E8A]">NIK Pasien (Opsional)</span>
              <input
                value={nik}
                onChange={(e) => {
                  const val = e.target.value;
                  setNik(val);
                  const digits = val.replace(/\D/g, '');
                  if (digits.length === 16) {
                    setIhsLookupInfo('Mencari IHS SATUSEHAT...');
                    void lookupPatientIhs(digits, nama).then((res) => {
                      setIhsLookupInfo(
                        res.ok && res.ihsNumber
                          ? `Terverifikasi SATUSEHAT · IHS: ${res.ihsNumber}`
                          : res.error || null
                      );
                    });
                  } else {
                    setIhsLookupInfo(null);
                  }
                }}
                placeholder="16 digit NIK"
                className="w-full px-3 py-2.5 rounded-xl bg-white border border-slate-200"
              />
              {ihsLookupInfo && (
                <span className="block text-[11px] font-medium text-emerald-700">
                  {ihsLookupInfo}
                </span>
              )}
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[#524E8A]">Alamat Singkat</span>
              <input
                value={alamat}
                onChange={(e) => setAlamat(e.target.value)}
                placeholder="Contoh: Jl. Raya ITS No. 10, Surabaya"
                className="w-full px-3 py-2.5 rounded-xl bg-white border border-slate-200"
              />
            </label>
          </div>

          <div
            className={`rounded-2xl p-3.5 border transition ${
              infeksius ? 'bg-rose-50 border-rose-300' : 'bg-slate-50 border-slate-200'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <AlertTriangle
                  className={`w-4 h-4 ${infeksius ? 'text-rose-600' : 'text-slate-500'}`}
                />
                <span className="font-bold text-slate-900">Status Penyakit Menular / Infeksius</span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setInfeksius(false)}
                  className={`px-3 py-1 rounded-lg font-semibold transition cursor-pointer ${
                    !infeksius
                      ? 'bg-[#635F9E] text-white'
                      : 'bg-white text-slate-500 border border-slate-200'
                  }`}
                >
                  Non-Menular
                </button>
                <button
                  type="button"
                  onClick={() => setInfeksius(true)}
                  className={`px-3 py-1 rounded-lg font-semibold transition cursor-pointer ${
                    infeksius
                      ? 'bg-rose-600 text-white'
                      : 'bg-white text-rose-700 border border-rose-300'
                  }`}
                >
                  Penyakit Menular
                </button>
              </div>
            </div>
            {infeksius && (
              <input
                value={catatanInfeksius}
                onChange={(e) => setCatatanInfeksius(e.target.value)}
                placeholder="Catat jenis penyakit menular & protokol APD / peti kedap..."
                className="mt-2.5 w-full px-3 py-2 rounded-xl bg-white border border-rose-300"
              />
            )}
          </div>

          <label className="block space-y-1">
            <span className="font-semibold text-[#524E8A]">Pencatatan Barang Bawaan Jenazah</span>
            <textarea
              rows={2}
              value={barangBawaan}
              onChange={(e) => setBarangBawaan(e.target.value)}
              placeholder="Contoh: 1 jam tangan, cincin emas, KTP asli, dompet"
              className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200"
            />
          </label>

          <div className="pt-2 border-t border-slate-200 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-200 bg-white text-slate-900 font-semibold hover:bg-slate-50 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={allEmptySlots.length === 0}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-[#635F9E] text-white font-semibold hover:bg-[#635F9E] disabled:opacity-40 transition cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" />
              Simpan &amp; Tempatkan ke {formatSlotLabel(slotId)}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
