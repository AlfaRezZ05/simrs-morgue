import React, { useState } from 'react';
import { AlertTriangle, BedDouble, PlusCircle, X } from 'lucide-react';
import { OriginUnit, TransferOrder } from '../types/morgue';
import { useMorgue } from '../context/MorgueContext';

interface AdmitCorpseModalProps {
  initialBedId: number;
  prefillOrder?: TransferOrder | null;
  onClose: () => void;
}

export const AdmitCorpseModal: React.FC<AdmitCorpseModalProps> = ({
  initialBedId,
  prefillOrder,
  onClose,
}) => {
  const { emptyBedIds, admitCorpse } = useMorgue();
  const [bedId, setBedId] = useState<number>(initialBedId || emptyBedIds[0] || 1);
  const [nama, setNama] = useState(prefillOrder?.namaPasien ?? '');
  const [noRm, setNoRm] = useState(prefillOrder?.noRm ?? '');
  const [nik, setNik] = useState('');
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nama.trim()) return;
    const created = admitCorpse({
      bedId,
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
      className="fixed inset-0 z-50 bg-[#17172B]/55 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-2xl bg-white border border-[#A5A5DF] shadow-2xl overflow-hidden my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-[#34346A] text-white px-5 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white/15 flex items-center justify-center">
              <BedDouble className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold">
                Penerimaan Jenazah Baru — Bed {String(bedId).padStart(2, '0')}
              </h2>
              <p className="text-xs text-[#D7D5FF]">
                {prefillOrder
                  ? `Dari Order Perawat Ruangan (${prefillOrder.asalRuangan} — ${prefillOrder.detailRuangan})`
                  : 'Isi data singkat penerimaan dari IGD, ICU, Rawat Inap, atau kiriman luar RS'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
            aria-label="Tutup"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 max-h-[75vh] overflow-y-auto space-y-4 text-xs">
          {/* Bed Target & Origin */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="space-y-1">
              <span className="font-semibold text-[#34346A]">Penempatan Bed *</span>
              <select
                value={bedId}
                onChange={(e) => setBedId(Number(e.target.value))}
                className="w-full px-3 py-2.5 rounded-xl bg-[#F5F2FF] border border-[#A5A5DF] font-semibold text-[#17172B] focus:outline-none focus:border-[#34346A]"
              >
                {emptyBedIds.map((id) => (
                  <option key={id} value={id}>
                    Bed {String(id).padStart(2, '0')} (Kosong)
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[#34346A]">Asal Ruangan *</span>
              <select
                value={asalRuangan}
                onChange={(e) => setAsalRuangan(e.target.value as OriginUnit)}
                className="w-full px-3 py-2.5 rounded-xl bg-white border border-[#A5A5DF] text-[#17172B] focus:outline-none focus:border-[#34346A]"
              >
                <option value="IGD">IGD</option>
                <option value="ICU">ICU</option>
                <option value="Rawat Inap">Rawat Inap</option>
                <option value="Kiriman Luar RS">Kiriman Luar RS</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[#34346A]">Detail Ruangan / Asal</span>
              <input
                value={detailRuangan}
                onChange={(e) => setDetailRuangan(e.target.value)}
                placeholder="Mis. Ruang Melati 302 / Kiriman Polisi"
                className="w-full px-3 py-2.5 rounded-xl bg-white border border-[#A5A5DF] focus:outline-none focus:border-[#34346A]"
              />
            </label>
          </div>

          {/* Patient Identity */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="space-y-1">
              <span className="font-semibold text-[#34346A]">Nama Lengkap Jenazah *</span>
              <input
                required
                value={nama}
                onChange={(e) => setNama(e.target.value)}
                placeholder="Contoh: Tn. Agus Prasetyo"
                className="w-full px-3 py-2.5 rounded-xl bg-white border border-[#A5A5DF] focus:outline-none focus:border-[#34346A]"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[#34346A]">No. Rekam Medis (RM)</span>
              <input
                value={noRm}
                onChange={(e) => setNoRm(e.target.value)}
                placeholder="Otomatis jika dikosongkan"
                className="w-full px-3 py-2.5 rounded-xl bg-white border border-[#A5A5DF] focus:outline-none focus:border-[#34346A]"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <label className="space-y-1">
              <span className="font-semibold text-[#34346A]">Umur (Th) *</span>
              <input
                type="number"
                required
                min={0}
                max={130}
                value={umur}
                onChange={(e) => setUmur(e.target.value)}
                placeholder="60"
                className="w-full px-3 py-2.5 rounded-xl bg-white border border-[#A5A5DF] focus:outline-none focus:border-[#34346A]"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[#34346A]">Jenis Kelamin</span>
              <select
                value={jenisKelamin}
                onChange={(e) => setJenisKelamin(e.target.value as 'Laki-laki' | 'Perempuan')}
                className="w-full px-3 py-2.5 rounded-xl bg-white border border-[#A5A5DF] focus:outline-none focus:border-[#34346A]"
              >
                <option value="Laki-laki">Laki-laki</option>
                <option value="Perempuan">Perempuan</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[#34346A]">Agama</span>
              <select
                value={agama}
                onChange={(e) => setAgama(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-white border border-[#A5A5DF] focus:outline-none focus:border-[#34346A]"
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
              <span className="font-semibold text-[#34346A]">Jam Meninggal *</span>
              <input
                type="time"
                required
                value={jamMeninggal}
                onChange={(e) => setJamMeninggal(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-white border border-[#A5A5DF] focus:outline-none focus:border-[#34346A]"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="space-y-1">
              <span className="font-semibold text-[#34346A]">NIK Pasien (Opsional)</span>
              <input
                value={nik}
                onChange={(e) => setNik(e.target.value)}
                placeholder="16 digit NIK"
                className="w-full px-3 py-2.5 rounded-xl bg-white border border-[#A5A5DF] focus:outline-none focus:border-[#34346A]"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[#34346A]">Alamat Singkat</span>
              <input
                value={alamat}
                onChange={(e) => setAlamat(e.target.value)}
                placeholder="Contoh: Jl. Merdeka No. 10, Bandung"
                className="w-full px-3 py-2.5 rounded-xl bg-white border border-[#A5A5DF] focus:outline-none focus:border-[#34346A]"
              />
            </label>
          </div>

          {/* Infectious Status Toggle */}
          <div
            className={`rounded-2xl p-3.5 border transition ${
              infeksius ? 'bg-rose-50 border-rose-300' : 'bg-[#F5F2FF] border-[#D7D5FF]'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <AlertTriangle
                  className={`w-4 h-4 ${infeksius ? 'text-rose-600' : 'text-[#6565A8]'}`}
                />
                <span className="font-bold text-[#17172B]">Status Penyakit Menular / Infeksius</span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setInfeksius(false)}
                  className={`px-3 py-1 rounded-full font-semibold transition cursor-pointer ${
                    !infeksius
                      ? 'bg-[#34346A] text-white'
                      : 'bg-white text-[#6565A8] border border-[#A5A5DF]'
                  }`}
                >
                  Non-Menular
                </button>
                <button
                  type="button"
                  onClick={() => setInfeksius(true)}
                  className={`px-3 py-1 rounded-full font-semibold transition cursor-pointer ${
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
                className="mt-2.5 w-full px-3 py-2 rounded-xl bg-white border border-rose-300 focus:outline-none focus:border-rose-500"
              />
            )}
          </div>

          {/* Belongings */}
          <label className="block space-y-1">
            <span className="font-semibold text-[#34346A]">Pencatatan Barang Bawaan Jenazah</span>
            <textarea
              rows={2}
              value={barangBawaan}
              onChange={(e) => setBarangBawaan(e.target.value)}
              placeholder="Contoh: 1 jam tangan, cincin emas, KTP asli, dompet (tulis 'Tidak ada' bila kosong)"
              className="w-full px-3 py-2 rounded-xl bg-white border border-[#A5A5DF] focus:outline-none focus:border-[#34346A]"
            />
          </label>

          {/* Submit */}
          <div className="pt-2 border-t border-[#D7D5FF] flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-full border border-[#A5A5DF] bg-white text-[#17172B] font-semibold hover:bg-[#F5F2FF] cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={emptyBedIds.length === 0}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#34346A] text-white font-semibold hover:bg-[#6565A8] disabled:opacity-40 transition cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" />
              Simpan & Tempatkan ke Bed {String(bedId).padStart(2, '0')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
