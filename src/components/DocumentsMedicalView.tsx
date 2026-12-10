import React, { useEffect, useState } from 'react';
import {
  BadgeCheck,
  CheckCircle2,
  FileCheck2,
  Lock,
  Printer,
  Save,
  Stethoscope,
  Truck,
  UserCheck,
} from 'lucide-react';
import { useMorgue } from '../context/MorgueContext';
import { CorpseRecord, PrintDocType } from '../types/morgue';
import { getPaymentStatusLabel, isPaymentValidated } from '../data/seedData';

interface DocumentsMedicalViewProps {
  onOpenPrint: (corpse: CorpseRecord, docType: PrintDocType) => void;
}

export const DocumentsMedicalView: React.FC<DocumentsMedicalViewProps> = ({ onOpenPrint }) => {
  const { role, setRole, corpses, updateDoctorAssessment, updateAdminVerification } = useMorgue();
  const list = corpses;
  const [selectedId, setSelectedId] = useState<string>(
    list.find((c) => c.bedId === 2)?.id ?? list[0]?.id ?? ''
  );

  const selected = list.find((c) => c.id === selectedId) ?? list[0] ?? null;

  // Doctor form state
  const [namaDokter, setNamaDokter] = useState('');
  const [penyebab, setPenyebab] = useState('');
  const [visum, setVisum] = useState('');

  // Admin form state
  const [namaKel, setNamaKel] = useState('');
  const [hubKel, setHubKel] = useState('');
  const [ktpKel, setKtpKel] = useState('');
  const [hpKel, setHpKel] = useState('');
  const [ktpVerif, setKtpVerif] = useState(false);
  const [ambulans, setAmbulans] = useState('');
  const [tujuan, setTujuan] = useState('');

  useEffect(() => {
    if (!selected) return;
    setNamaDokter(selected.dokter.namaDokter);
    setPenyebab(selected.dokter.penyebabKematian);
    setVisum(selected.dokter.catatanVisum);

    setNamaKel(selected.admin.namaKeluarga);
    setHubKel(selected.admin.hubunganKeluarga);
    setKtpKel(selected.admin.noKtpKeluarga);
    setHpKel(selected.admin.noHpKeluarga);
    setKtpVerif(selected.admin.ktpKkTerverifikasi);
    setAmbulans(selected.admin.jadwalAmbulans);
    setTujuan(selected.admin.tujuanPemakaman);
  }, [selected?.id, selected?.dokter.disetujui, selected?.admin.ktpKkTerverifikasi]);

  if (!selected) return null;

  const paid = isPaymentValidated(selected.kasir.statusPembayaran);
  const canEditDoctor = role === 'dokter' || role === 'kepala';
  const canEditAdmin = role === 'admin' || role === 'kepala';

  const saveDoctor = (approve: boolean) => {
    updateDoctorAssessment(selected.id, {
      namaDokter: namaDokter.trim() || 'dr. DPJP Jaga',
      penyebabKematian: penyebab.trim(),
      catatanVisum: visum.trim(),
      disetujui: approve,
    });
  };

  const saveAdmin = (e: React.FormEvent) => {
    e.preventDefault();
    updateAdminVerification(selected.id, {
      namaKeluarga: namaKel.trim(),
      hubunganKeluarga: hubKel.trim(),
      noKtpKeluarga: ktpKel.trim(),
      noHpKeluarga: hpKel.trim(),
      ktpKkTerverifikasi: ktpVerif,
      jadwalAmbulans: ambulans.trim() || 'Belum dijadwalkan',
      tujuanPemakaman: tujuan.trim(),
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Left Patient List */}
      <div className="lg:col-span-4 rounded-2xl bg-white border border-[#A5A5DF]/70 shadow-sm overflow-hidden">
        <div className="px-4 py-3.5 bg-[#34346A] text-white">
          <h2 className="text-sm font-bold">Pilih Data Jenazah ({list.length})</h2>
          <p className="text-[11px] text-[#D7D5FF]">
            Kelola Surat Kematian (Dokter) & Surat Jalan (Admin)
          </p>
        </div>
        <div className="p-3 space-y-2 max-h-[640px] overflow-y-auto">
          {list.map((c) => {
            const isSel = c.id === selected.id;
            const cPaid = isPaymentValidated(c.kasir.statusPembayaran);
            return (
              <button
                key={c.id}
                onClick={() => setSelectedId(c.id)}
                className={`w-full text-left p-3.5 rounded-2xl border transition cursor-pointer ${
                  isSel
                    ? 'bg-[#F5F2FF] border-[#34346A] ring-1 ring-[#6565A8]'
                    : 'bg-white border-[#D7D5FF] hover:bg-[#FAF9FF]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                      c.bedId ? 'bg-[#34346A] text-white' : 'bg-[#D7D5FF] text-[#17172B]'
                    }`}
                  >
                    {c.bedId ? `Bed ${String(c.bedId).padStart(2, '0')}` : 'Sudah Pulang'}
                  </span>
                  <div className="flex items-center gap-1.5 text-[11px]">
                    <span
                      className={`px-2 py-0.5 rounded-full font-semibold ${
                        c.dokter.disetujui
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {c.dokter.disetujui ? 'SKK OK' : 'Tunggu Dokter'}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full font-semibold ${
                        cPaid ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {cPaid ? 'SJ Terbuka' : 'SJ Terkunci'}
                    </span>
                  </div>
                </div>
                <p className="text-sm font-bold text-[#17172B] mt-2 truncate">{c.nama}</p>
                <p className="text-xs text-[#6565A8] truncate">
                  {c.noRm} · {c.asalRuangan}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Right Panels: Dokter + Admin + Print Buttons */}
      <div className="lg:col-span-8 space-y-5">
        {/* Panel 1: Dokter (DPJP / Forensik) — Surat Keterangan Kematian */}
        <div className="rounded-2xl bg-white border border-[#A5A5DF]/70 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-[#D7D5FF] bg-[#FAF9FF] flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-[#17172B] flex items-center gap-2">
                <Stethoscope className="w-4 h-4 text-[#6565A8]" />
                Panel Dokter — Surat Keterangan Kematian ({selected.dokter.nomorSuratKematian})
              </h3>
              <p className="text-xs text-[#6565A8]">
                Isi penyebab kematian, catatan pemeriksaan luar / visum, dan persetujuan dokter
              </p>
            </div>
            {selected.dokter.disetujui ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">
                <BadgeCheck className="w-4 h-4" />
                Disetujui ({selected.dokter.waktuPersetujuan})
              </span>
            ) : (
              <span className="px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-bold">
                Menunggu Persetujuan Dokter
              </span>
            )}
          </div>

          <div className="p-5 space-y-3 text-xs">
            <label className="block space-y-1">
              <span className="font-semibold text-[#34346A]">Dokter Penanggung Jawab (DPJP / Forensik)</span>
              <input
                disabled={!canEditDoctor}
                value={namaDokter}
                onChange={(e) => setNamaDokter(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-white border border-[#A5A5DF] disabled:bg-[#FAF9FF] focus:outline-none focus:border-[#34346A]"
              />
            </label>
            <label className="block space-y-1">
              <span className="font-semibold text-[#34346A]">Diagnosa / Penyebab Kematian</span>
              <textarea
                rows={2}
                disabled={!canEditDoctor}
                value={penyebab}
                onChange={(e) => setPenyebab(e.target.value)}
                placeholder="Tuliskan penyebab kematian secara jelas..."
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#A5A5DF] disabled:bg-[#FAF9FF] focus:outline-none focus:border-[#34346A]"
              />
            </label>
            <label className="block space-y-1">
              <span className="font-semibold text-[#34346A]">
                Catatan Pemeriksaan Luar / Visum (Jika Diperlukan)
              </span>
              <textarea
                rows={2}
                disabled={!canEditDoctor}
                value={visum}
                onChange={(e) => setVisum(e.target.value)}
                placeholder="Keterangan kematian wajar / hasil pemeriksaan luar / visum..."
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#A5A5DF] disabled:bg-[#FAF9FF] focus:outline-none focus:border-[#34346A]"
              />
            </label>

            <div className="pt-2 flex flex-wrap items-center justify-between gap-2">
              {canEditDoctor ? (
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => saveDoctor(selected.dokter.disetujui)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#6565A8] bg-white text-[#34346A] font-semibold hover:bg-[#F5F2FF] cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    Simpan Catatan
                  </button>
                  <button
                    onClick={() => saveDoctor(true)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#34346A] text-white font-semibold hover:bg-[#6565A8] cursor-pointer"
                  >
                    <FileCheck2 className="w-3.5 h-3.5" />
                    Setujui Surat Keterangan Kematian
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setRole('dokter')}
                  className="text-xs font-semibold text-[#6565A8] hover:text-[#34346A] underline cursor-pointer"
                >
                  Pindah ke Role Dokter untuk mengedit / menyetujui
                </button>
              )}

              <button
                onClick={() => onOpenPrint(selected, 'surat_kematian')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#6565A8] text-white font-semibold hover:bg-[#34346A] transition cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                Cetak / PDF Surat Kematian
              </button>
            </div>
          </div>
        </div>

        {/* Panel 2: Admin Kamar Jenazah — Verifikasi Keluarga, Ambulans & Surat Jalan */}
        <div className="rounded-2xl bg-white border border-[#A5A5DF]/70 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-[#D7D5FF] bg-[#FAF9FF] flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-[#17172B] flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-[#6565A8]" />
                Panel Admin — Verifikasi Keluarga, Ambulans & Surat Jalan
              </h3>
              <p className="text-xs text-[#6565A8]">
                Verifikasi KTP/KK keluarga pengambil & atur jadwal ambulans ({selected.admin.nomorSuratJalan})
              </p>
            </div>
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${
                paid
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-amber-100 text-amber-800'
              }`}
            >
              {paid ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
              Kasir: {getPaymentStatusLabel(selected.kasir.statusPembayaran)}
            </span>
          </div>

          <form onSubmit={saveAdmin} className="p-5 space-y-3 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="font-semibold text-[#34346A]">Nama Keluarga Pengambil</span>
                <input
                  disabled={!canEditAdmin}
                  value={namaKel}
                  onChange={(e) => setNamaKel(e.target.value)}
                  placeholder="Nama sesuai KTP"
                  className="w-full px-3 py-2.5 rounded-xl bg-white border border-[#A5A5DF] disabled:bg-[#FAF9FF]"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-[#34346A]">Hubungan dengan Almarhum/ah</span>
                <input
                  disabled={!canEditAdmin}
                  value={hubKel}
                  onChange={(e) => setHubKel(e.target.value)}
                  placeholder="Contoh: Anak Kandung / Istri / Suami"
                  className="w-full px-3 py-2.5 rounded-xl bg-white border border-[#A5A5DF] disabled:bg-[#FAF9FF]"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-[#34346A]">Nomor KTP Keluarga</span>
                <input
                  disabled={!canEditAdmin}
                  value={ktpKel}
                  onChange={(e) => setKtpKel(e.target.value)}
                  placeholder="16 digit NIK keluarga"
                  className="w-full px-3 py-2.5 rounded-xl bg-white border border-[#A5A5DF] disabled:bg-[#FAF9FF]"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-[#34346A]">No. HP / Telepon Keluarga</span>
                <input
                  disabled={!canEditAdmin}
                  value={hpKel}
                  onChange={(e) => setHpKel(e.target.value)}
                  placeholder="08xx-xxxx-xxxx"
                  className="w-full px-3 py-2.5 rounded-xl bg-white border border-[#A5A5DF] disabled:bg-[#FAF9FF]"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-[#34346A] flex items-center gap-1">
                  <Truck className="w-3.5 h-3.5 text-[#6565A8]" />
                  Jadwal & Unit Ambulans
                </span>
                <input
                  disabled={!canEditAdmin}
                  value={ambulans}
                  onChange={(e) => setAmbulans(e.target.value)}
                  placeholder="Mis. Hari ini, 14:00 WIB — Unit Ambulans 01"
                  className="w-full px-3 py-2.5 rounded-xl bg-white border border-[#A5A5DF] disabled:bg-[#FAF9FF]"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-[#34346A]">Tujuan Rumah Duka / Pemakaman</span>
                <input
                  disabled={!canEditAdmin}
                  value={tujuan}
                  onChange={(e) => setTujuan(e.target.value)}
                  placeholder="Alamat tujuan pengantaran"
                  className="w-full px-3 py-2.5 rounded-xl bg-white border border-[#A5A5DF] disabled:bg-[#FAF9FF]"
                />
              </label>
            </div>

            <label
              className={`flex items-center gap-2.5 p-3 rounded-xl border ${
                ktpVerif ? 'bg-emerald-50 border-emerald-300' : 'bg-[#F5F2FF] border-[#D7D5FF]'
              } ${canEditAdmin ? 'cursor-pointer' : 'opacity-90'}`}
            >
              <input
                type="checkbox"
                disabled={!canEditAdmin}
                checked={ktpVerif}
                onChange={(e) => setKtpVerif(e.target.checked)}
                className="w-4 h-4 accent-[#34346A]"
              />
              <span className="font-semibold text-[#17172B]">
                KTP & Kartu Keluarga (KK) asli pihak keluarga telah diperiksa dan diverifikasi
              </span>
            </label>

            {/* Kasir Lock Notice if not paid */}
            {!paid && (
              <div className="rounded-xl bg-amber-50 border border-amber-300 p-3 flex flex-wrap items-center justify-between gap-2 text-amber-900">
                <span className="flex items-center gap-2 font-medium">
                  <Lock className="w-4 h-4 text-amber-600 shrink-0" />
                  <strong>Surat Jalan Jenazah terkunci:</strong> menunggu Kasir menekan tombol
                  "Validasi Lunas / Jaminan".
                </span>
                <button
                  type="button"
                  onClick={() => setRole('kasir')}
                  className="px-3 py-1 rounded-full bg-[#34346A] text-white font-semibold hover:bg-[#6565A8] cursor-pointer"
                >
                  Ke Role Kasir
                </button>
              </div>
            )}

            <div className="pt-2 flex flex-wrap items-center justify-between gap-2">
              {canEditAdmin ? (
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#6565A8] bg-white text-[#34346A] font-semibold hover:bg-[#F5F2FF] cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  Simpan Verifikasi Admin
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setRole('admin')}
                  className="text-xs font-semibold text-[#6565A8] hover:text-[#34346A] underline cursor-pointer"
                >
                  Pindah ke Role Admin untuk mengubah verifikasi keluarga
                </button>
              )}

              <button
                type="button"
                disabled={!paid}
                onClick={() => onOpenPrint(selected, 'surat_jalan')}
                className={`inline-flex items-center gap-1.5 px-5 py-2 rounded-full font-semibold transition ${
                  paid
                    ? 'bg-[#34346A] text-white hover:bg-[#17172B] cursor-pointer'
                    : 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
                }`}
              >
                {paid ? <Printer className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                Cetak / PDF Surat Jalan Jenazah
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
