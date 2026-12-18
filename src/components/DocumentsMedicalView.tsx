import React, { useEffect, useState } from 'react';
import {
  BadgeCheck,
  Calendar,
  CheckCircle2,
  Clock,
  FileCheck2,
  Lock,
  Printer,
  RotateCcw,
  Save,
  Snowflake,
  Stethoscope,
  Truck,
  UserCheck,
} from 'lucide-react';
import { useMorgue } from '../context/MorgueContext';
import { CorpseRecord, PrintDocType } from '../types/morgue';
import {
  AMBULANCE_UNITS,
  formatJadwalAmbulans,
  formatSlotLabel,
  getPaymentStatusLabel,
  isChillerSlot,
  isPaymentValidated,
  parseJadwalAmbulans,
} from '../data/seedData';

interface DocumentsMedicalViewProps {
  onOpenPrint: (corpse: CorpseRecord, docType: PrintDocType) => void;
}

export const DocumentsMedicalView: React.FC<DocumentsMedicalViewProps> = ({ onOpenPrint }) => {
  const {
    role,
    corpses,
    selectedDocCorpseId,
    setSelectedDocCorpseId,
    updateDoctorAssessment,
    updateAdminVerification,
  } = useMorgue();
  const list = corpses;
  const selected =
    (selectedDocCorpseId ? list.find((c) => c.id === selectedDocCorpseId) : undefined) ??
    list.find((c) => c.slotId === 'B02') ??
    list[0] ??
    null;

  const [namaDokter, setNamaDokter] = useState('');
  const [penyebab, setPenyebab] = useState('');
  const [visum, setVisum] = useState('');

  const [namaKel, setNamaKel] = useState('');
  const [hubKel, setHubKel] = useState('');
  const [ktpKel, setKtpKel] = useState('');
  const [hpKel, setHpKel] = useState('');
  const [ktpVerif, setKtpVerif] = useState(false);
  const [tanggalAmbulans, setTanggalAmbulans] = useState('');
  const [waktuAmbulans, setWaktuAmbulans] = useState('');
  const [unitAmbulans, setUnitAmbulans] = useState('');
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

    const parsedSchedule = parseJadwalAmbulans(selected.admin);
    setTanggalAmbulans(parsedSchedule.tanggalAmbulans);
    setWaktuAmbulans(parsedSchedule.waktuAmbulans);
    setUnitAmbulans(parsedSchedule.unitAmbulans);

    setTujuan(selected.admin.tujuanPemakaman);
  }, [
    selected?.id,
    selected?.dokter.disetujui,
    selected?.admin.ktpKkTerverifikasi,
    selected?.admin.jadwalAmbulans,
    selected?.admin.tanggalAmbulans,
    selected?.admin.waktuAmbulans,
    selected?.admin.unitAmbulans,
  ]);

  if (!selected) return null;

  const paid = isPaymentValidated(selected.kasir.statusPembayaran);
  const canEditDoctor = role === 'dokter' || role === 'kepala';
  const canEditAdmin = role === 'admin' || role === 'kepala';

  const saveDoctor = (approve: boolean) => {
    updateDoctorAssessment(selected.id, {
      namaDokter: namaDokter.trim() || 'dr. Aditya Pratama, Sp.PD',
      penyebabKematian: penyebab.trim(),
      catatanVisum: visum.trim(),
      disetujui: approve,
    });
  };

  const formattedJadwalAmbulans = formatJadwalAmbulans(
    tanggalAmbulans,
    waktuAmbulans,
    unitAmbulans
  );

  const saveAdmin = (e: React.FormEvent) => {
    e.preventDefault();
    updateAdminVerification(selected.id, {
      namaKeluarga: namaKel.trim(),
      hubunganKeluarga: hubKel.trim(),
      noKtpKeluarga: ktpKel.trim(),
      noHpKeluarga: hpKel.trim(),
      ktpKkTerverifikasi: ktpVerif,
      jadwalAmbulans: formattedJadwalAmbulans,
      tanggalAmbulans: tanggalAmbulans.trim(),
      waktuAmbulans: waktuAmbulans.trim(),
      unitAmbulans: unitAmbulans.trim(),
      tujuanPemakaman: tujuan.trim(),
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      <div className="lg:col-span-4 rounded-xl bg-white border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-4 py-3.5 bg-[#7B75C9] text-white">
          <h2 className="text-sm font-bold">Data Jenazah ({list.length})</h2>
          <p className="text-[11px] text-[#EAF7ED]">
            SKK (Dokter) &amp; Surat Jalan (Admin)
          </p>
        </div>
        <div className="p-3 space-y-2 max-h-[640px] overflow-y-auto">
          {list.map((c) => {
            const isSel = c.id === selected.id;
            const cPaid = isPaymentValidated(c.kasir.statusPembayaran);
            const cChiller = isChillerSlot(c.slotId);
            return (
              <button
                key={c.id}
                onClick={() => setSelectedDocCorpseId(c.id)}
                className={`w-full text-left p-3.5 rounded-2xl border transition cursor-pointer ${
                  isSel
                    ? 'bg-slate-50 border-[#7B75C9] ring-1 ring-[#7B75C9]/30'
                    : 'bg-white border-slate-200 hover:bg-slate-50/80'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-[11px] font-bold ${
                      !c.slotId
                        ? 'bg-[#E0FAFF] text-slate-900'
                        : cChiller
                          ? 'bg-cyan-700 text-white'
                          : 'bg-[#7B75C9] text-white'
                    }`}
                  >
                    {cChiller && <Snowflake className="w-3 h-3" />}
                    {formatSlotLabel(c.slotId)}
                  </span>
                  <div className="flex items-center gap-1 text-[11px]">
                    <span
                      className={`px-2 py-0.5 rounded-lg font-semibold ${
                        c.dokter.disetujui
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {c.dokter.disetujui ? 'SKK OK' : 'Tunggu Dokter'}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-lg font-semibold ${
                        cPaid ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {cPaid ? 'SJ Terbuka' : 'SJ Terkunci'}
                    </span>
                  </div>
                </div>
                <p className="text-sm font-bold text-slate-900 mt-2 truncate">{c.nama}</p>
                <p className="text-xs text-slate-500 truncate">
                  {c.noRm} · {c.asalRuangan}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      <div className="lg:col-span-8 space-y-5">
        {/* Panel Dokter */}
        <div className="rounded-xl bg-white border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 bg-slate-50/80 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Stethoscope className="w-4 h-4 text-slate-500" />
                Panel Dokter — Surat Keterangan Kematian ({selected.dokter.nomorSuratKematian})
              </h3>
              <p className="text-xs text-slate-500">
                Isi penyebab kematian, catatan pemeriksaan luar / visum, dan persetujuan dokter
                {selected.satusehat?.compositionId && (
                  <span className="ml-1.5 text-emerald-700 font-semibold">
                    · SATUSEHAT: SKK &amp; ICD-10 {selected.satusehat.icd10Code} terkirim
                  </span>
                )}
              </p>
            </div>
            {selected.dokter.disetujui ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-emerald-100 text-emerald-800 text-xs font-bold">
                <BadgeCheck className="w-4 h-4" />
                Disetujui ({selected.dokter.waktuPersetujuan})
              </span>
            ) : (
              <span className="px-3 py-1 rounded-lg bg-amber-100 text-amber-800 text-xs font-bold">
                Menunggu Persetujuan Dokter
              </span>
            )}
          </div>

          <div className="p-5 space-y-3 text-xs">
            <label className="block space-y-1">
              <span className="font-semibold text-[#2A3B63]">
                Dokter Penanggung Jawab (DPJP / Forensik)
              </span>
              <input
                disabled={!canEditDoctor}
                value={namaDokter}
                onChange={(e) => setNamaDokter(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-white border border-slate-200 disabled:bg-slate-50/80"
              />
            </label>
            <label className="block space-y-1">
              <span className="font-semibold text-[#2A3B63]">Diagnosa / Penyebab Kematian</span>
              <textarea
                rows={2}
                disabled={!canEditDoctor}
                value={penyebab}
                onChange={(e) => setPenyebab(e.target.value)}
                placeholder="Tuliskan penyebab kematian secara jelas..."
                className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 disabled:bg-slate-50/80"
              />
            </label>
            <label className="block space-y-1">
              <span className="font-semibold text-[#2A3B63]">
                Catatan Pemeriksaan Luar / Visum (Jika Diperlukan)
              </span>
              <textarea
                rows={2}
                disabled={!canEditDoctor}
                value={visum}
                onChange={(e) => setVisum(e.target.value)}
                placeholder="Keterangan kematian wajar / hasil pemeriksaan luar / visum..."
                className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 disabled:bg-slate-50/80"
              />
            </label>

            <div className="pt-2 flex flex-wrap items-center justify-between gap-2">
              {canEditDoctor ? (
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => saveDoctor(selected.dokter.disetujui)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 bg-white text-[#2A3B63] font-semibold hover:bg-slate-50 cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    Simpan Catatan
                  </button>
                  {selected.dokter.disetujui ? (
                    <button
                      onClick={() => saveDoctor(false)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-amber-300 bg-amber-50 text-amber-800 font-semibold hover:bg-amber-100 cursor-pointer"
                    >
                      Kembalikan ke Tunggu Dokter
                    </button>
                  ) : (
                    <button
                      onClick={() => saveDoctor(true)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#7B75C9] text-white font-semibold hover:bg-[#7B75C9] cursor-pointer"
                    >
                      <FileCheck2 className="w-3.5 h-3.5" />
                      Setujui Surat Keterangan Kematian
                    </button>
                  )}
                </div>
              ) : (
                <span className="text-xs text-slate-500">
                  * Hanya dapat diedit oleh akun <strong>Dokter (DPJP / Forensik)</strong>.
                </span>
              )}

              <button
                onClick={() => onOpenPrint(selected, 'surat_kematian')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#7B75C9] text-white font-semibold hover:bg-[#7B75C9] transition cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                Cetak / PDF Surat Kematian
              </button>
            </div>
          </div>
        </div>

        {/* Panel Admin */}
        <div className="rounded-xl bg-white border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 bg-slate-50/80 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-slate-500" />
                Panel Admin — Verifikasi Keluarga, Ambulans &amp; Surat Jalan
              </h3>
              <p className="text-xs text-slate-500">
                Verifikasi KTP/KK keluarga pengambil &amp; atur jadwal ambulans (
                {selected.admin.nomorSuratJalan})
              </p>
            </div>
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold ${
                paid ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
              }`}
            >
              {paid ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
              Kasir: {getPaymentStatusLabel(selected.kasir.statusPembayaran)}
            </span>
          </div>

          <form onSubmit={saveAdmin} className="p-5 space-y-3 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="font-semibold text-[#2A3B63]">Nama Keluarga Pengambil</span>
                <input
                  disabled={!canEditAdmin}
                  value={namaKel}
                  onChange={(e) => setNamaKel(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-white border border-slate-200 disabled:bg-slate-50/80"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-[#2A3B63]">Hubungan dengan Almarhum/ah</span>
                <input
                  disabled={!canEditAdmin}
                  value={hubKel}
                  onChange={(e) => setHubKel(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-white border border-slate-200 disabled:bg-slate-50/80"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-[#2A3B63]">Nomor KTP Keluarga</span>
                <input
                  disabled={!canEditAdmin}
                  value={ktpKel}
                  onChange={(e) => setKtpKel(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-white border border-slate-200 disabled:bg-slate-50/80"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-[#2A3B63]">No. HP / Telepon Keluarga</span>
                <input
                  disabled={!canEditAdmin}
                  value={hpKel}
                  onChange={(e) => setHpKel(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-white border border-slate-200 disabled:bg-slate-50/80"
                />
              </label>
              <label className="space-y-1 sm:col-span-2">
                <span className="font-semibold text-[#2A3B63]">Tujuan Rumah Duka / Pemakaman</span>
                <input
                  disabled={!canEditAdmin}
                  value={tujuan}
                  onChange={(e) => setTujuan(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-white border border-slate-200 disabled:bg-slate-50/80"
                />
              </label>

              <div className="sm:col-span-2 rounded-xl bg-slate-50/80 border border-slate-200 p-3.5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-[#2A3B63] flex items-center gap-1.5">
                    <Truck className="w-3.5 h-3.5 text-[#7B75C9]" />
                    Penjadwalan &amp; Unit Ambulans
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-lg bg-white border border-slate-200 text-[11px] font-semibold text-slate-700">
                      {formattedJadwalAmbulans}
                    </span>
                    {canEditAdmin && (tanggalAmbulans || waktuAmbulans || unitAmbulans) && (
                      <button
                        type="button"
                        onClick={() => {
                          setTanggalAmbulans('');
                          setWaktuAmbulans('');
                          setUnitAmbulans('');
                        }}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] font-semibold text-slate-600 hover:bg-slate-200/70 transition cursor-pointer"
                        title="Kosongkan jadwal ambulans"
                      >
                        <RotateCcw className="w-3 h-3" />
                        Reset
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <label className="space-y-1">
                    <span className="font-semibold text-[#2A3B63] flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-slate-500" />
                      Tanggal Berangkat
                    </span>
                    <input
                      type="date"
                      disabled={!canEditAdmin}
                      value={tanggalAmbulans}
                      onChange={(e) => setTanggalAmbulans(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl bg-white border border-slate-200 disabled:bg-slate-100/80"
                    />
                  </label>

                  <label className="space-y-1">
                    <span className="font-semibold text-[#2A3B63] flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-slate-500" />
                      Waktu / Jam (WIB)
                    </span>
                    <input
                      type="time"
                      disabled={!canEditAdmin}
                      value={waktuAmbulans}
                      onChange={(e) => setWaktuAmbulans(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl bg-white border border-slate-200 disabled:bg-slate-100/80"
                    />
                  </label>

                  <label className="space-y-1">
                    <span className="font-semibold text-[#2A3B63] flex items-center gap-1">
                      <Truck className="w-3.5 h-3.5 text-slate-500" />
                      Unit Ambulans
                    </span>
                    <select
                      disabled={!canEditAdmin}
                      value={unitAmbulans}
                      onChange={(e) => setUnitAmbulans(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl bg-white border border-slate-200 disabled:bg-slate-100/80"
                    >
                      <option value="">-- Pilih Unit --</option>
                      {AMBULANCE_UNITS.map((unit) => (
                        <option key={unit} value={unit}>
                          {unit}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              </div>
            </div>

            <label
              className={`flex items-center gap-2.5 p-3 rounded-xl border ${
                ktpVerif ? 'bg-emerald-50 border-emerald-300' : 'bg-slate-50 border-slate-200'
              } ${canEditAdmin ? 'cursor-pointer' : 'opacity-90'}`}
            >
              <input
                type="checkbox"
                disabled={!canEditAdmin}
                checked={ktpVerif}
                onChange={(e) => setKtpVerif(e.target.checked)}
                className="w-4 h-4 accent-[#7B75C9]"
              />
              <span className="font-semibold text-slate-900">
                KTP &amp; Kartu Keluarga (KK) asli pihak keluarga telah diperiksa dan diverifikasi
              </span>
            </label>

            {!paid && (
              <div className="rounded-xl bg-amber-50 border border-amber-300 p-3 flex items-center gap-2 text-amber-900">
                <Lock className="w-4 h-4 text-amber-600 shrink-0" />
                <span>
                  <strong>Surat Jalan Jenazah terkunci:</strong> menunggu akun{' '}
                  <strong>Kasir (Billing)</strong> menekan tombol &quot;Validasi Lunas / Jaminan&quot;.
                </span>
              </div>
            )}

            <div className="pt-2 flex flex-wrap items-center justify-between gap-2">
              {canEditAdmin ? (
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 bg-white text-[#2A3B63] font-semibold hover:bg-slate-50 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  Simpan Verifikasi Admin
                </button>
              ) : (
                <span className="text-xs text-slate-500">
                  * Verifikasi KTP/KK &amp; jadwal ambulans dikelola oleh{' '}
                  <strong>Admin Kamar Jenazah</strong>.
                </span>
              )}

              <button
                type="button"
                disabled={!paid}
                onClick={() => onOpenPrint(selected, 'surat_jalan')}
                className={`inline-flex items-center gap-1.5 px-5 py-2 rounded-lg font-semibold transition ${
                  paid
                    ? 'bg-[#7B75C9] text-white hover:bg-slate-900 cursor-pointer'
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
