import React from 'react';
import { BadgeCheck, Printer, X } from 'lucide-react';
import { CorpseRecord, PrintDocType } from '../types/morgue';
import {
  calculateTotalCost,
  formatRupiah,
  formatSlotLabel,
  getActiveProceduresList,
  getPaymentStatusLabel,
  getSlotTemperature,
} from '../data/seedData';
import { HOSPITAL_INFO } from '../data/authAccounts';

interface PrintableDocumentModalProps {
  corpse: CorpseRecord;
  docType: PrintDocType;
  onClose: () => void;
}

export const PrintableDocumentModal: React.FC<PrintableDocumentModalProps> = ({
  corpse,
  docType,
  onClose,
}) => {
  const isDeathCert = docType === 'surat_kematian';
  const totalCost = calculateTotalCost(corpse.tindakan, corpse.storageKind);
  const activeProcs = getActiveProceduresList(corpse.tindakan);

  return (
    <div
      className="fixed inset-0 z-50 bg-[#17172B]/65 backdrop-blur-xs flex items-start justify-center p-3 sm:p-6 overflow-y-auto print:static print:p-0 print:bg-white"
      onClick={onClose}
    >
      <div
        className="animate-modal-pop w-full max-w-3xl rounded-2xl bg-white shadow-2xl border border-[#A5A5DF] overflow-hidden print-only-sheet"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="no-print px-5 py-3.5 bg-[#17172B] text-white flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-sm font-bold">
              {isDeathCert
                ? 'Pratinjau Cetak — Surat Keterangan Kematian'
                : 'Pratinjau Cetak — Berita Acara Serah Terima & Surat Jalan Jenazah'}
            </p>
            <p className="text-[11px] text-[#D7D5FF]">
              Format A4 siap cetak atau simpan PDF ({HOSPITAL_INFO.shortName})
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#6565A8] hover:bg-[#A5A5DF] hover:text-[#17172B] text-white text-xs font-semibold transition cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              Cetak / Simpan PDF
            </button>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
              aria-label="Tutup"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-7 sm:p-10 text-[#17172B] space-y-6 text-xs sm:text-[13px] leading-relaxed">
          {/* Kop Surat RSU Famindrea Medika */}
          <div className="border-b-2 border-[#17172B] pb-4 flex items-center justify-between gap-4">
            <div className="space-y-0.5">
              <p className="text-[11px] font-semibold uppercase tracking-widest text-[#34346A]">
                Sistem Informasi Manajemen Rumah Sakit (SIMRS)
              </p>
              <h1 className="text-lg sm:text-xl font-bold text-[#17172B]">
                {HOSPITAL_INFO.fullName}
              </h1>
              <p className="text-[11px] text-[#6565A8]">
                {HOSPITAL_INFO.tagline} · {HOSPITAL_INFO.address}
              </p>
            </div>
            <div className="w-14 h-14 rounded-2xl bg-[#F5F2FF] border-2 border-[#34346A] flex flex-col items-center justify-center shrink-0">
              <span className="text-xs font-bold text-[#34346A]">RSU</span>
              <span className="text-[10px] font-semibold text-[#6565A8]">FM</span>
            </div>
          </div>

          <div className="text-center space-y-1">
            <h2 className="text-base sm:text-lg font-bold uppercase tracking-wide underline underline-offset-4">
              {isDeathCert
                ? 'SURAT KETERANGAN KEMATIAN'
                : 'BERITA ACARA SERAH TERIMA & SURAT JALAN JENAZAH'}
            </h2>
            <p className="text-xs text-[#34346A] font-medium">
              Nomor:{' '}
              {isDeathCert ? corpse.dokter.nomorSuratKematian : corpse.admin.nomorSuratJalan}
            </p>
          </div>

          {isDeathCert ? (
            <>
              <p>
                Yang bertanda tangan di bawah ini, Dokter pada{' '}
                <strong>{HOSPITAL_INFO.shortName}</strong>, menerangkan dengan sesungguhnya bahwa
                pasien dengan identitas sebagai berikut:
              </p>

              <table className="w-full border-collapse">
                <tbody className="divide-y divide-[#D7D5FF]">
                  {[
                    ['Nama Lengkap', corpse.nama],
                    ['Nomor Rekam Medis (RM)', corpse.noRm],
                    ['NIK', corpse.nik],
                    ['No. IHS SATUSEHAT', corpse.satusehat?.ihsNumber || '-'],
                    ['Umur / Jenis Kelamin', `${corpse.umur} Tahun / ${corpse.jenisKelamin}`],
                    ['Agama', corpse.agama],
                    ['Alamat', corpse.alamat],
                    ['Asal Ruangan Perawatan', `${corpse.asalRuangan} (${corpse.detailRuangan})`],
                    [
                      'Lokasi Penyimpanan KMJ',
                      `${formatSlotLabel(corpse.slotId)} (${getSlotTemperature(corpse.slotId)})`,
                    ],
                    [
                      'Tanggal & Jam Meninggal',
                      `${corpse.tanggalMeninggal}, Pukul ${corpse.jamMeninggal} WIB`,
                    ],
                    [
                      'Status Penyakit Menular',
                      corpse.infeksius
                        ? 'PENYAKIT MENULAR (INFEKSIUS) — Protokol Pemulasaraan Khusus'
                        : 'Non-Menular (Non-Infeksius)',
                    ],
                  ].map(([k, v]) => (
                    <tr key={k}>
                      <td className="py-1.5 pr-3 font-semibold text-[#34346A] w-52 align-top">
                        {k}
                      </td>
                      <td className="py-1.5 w-3 align-top">:</td>
                      <td className="py-1.5 font-medium text-[#17172B]">{v}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="rounded-xl border border-[#A5A5DF] bg-[#FAF9FF] p-4 space-y-2">
                <div>
                  <p className="font-bold text-[#34346A]">Diagnosa / Penyebab Kematian:</p>
                  <p className="mt-0.5">
                    {corpse.dokter.penyebabKematian || 'Belum diisi oleh dokter pemeriksa.'}
                  </p>
                </div>
                <div className="pt-2 border-t border-[#D7D5FF]">
                  <p className="font-bold text-[#34346A]">Catatan Pemeriksaan Luar / Visum:</p>
                  <p className="mt-0.5">
                    {corpse.dokter.catatanVisum || 'Tidak ada catatan khusus.'}
                  </p>
                </div>
              </div>

              <p>
                Demikian Surat Keterangan Kematian ini dibuat dengan sebenarnya untuk dapat
                dipergunakan sebagaimana mestinya oleh pihak keluarga dan instansi terkait.
              </p>

              <div className="pt-6 flex justify-end">
                <div className="w-64 text-center space-y-2">
                  <p>Bandung, {corpse.tanggalMeninggal}</p>
                  <p className="font-semibold">Dokter Pemeriksa / DPJP,</p>
                  <div className="h-16 flex items-center justify-center">
                    {corpse.dokter.disetujui ? (
                      <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full border border-emerald-500 text-emerald-700 text-[11px] font-bold">
                        <BadgeCheck className="w-3.5 h-3.5" />
                        DISETUJUI DIGITAL ({corpse.dokter.waktuPersetujuan})
                      </span>
                    ) : (
                      <span className="text-[11px] italic text-amber-700">
                        [Menunggu Persetujuan Dokter]
                      </span>
                    )}
                  </div>
                  <p className="font-bold underline underline-offset-4">
                    {corpse.dokter.namaDokter}
                  </p>
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="rounded-xl border-2 border-emerald-600 bg-emerald-50/70 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-emerald-900 font-bold">
                  <BadgeCheck className="w-5 h-5 text-emerald-600" />
                  <span>
                    VALIDASI KASIR:{' '}
                    {getPaymentStatusLabel(corpse.kasir.statusPembayaran).toUpperCase()}
                  </span>
                </div>
                <span className="text-[11px] text-emerald-800 font-semibold">
                  Waktu Validasi: {corpse.kasir.waktuValidasi || '-'} · Total:{' '}
                  {formatRupiah(totalCost)}
                </span>
              </div>

              <p>
                Pada hari ini, <strong>{corpse.tanggalMeninggal}</strong>, Instalasi Kamar Jenazah{' '}
                <strong>{HOSPITAL_INFO.shortName}</strong> telah melaksanakan pemulasaraan dan
                menyerahkan jenazah beserta barang bawaannya untuk dibawa pulang dengan rincian:
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="rounded-xl border border-[#A5A5DF] p-3.5 space-y-1.5">
                  <p className="font-bold text-[#34346A] border-b border-[#D7D5FF] pb-1">
                    I. Identitas Jenazah
                  </p>
                  <p>
                    <span className="text-[#6565A8]">Nama:</span> <strong>{corpse.nama}</strong>
                  </p>
                  <p>
                    <span className="text-[#6565A8]">No. RM:</span> {corpse.noRm}
                  </p>
                  <p>
                    <span className="text-[#6565A8]">Umur / JK:</span> {corpse.umur} th /{' '}
                    {corpse.jenisKelamin}
                  </p>
                  <p>
                    <span className="text-[#6565A8]">Unit Penyimpanan:</span>{' '}
                    {corpse.storageKind === 'chiller'
                      ? 'Unit Chiller Pendingin (2°C)'
                      : 'Bed Kamar Jenazah'}
                  </p>
                  <p>
                    <span className="text-[#6565A8]">Status Medis:</span>{' '}
                    <strong>{corpse.infeksius ? 'Penyakit Menular' : 'Non-Menular'}</strong>
                  </p>
                </div>

                <div className="rounded-xl border border-[#A5A5DF] p-3.5 space-y-1.5">
                  <p className="font-bold text-[#34346A] border-b border-[#D7D5FF] pb-1">
                    II. Pihak Keluarga Penerima
                  </p>
                  <p>
                    <span className="text-[#6565A8]">Nama Penerima:</span>{' '}
                    <strong>{corpse.admin.namaKeluarga || '-'}</strong>
                  </p>
                  <p>
                    <span className="text-[#6565A8]">Hubungan:</span>{' '}
                    {corpse.admin.hubunganKeluarga || '-'}
                  </p>
                  <p>
                    <span className="text-[#6565A8]">No. KTP:</span>{' '}
                    {corpse.admin.noKtpKeluarga || '-'} (
                    {corpse.admin.ktpKkTerverifikasi ? 'Terverifikasi' : 'Belum Verifikasi'})
                  </p>
                  <p>
                    <span className="text-[#6565A8]">No. HP:</span>{' '}
                    {corpse.admin.noHpKeluarga || '-'}
                  </p>
                  <p>
                    <span className="text-[#6565A8]">Tujuan:</span>{' '}
                    {corpse.admin.tujuanPemakaman || '-'}
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-[#A5A5DF] bg-[#FAF9FF] p-3.5 space-y-1.5">
                <p>
                  <strong className="text-[#34346A]">Tindakan Pemulasaraan Selesai:</strong>{' '}
                  {activeProcs.length > 0 ? activeProcs.join(', ') : 'Tidak ada tindakan tambahan'}
                  {corpse.storageKind === 'chiller' ? ', Penyimpanan Chiller Pendingin (2°C)' : ''}
                </p>
                <p>
                  <strong className="text-[#34346A]">Jadwal / Unit Ambulans:</strong>{' '}
                  {corpse.admin.jadwalAmbulans}
                </p>
                <p>
                  <strong className="text-[#34346A]">Barang Bawaan Diserahkan:</strong>{' '}
                  {corpse.barangBawaan}
                </p>
              </div>

              <div className="pt-6 grid grid-cols-3 gap-4 text-center">
                <div className="space-y-14">
                  <p className="font-semibold">Keluarga Penerima,</p>
                  <p className="font-bold underline underline-offset-4">
                    {corpse.admin.namaKeluarga || '( .......................... )'}
                  </p>
                </div>
                <div className="space-y-14">
                  <p className="font-semibold">Petugas Kamar Jenazah,</p>
                  <p className="font-bold underline underline-offset-4">
                    {corpse.serahTerima.petugasPenyerah || 'Andrea Saputra'}
                  </p>
                </div>
                <div className="space-y-14">
                  <p className="font-semibold">Admin Kamar Jenazah,</p>
                  <p className="font-bold underline underline-offset-4">Mirna Safitri, A.Md.RMIK</p>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
