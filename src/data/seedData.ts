import {
  ActivityLog,
  CorpseRecord,
  PaymentStatus,
  ProcedureCatalogItem,
  ProcedureId,
  RoleDefinition,
  TransferOrder,
} from '../types/morgue';

export const TOTAL_BEDS = 10;

export const ROLES: RoleDefinition[] = [
  {
    id: 'petugas',
    label: 'Petugas Kamar Jenazah',
    shortLabel: 'Petugas',
    title: 'Operasional Kamar Jenazah',
    description:
      'Terima jenazah masuk, tempatkan ke Bed 01–10, centang tindakan pemulasaraan, pindah bed, dan catat serah terima pulang.',
    defaultTab: 'peta',
    accentNote: 'Klik bed kosong untuk terima jenazah, atau bed terisi untuk pindah bed & serah terima.',
  },
  {
    id: 'dokter',
    label: 'Dokter (DPJP / Forensik)',
    shortLabel: 'Dokter',
    title: 'Verifikasi Medis & Surat Kematian',
    description:
      'Tinjau data pasien meninggal, isi penyebab kematian serta catatan pemeriksaan luar/visum, lalu setujui Surat Keterangan Kematian.',
    defaultTab: 'dokumen',
    accentNote: 'Fokus pada pengisian & persetujuan Surat Keterangan Kematian serta catatan visum.',
  },
  {
    id: 'admin',
    label: 'Admin Kamar Jenazah',
    shortLabel: 'Admin',
    title: 'Administrasi Keluarga & Dokumen',
    description:
      'Verifikasi KTP/KK keluarga pengambil, atur jadwal ambulans, dan cetak Surat Keterangan Kematian serta Surat Jalan (setelah divalidasi kasir).',
    defaultTab: 'dokumen',
    accentNote: 'Surat Jalan otomatis terbuka untuk dicetak setelah Kasir memvalidasi pembayaran.',
  },
  {
    id: 'kepala',
    label: 'Kepala Instalasi',
    shortLabel: 'Kepala Inst.',
    title: 'Monitoring & Supervisi Instalasi',
    description:
      'Pantau dashboard okupansi 10 bed (3D/2D), tinjau laporan ringkas harian, dan koreksi data apabila terjadi kesalahan input petugas.',
    defaultTab: 'peta',
    accentNote: 'Mode Supervisor aktif: Anda dapat mengoreksi data pasien langsung dari detail bed.',
  },
  {
    id: 'perawat',
    label: 'Perawat Ruangan',
    shortLabel: 'Perawat',
    title: 'Order Pemindahan Pasien Meninggal',
    description:
      'Kirim permintaan (order) pemindahan pasien meninggal dari IGD, ICU, atau Rawat Inap dan pantau apakah jenazah sudah masuk ke bed.',
    defaultTab: 'penerimaan',
    accentNote: 'Kirim order baru dari ruangan dan pantau status penempatan bed secara real-time.',
  },
  {
    id: 'kasir',
    label: 'Kasir (Billing)',
    shortLabel: 'Kasir',
    title: 'Rincian Biaya & Validasi Pembayaran',
    description:
      'Tinjau rincian biaya pemulasaraan, peti, dan ambulans lalu klik Validasi Lunas / BPJS-Asuransi / Gratis agar Surat Jalan dapat dicetak.',
    defaultTab: 'pemulasaraan',
    accentNote: 'Menekan tombol Validasi Pembayaran langsung membuka kunci cetak Surat Jalan Jenazah.',
  },
];

export const PROCEDURE_CATALOG: ProcedureCatalogItem[] = [
  {
    id: 'memandikan',
    label: 'Memandikan Jenazah',
    description: 'Layanan pembersihan & pemandian sesuai syariat/protokol medis',
    price: 350000,
  },
  {
    id: 'mengkafani',
    label: 'Mengkafani / Merias Jenazah',
    description: 'Perlengkapan kain kafan lengkap atau rias jenazah rapi',
    price: 400000,
  },
  {
    id: 'formalin',
    label: 'Pengawetan / Formalin',
    description: 'Tindakan pengawetan standar untuk perjalanan jauh / penundaan pemakaman',
    price: 650000,
  },
  {
    id: 'peti',
    label: 'Penyediaan Peti Mati',
    description: 'Peti jenazah standar RS (termasuk segel kedap bila kasus infeksius)',
    price: 1200000,
  },
  {
    id: 'ambulans',
    label: 'Layanan Ambulans Jenazah',
    description: 'Pengantaran jenazah dari RS menuju rumah duka / pemakaman dalam kota',
    price: 500000,
  },
];

export function calculateTotalCost(tindakan: Record<ProcedureId, boolean>): number {
  return PROCEDURE_CATALOG.reduce((sum, item) => {
    return sum + (tindakan[item.id] ? item.price : 0);
  }, 0);
}

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function isPaymentValidated(status: PaymentStatus): boolean {
  return status === 'lunas' || status === 'bpjs_asuransi' || status === 'gratis';
}

export function getPaymentStatusLabel(status: PaymentStatus): string {
  switch (status) {
    case 'lunas':
      return 'Lunas (Tunai/Transfer)';
    case 'bpjs_asuransi':
      return 'Jaminan BPJS / Asuransi';
    case 'gratis':
      return 'Gratis / Bebas Biaya RS';
    default:
      return 'Menunggu Validasi Kasir';
  }
}

export function getActiveProceduresList(tindakan: Record<ProcedureId, boolean>): string[] {
  return PROCEDURE_CATALOG.filter((item) => tindakan[item.id]).map((item) => item.label);
}

export const INITIAL_CORPSES: CorpseRecord[] = [
  {
    id: 'JNZ-001',
    bedId: 1,
    status: 'di_kamar',
    nama: 'Tn. Hendra Wijaya',
    noRm: 'RM-2026-04182',
    nik: '3273081405620004',
    umur: 64,
    jenisKelamin: 'Laki-laki',
    agama: 'Islam',
    alamat: 'Jl. Cempaka Putih No. 18, Bandung',
    asalRuangan: 'ICU',
    detailRuangan: 'ICU Bed 03',
    tanggalMeninggal: '10 Desember 2026',
    jamMeninggal: '08:15',
    jamMasuk: '08:40',
    infeksius: false,
    barangBawaan: '1 jam tangan analog, 1 cincin kawin, KTP asli (disimpan di loker aman)',
    tindakan: {
      memandikan: true,
      mengkafani: true,
      formalin: false,
      peti: false,
      ambulans: false,
    },
    dokter: {
      namaDokter: 'dr. Aditya Pratama, Sp.PD-KIC',
      penyebabKematian: 'Gagal napas akut sekunder terhadap pneumonia berat & sepsis',
      catatanVisum: 'Kematian wajar di ruang ICU. Tidak ditemukan tanda kekerasan pada pemeriksaan luar.',
      disetujui: true,
      waktuPersetujuan: '09:05 WIB',
      nomorSuratKematian: 'SKK/2026/XII/0182',
    },
    admin: {
      namaKeluarga: 'Rizky Wijaya',
      hubunganKeluarga: 'Anak Kandung',
      noKtpKeluarga: '3273082209910002',
      noHpKeluarga: '0812-2345-8890',
      ktpKkTerverifikasi: true,
      jadwalAmbulans: 'Belum dijadwalkan (keluarga bawa kendaraan pribadi)',
      tujuanPemakaman: 'TPU Cikutra, Bandung',
      nomorSuratJalan: 'SJ/KMJ/2026/XII/0182',
    },
    kasir: {
      statusPembayaran: 'belum_bayar',
    },
    serahTerima: {
      sudahDiserahkan: false,
    },
  },
  {
    id: 'JNZ-002',
    bedId: 2,
    status: 'di_kamar',
    nama: 'Ny. Siti Aminah',
    noRm: 'RM-2026-04195',
    nik: '3273125108680007',
    umur: 58,
    jenisKelamin: 'Perempuan',
    agama: 'Islam',
    alamat: 'Jl. Melong Asih Blok B4 No. 12, Cimahi',
    asalRuangan: 'IGD',
    detailRuangan: 'IGD Zona Resusitasi',
    tanggalMeninggal: '10 Desember 2026',
    jamMeninggal: '10:05',
    jamMasuk: '10:25',
    infeksius: false,
    barangBawaan: '1 pasang anting emas kecil, tas kain berisi kartu BPJS & KTP',
    tindakan: {
      memandikan: true,
      mengkafani: false,
      formalin: false,
      peti: false,
      ambulans: false,
    },
    dokter: {
      namaDokter: 'dr. Nabila Putri (Dokter Jaga IGD)',
      penyebabKematian: 'Henti jantung mendadak (Suspek infark miokard akut)',
      catatanVisum: 'Menunggu konfirmasi akhir & tanda tangan DPJP Jantung.',
      disetujui: false,
      nomorSuratKematian: 'SKK/2026/XII/0195',
    },
    admin: {
      namaKeluarga: 'Dedi Kurniawan',
      hubunganKeluarga: 'Suami',
      noKtpKeluarga: '3273121004650001',
      noHpKeluarga: '0813-9821-4402',
      ktpKkTerverifikasi: false,
      jadwalAmbulans: 'Menunggu konfirmasi keluarga',
      tujuanPemakaman: 'Rumah Duka Cimahi Selatan',
      nomorSuratJalan: 'SJ/KMJ/2026/XII/0195',
    },
    kasir: {
      statusPembayaran: 'belum_bayar',
    },
    serahTerima: {
      sudahDiserahkan: false,
    },
  },
  {
    id: 'JNZ-004',
    bedId: 4,
    status: 'di_kamar',
    nama: 'Tn. Budi Santoso',
    noRm: 'RM-2026-04167',
    nik: '3204051903750009',
    umur: 51,
    jenisKelamin: 'Laki-laki',
    agama: 'Kristen',
    alamat: 'Perum Bumi Indah Lestari No. 45, Kabupaten Bandung',
    asalRuangan: 'Rawat Inap',
    detailRuangan: 'Ruang Isolasi Terpadu Lt. 2',
    tanggalMeninggal: '10 Desember 2026',
    jamMeninggal: '07:30',
    jamMasuk: '07:55',
    infeksius: true,
    catatanInfeksius:
      'Penyakit Menular (TB Paru MDR aktif). Wajib APD lengkap, pembungkusan plastik kedap ganda & peti tertutup segel.',
    barangBawaan: 'Tidak ada barang berharga (seluruh pakaian telah masuk kantong limbah infeksius)',
    tindakan: {
      memandikan: true,
      mengkafani: false,
      formalin: false,
      peti: true,
      ambulans: true,
    },
    dokter: {
      namaDokter: 'dr. Hendri Gunawan, Sp.P',
      penyebabKematian: 'Gagal napas kronik eksaserbasi akut pada TB Paru MDR',
      catatanVisum: 'Protokol pemulasaraan penyakit menular wajib diterapkan penuh.',
      disetujui: true,
      waktuPersetujuan: '08:20 WIB',
      nomorSuratKematian: 'SKK/2026/XII/0167',
    },
    admin: {
      namaKeluarga: 'Maria Santoso',
      hubunganKeluarga: 'Istri',
      noKtpKeluarga: '3204055207780003',
      noHpKeluarga: '0811-2209-6712',
      ktpKkTerverifikasi: true,
      jadwalAmbulans: 'Hari ini, 14:00 WIB — Unit Ambulans 02',
      tujuanPemakaman: 'TPU Pandu, Bandung',
      nomorSuratJalan: 'SJ/KMJ/2026/XII/0167',
    },
    kasir: {
      statusPembayaran: 'bpjs_asuransi',
      waktuValidasi: '10:15 WIB',
      namaKasir: 'Siti Rahma (Kasir Shift Pagi)',
      catatanBilling: 'Ditanggung Jaminan BPJS Kesehatan Kelas 2 + biaya peti khusus.',
    },
    serahTerima: {
      sudahDiserahkan: false,
    },
  },
  {
    id: 'JNZ-007',
    bedId: 7,
    status: 'siap_pulang',
    nama: 'Ny. Rahmawati Kusuma',
    noRm: 'RM-2026-04150',
    nik: '3273026602540005',
    umur: 72,
    jenisKelamin: 'Perempuan',
    agama: 'Islam',
    alamat: 'Jl. Setiabudi Tengah No. 7, Bandung',
    asalRuangan: 'Rawat Inap',
    detailRuangan: 'Ruang Melati 304',
    tanggalMeninggal: '10 Desember 2026',
    jamMeninggal: '06:10',
    jamMasuk: '06:35',
    infeksius: false,
    barangBawaan: '1 kacamata baca, 1 kalung liontin (telah dicek bersama keluarga)',
    tindakan: {
      memandikan: true,
      mengkafani: true,
      formalin: false,
      peti: true,
      ambulans: true,
    },
    dokter: {
      namaDokter: 'dr. Ratna Dewi, Sp.S',
      penyebabKematian: 'Stroke hemoragik masif dengan herniasi serebri',
      catatanVisum: 'Kematian wajar akibat penyakit stroke. Dokumen lengkap & disetujui.',
      disetujui: true,
      waktuPersetujuan: '07:05 WIB',
      nomorSuratKematian: 'SKK/2026/XII/0150',
    },
    admin: {
      namaKeluarga: 'Irwan Kusuma',
      hubunganKeluarga: 'Anak Kandung',
      noKtpKeluarga: '3273021511810006',
      noHpKeluarga: '0812-8871-3304',
      ktpKkTerverifikasi: true,
      jadwalAmbulans: 'Hari ini, 13:00 WIB — Unit Ambulans 01 (Siap Berangkat)',
      tujuanPemakaman: 'Rumah Duka Jl. Setiabudi & TPU Sirnaraga',
      nomorSuratJalan: 'SJ/KMJ/2026/XII/0150',
    },
    kasir: {
      statusPembayaran: 'belum_bayar',
    },
    serahTerima: {
      sudahDiserahkan: false,
    },
  },
  // 1 Riwayat Jenazah Sudah Pulang Hari Ini agar Laporan Ringkas langsung bernilai realistis
  {
    id: 'JNZ-000',
    bedId: null,
    status: 'sudah_pulang',
    nama: 'Tn. Slamet Riyadi',
    noRm: 'RM-2026-04118',
    nik: '3273010906490002',
    umur: 77,
    jenisKelamin: 'Laki-laki',
    agama: 'Islam',
    alamat: 'Jl. Buah Batu Dalam No. 29, Bandung',
    asalRuangan: 'Rawat Inap',
    detailRuangan: 'Ruang Anggrek 201',
    tanggalMeninggal: '10 Desember 2026',
    jamMeninggal: '02:20',
    jamMasuk: '02:45',
    infeksius: false,
    barangBawaan: 'KTP & dompet telah diserahkan utuh kepada anak kandung',
    tindakan: {
      memandikan: true,
      mengkafani: true,
      formalin: false,
      peti: false,
      ambulans: true,
    },
    dokter: {
      namaDokter: 'dr. Aditya Pratama, Sp.PD-KIC',
      penyebabKematian: 'Gagal ginjal kronik stadium akhir dengan edema paru',
      catatanVisum: 'Kematian wajar, tanpa tanda kekerasan.',
      disetujui: true,
      waktuPersetujuan: '03:10 WIB',
      nomorSuratKematian: 'SKK/2026/XII/0118',
    },
    admin: {
      namaKeluarga: 'Bambang Riyadi',
      hubunganKeluarga: 'Anak Kandung',
      noKtpKeluarga: '3273011805770001',
      noHpKeluarga: '0815-6100-9921',
      ktpKkTerverifikasi: true,
      jadwalAmbulans: '06:00 WIB — Unit Ambulans 01 (Selesai)',
      tujuanPemakaman: 'TPU Nagrog, Bandung',
      nomorSuratJalan: 'SJ/KMJ/2026/XII/0118',
    },
    kasir: {
      statusPembayaran: 'lunas',
      waktuValidasi: '05:35 WIB',
      namaKasir: 'Dimas Arya (Kasir Shift Malam)',
      catatanBilling: 'Lunas via transfer bank RS.',
    },
    serahTerima: {
      sudahDiserahkan: true,
      waktuSerahTerima: '05:55 WIB',
      petugasPenyerah: 'Rudi Hartono (Petugas KMJ)',
      catatanSerahTerima: 'Jenazah & barang bawaan diserahkan lengkap ke pihak keluarga.',
    },
  },
];

export const INITIAL_ORDERS: TransferOrder[] = [
  {
    id: 'ORD-101',
    namaPasien: 'Tn. Ahmad Fauzi',
    noRm: 'RM-2026-04208',
    umur: 67,
    jenisKelamin: 'Laki-laki',
    asalRuangan: 'Rawat Inap',
    detailRuangan: 'Ruang Flamboyan 402',
    jamMeninggal: '11:20',
    infeksius: false,
    barangBawaan: '1 jam tangan, KTP asli, 1 ponsel (dalam kantong tersegel)',
    pengirimPerawat: 'Ns. Lestari Wulandari, S.Kep',
    waktuOrder: '11:32 WIB',
    status: 'menunggu_jemput',
  },
  {
    id: 'ORD-100',
    namaPasien: 'Ny. Siti Aminah',
    noRm: 'RM-2026-04195',
    umur: 58,
    jenisKelamin: 'Perempuan',
    asalRuangan: 'IGD',
    detailRuangan: 'IGD Zona Resusitasi',
    jamMeninggal: '10:05',
    infeksius: false,
    barangBawaan: '1 pasang anting emas kecil, tas kain berisi kartu BPJS & KTP',
    pengirimPerawat: 'Ns. Fajar Ramadhan, S.Kep',
    waktuOrder: '10:12 WIB',
    status: 'diterima_di_bed',
    assignedBedId: 2,
  },
];

export const INITIAL_LOGS: ActivityLog[] = [
  {
    id: 'LOG-5',
    waktu: '11:32 WIB',
    role: 'perawat',
    actor: 'Ns. Lestari Wulandari',
    pesan: 'Mengirim order pemindahan jenazah Tn. Ahmad Fauzi dari Ruang Flamboyan 402.',
  },
  {
    id: 'LOG-4',
    waktu: '10:25 WIB',
    role: 'petugas',
    actor: 'Rudi Hartono',
    pesan: 'Menerima jenazah Ny. Siti Aminah (IGD) dan menempatkan di Bed 02.',
  },
  {
    id: 'LOG-3',
    waktu: '10:15 WIB',
    role: 'kasir',
    actor: 'Siti Rahma',
    pesan: 'Memvalidasi pembayaran Jaminan BPJS untuk Tn. Budi Santoso (Bed 04).',
  },
  {
    id: 'LOG-2',
    waktu: '09:05 WIB',
    role: 'dokter',
    actor: 'dr. Aditya Pratama, Sp.PD-KIC',
    pesan: 'Menyetujui Surat Keterangan Kematian Tn. Hendra Wijaya (Bed 01).',
  },
  {
    id: 'LOG-1',
    waktu: '05:55 WIB',
    role: 'petugas',
    actor: 'Rudi Hartono',
    pesan: 'Menyelesaikan serah terima pulang jenazah Tn. Slamet Riyadi kepada keluarga.',
  },
];
