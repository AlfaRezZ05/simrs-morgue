import React from 'react';
import { BadgeCheck, Printer, X } from 'lucide-react';
import { CorpseRecord, PrintDocType } from '../types/morgue';
import {
  calculateTotalCost,
  formatRupiah,
  formatSlotLabel,
  getActiveProceduresList,
  getPaymentStatusLabel,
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
      className="animate-backdrop-in fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-xs flex items-start justify-center p-3 sm:p-6 overflow-y-auto print:static print:p-0 print:bg-white"
      onClick={onClose}
    >
      <div
        className="animate-modal-pop w-full max-w-3xl rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden print-only-sheet"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Action Bar (hidden on print) */}
        <div className="no-print px-5 py-3.5 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-sm font-bold">
              {isDeathCert
                ? 'Pratinjau Cetak — Surat Keterangan Kematian (SKK)'
                : 'Pratinjau Cetak — Berita Acara Serah Terima Jenazah (SJ)'}
            </p>
            <p className="text-[11px] text-[#E6E4F7]">
              Format A4 standar rumah sakit siap cetak atau simpan PDF
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#635F9E] hover:bg-[#524E8A] text-white text-xs font-semibold transition cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              Cetak / Simpan PDF
            </button>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
              aria-label="Tutup"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Official A4 Sheet */}
        <div className="p-8 sm:p-11 text-slate-900 space-y-5 text-[13px] leading-relaxed font-serif">
          {/* Official Centered Kop Surat with Double Border */}
          <div className="border-b-4 border-double border-slate-900 pb-3.5 flex items-center gap-4">
            <div className="w-16 h-16 rounded-xl border-2 border-slate-900 flex flex-col items-center justify-center shrink-0 bg-slate-50 font-sans">
              <span className="text-sm font-extrabold tracking-tight text-slate-900">RSU</span>
              <span className="text-[10px] font-bold text-[#524E8A]">FAMINDREA</span>
            </div>
            <div className="flex-1 text-center pr-4 sm:pr-12">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-700">
                INSTALASI PEMULASARAAN JENAZAH &amp; KEDOKTERAN FORENSIK
              </p>
              <h1 className="text-lg sm:text-xl font-extrabold uppercase tracking-wide text-slate-900 leading-tight mt-0.5">
                {HOSPITAL_INFO.fullName}
              </h1>
              <p className="text-[11px] text-slate-700 mt-0.5">{HOSPITAL_INFO.address}</p>
              <p className="text-xs font-bold tracking-[0.35em] uppercase text-slate-900 mt-0.5">
                SURABAYA
              </p>
            </div>
          </div>

          {/* Document Title & Number */}
          <div className="text-center pt-1 pb-1">
            <h2 className="text-base sm:text-[17px] font-bold uppercase tracking-wide underline underline-offset-4">
              {isDeathCert
                ? 'SURAT KETERANGAN KEMATIAN'
                : 'BERITA ACARA SERAH TERIMA JENAZAH'}
            </h2>
            <p className="text-xs font-semibold text-slate-800 mt-1">
              Nomor : {isDeathCert ? corpse.dokter.nomorSuratKematian : corpse.admin.nomorSuratJalan}
            </p>
          </div>

          {isDeathCert ? (
            /* ================= FORMAT SURAT KETERANGAN KEMATIAN (SKK) ================= */
            <div className="space-y-4">
              <div>
                <p>Saya yang bertanda tangan di bawah ini :</p>
                <table className="w-full mt-1.5 ml-2">
                  <tbody>
                    <tr>
                      <td className="py-0.5 w-40 align-top">Nama</td>
                      <td className="py-0.5 w-4 align-top">:</td>
                      <td className="py-0.5 font-bold">{corpse.dokter.namaDokter}</td>
                    </tr>
                    <tr>
                      <td className="py-0.5 align-top">NIP</td>
                      <td className="py-0.5 align-top">:</td>
                      <td className="py-0.5">19860421 201402 1 002</td>
                    </tr>
                    <tr>
                      <td className="py-0.5 align-top">Jabatan</td>
                      <td className="py-0.5 align-top">:</td>
                      <td className="py-0.5">Dokter Penanggung Jawab (DPJP) / Forensik {HOSPITAL_INFO.shortName}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div>
                <p>Menyatakan bahwa,</p>
                <p className="mt-1">
                  <strong className="underline underline-offset-2">TELAH MENINGGAL DUNIA</strong>, Saudara/i :
                </p>
                <table className="w-full mt-1.5 ml-2">
                  <tbody>
                    {[
                      ['Nama Lengkap', corpse.nama, true],
                      ['Nomor KTP (NIK)', corpse.nik || '-', false],
                      ['No. Rekam Medis', corpse.noRm, false],
                      ['Jenis Kelamin', corpse.jenisKelamin, false],
                      ['Pada Umur', `${corpse.umur} Tahun`, false],
                      ['Agama', corpse.agama, false],
                      ['Asal Ruangan', `${corpse.asalRuangan} (${corpse.detailRuangan})`, false],
                      ['Alamat', corpse.alamat || '-', false],
                    ].map(([label, val, bold]) => (
                      <tr key={label as string}>
                        <td className="py-0.5 w-40 align-top">{label as string}</td>
                        <td className="py-0.5 w-4 align-top">:</td>
                        <td className={`py-0.5 ${bold ? 'font-bold' : ''}`}>{val as string}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <p className="indent-8 text-justify">
                Pada tanggal <strong>{corpse.tanggalMeninggal}</strong> tepatnya pada jam{' '}
                <strong>{corpse.jamMeninggal} WIB</strong> dikarenakan{' '}
                <strong>{corpse.dokter.penyebabKematian || 'dalam pemeriksaan medis'}</strong>.
                {corpse.dokter.catatanVisum ? ` Catatan pemeriksaan luar/visum: ${corpse.dokter.catatanVisum}.` : ''}
                {corpse.infeksius
                  ? ' Status medis: Penyakit Menular (Infeksius) — wajib mengikuti protokol pemulasaraan khusus.'
                  : ''}
              </p>

              <p className="indent-8 text-justify">
                Demikian Surat Keterangan Kematian ini kami terbitkan untuk dapat digunakan semestinya dan
                sebijak-bijaknya.
              </p>

              {/* Right-aligned Signature Block */}
              <div className="pt-6 flex justify-end">
                <div className="w-64 text-center space-y-1">
                  <p>Surabaya, {corpse.tanggalMeninggal}</p>
                  <p>Mengetahui,</p>
                  <p className="font-semibold">Dokter Penanggung Jawab (DPJP)</p>
                  <div className="h-16 flex items-center justify-center font-sans">
                    {corpse.dokter.disetujui ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-emerald-600 text-emerald-700 text-[10px] font-bold">
                        <BadgeCheck className="w-3.5 h-3.5" />
                        DISETUJUI DIGITAL ({corpse.dokter.waktuPersetujuan})
                      </span>
                    ) : (
                      <span className="text-[11px] italic text-amber-700">
                        [Menunggu Persetujuan Dokter]
                      </span>
                    )}
                  </div>
                  <p className="font-bold underline underline-offset-4">{corpse.dokter.namaDokter}</p>
                  <p className="text-xs">NIP. 19860421 201402 1 002</p>
                </div>
              </div>
            </div>
          ) : (
            /* ================= FORMAT BERITA ACARA SERAH TERIMA JENAZAH (SJ) ================= */
            <div className="space-y-3.5">
              <p className="indent-8 text-justify">
                Pada hari ini, tanggal <strong>{corpse.tanggalMeninggal}</strong> bertempat di Instalasi
                Kamar Jenazah <strong>{HOSPITAL_INFO.shortName} Surabaya</strong>, kami yang bertanda
                tangan di bawah ini :
              </p>

              {/* PIHAK PERTAMA */}
              <div className="ml-2 space-y-1">
                <table className="w-full">
                  <tbody>
                    <tr>
                      <td className="py-0.5 w-40 align-top">Nama</td>
                      <td className="py-0.5 w-4 align-top">:</td>
                      <td className="py-0.5 font-bold">
                        {corpse.serahTerima.petugasPenyerah || 'Andrea Saputra'}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-0.5 align-top">Jabatan</td>
                      <td className="py-0.5 align-top">:</td>
                      <td className="py-0.5">Petugas Instalasi Kamar Jenazah</td>
                    </tr>
                    <tr>
                      <td className="py-0.5 align-top">Alamat</td>
                      <td className="py-0.5 align-top">:</td>
                      <td className="py-0.5">Jl. Raya ITS, Keputih, Kec. Sukolilo, Surabaya</td>
                    </tr>
                  </tbody>
                </table>
                <p className="pt-0.5">
                  Dalam hal ini untuk dan atas nama <strong>{HOSPITAL_INFO.shortName}</strong>, yang
                  selanjutnya disebut sebagai{' '}
                  <strong className="underline underline-offset-2">PIHAK PERTAMA</strong>.
                </p>
              </div>

              {/* PIHAK KEDUA */}
              <div className="ml-2 space-y-1">
                <table className="w-full">
                  <tbody>
                    <tr>
                      <td className="py-0.5 w-40 align-top">Nama</td>
                      <td className="py-0.5 w-4 align-top">:</td>
                      <td className="py-0.5 font-bold">{corpse.admin.namaKeluarga || '-'}</td>
                    </tr>
                    <tr>
                      <td className="py-0.5 align-top">No. KTP / NIK</td>
                      <td className="py-0.5 align-top">:</td>
                      <td className="py-0.5">
                        {corpse.admin.noKtpKeluarga || '-'} (
                        {corpse.admin.ktpKkTerverifikasi ? 'Terverifikasi' : 'Belum Verifikasi'})
                      </td>
                    </tr>
                    <tr>
                      <td className="py-0.5 align-top">Hubungan Keluarga</td>
                      <td className="py-0.5 align-top">:</td>
                      <td className="py-0.5">{corpse.admin.hubunganKeluarga || '-'}</td>
                    </tr>
                    <tr>
                      <td className="py-0.5 align-top">No. Telepon</td>
                      <td className="py-0.5 align-top">:</td>
                      <td className="py-0.5">{corpse.admin.noHpKeluarga || '-'}</td>
                    </tr>
                    <tr>
                      <td className="py-0.5 align-top">Tujuan Pemakaman</td>
                      <td className="py-0.5 align-top">:</td>
                      <td className="py-0.5">{corpse.admin.tujuanPemakaman || '-'}</td>
                    </tr>
                  </tbody>
                </table>
                <p className="pt-0.5">
                  Yang selanjutnya disebut sebagai{' '}
                  <strong className="underline underline-offset-2">PIHAK KEDUA</strong>.
                </p>
              </div>

              {/* JENAZAH YANG DISERAHKAN */}
              <div className="ml-2 space-y-1">
                <p>
                  <strong>PIHAK PERTAMA</strong> menyerahkan jenazah :
                </p>
                <table className="w-full">
                  <tbody>
                    {[
                      ['Nama Jenazah', corpse.nama, true],
                      ['No. RM / NIK', `${corpse.noRm} / ${corpse.nik || '-'}`, false],
                      ['Umur / Jenis Kelamin', `${corpse.umur} Tahun / ${corpse.jenisKelamin}`, false],
                      [
                        'Unit & Tindakan',
                        `${formatSlotLabel(corpse.slotId)} — ${activeProcs.length > 0 ? activeProcs.join(', ') : 'Tanpa tindakan tambahan'}`,
                        false,
                      ],
                      ['Barang Bawaan', corpse.barangBawaan || '-', false],
                      ['Jadwal Ambulans', corpse.admin.jadwalAmbulans || '-', false],
                      [
                        'Validasi Kasir',
                        `${getPaymentStatusLabel(corpse.kasir.statusPembayaran)} (${formatRupiah(totalCost)})`,
                        true,
                      ],
                    ].map(([label, val, bold]) => (
                      <tr key={label as string}>
                        <td className="py-0.5 w-40 align-top">{label as string}</td>
                        <td className="py-0.5 w-4 align-top">:</td>
                        <td className={`py-0.5 ${bold ? 'font-bold' : ''}`}>{val as string}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <p className="text-justify pt-1">
                Dengan diserahterimakannya jenazah a.n. <strong>{corpse.nama}</strong> oleh Pihak
                Pertama kepada Pihak Kedua, maka tanggung jawab selanjutnya berada pada Pihak Kedua.
                Demikian Berita Acara Serah Terima Jenazah ini dibuat untuk ditandatangani oleh kedua
                belah pihak.
              </p>

              {/* Signature Block: PIHAK KEDUA (Left), PIHAK PERTAMA (Right), SAKSI (Bottom Center) */}
              <div className="pt-4 space-y-6">
                <div className="grid grid-cols-2 gap-8 text-center">
                  <div className="space-y-14">
                    <p className="font-bold uppercase">PIHAK KEDUA</p>
                    <p className="font-bold underline underline-offset-4">
                      {corpse.admin.namaKeluarga || '( .................................... )'}
                    </p>
                  </div>
                  <div className="space-y-14">
                    <p className="font-bold uppercase">PIHAK PERTAMA</p>
                    <p className="font-bold underline underline-offset-4">
                      {corpse.serahTerima.petugasPenyerah || 'Andrea Saputra'}
                    </p>
                  </div>
                </div>

                <div className="text-center space-y-14">
                  <p className="font-bold uppercase">SAKSI / ADMIN KAMAR JENAZAH</p>
                  <p className="font-bold underline underline-offset-4">Mirna Safitri, A.Md.RMIK</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
