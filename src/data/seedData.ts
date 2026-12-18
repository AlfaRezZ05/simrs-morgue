import {
  ActivityLog,
  AdminVerification,
  CorpseRecord,
  PaymentStatus,
  ProcedureCatalogItem,
  ProcedureId,
  RoleDefinition,
  RoomDefinition,
  StorageKind,
  TransferOrder,
} from '../types/morgue';

export const TOTAL_BEDS = 10;
export const TOTAL_CHILLERS = 3;

export const BED_SLOTS: string[] = Array.from(
  { length: TOTAL_BEDS },
  (_, idx) => `B${String(idx + 1).padStart(2, '0')}`
);

export const CHILLER_SLOTS: { id: string; label: string; temp: string }[] = [
  { id: 'CH01', label: 'Chiller 01', temp: '1.8°C' },
  { id: 'CH02', label: 'Chiller 02', temp: '2.0°C' },
  { id: 'CH04', label: 'Chiller 04', temp: '2.1°C' },
];

export const INITIAL_ROOMS: RoomDefinition[] = [
  {
    id: 'room-1',
    name: 'Ruang Utama (KMJ 01)',
    bedSlots: BED_SLOTS,
    chillerSlots: CHILLER_SLOTS,
  },
];

export function isChillerSlot(slotId: string | null | undefined): boolean {
  return Boolean(slotId && (slotId.startsWith('CH') || slotId.includes('-CH')));
}

export function getSlotKind(slotId: string): StorageKind {
  return isChillerSlot(slotId) ? 'chiller' : 'bed';
}

export function formatSlotLabel(slotId: string | null | undefined): string {
  if (!slotId) return 'Sudah Pulang';
  if (slotId.includes('-')) {
    const [prefix, code] = slotId.split('-');
    if (code.startsWith('CH')) return `${prefix} · Chiller ${code.slice(2)}`;
    return `${prefix} · Bed ${code.slice(1)}`;
  }
  if (slotId.startsWith('CH')) {
    return `Chiller ${slotId.slice(2)}`;
  }
  return `Bed ${slotId.slice(1)}`;
}

export function getSlotTemperature(slotId: string | null | undefined): string {
  if (!slotId) return '-';
  const ch = CHILLER_SLOTS.find((c) => c.id === slotId);
  if (ch) return ch.temp;
  return '18°C (Ruang)';
}

export const ROLES: RoleDefinition[] = [
  {
    id: 'petugas',
    label: 'Petugas Kamar Jenazah',
    shortLabel: 'Petugas KMJ',
    title: 'Operasional Kamar Jenazah',
    description: 'Penempatan Bed/Chiller, pemulasaraan, dan serah terima.',
    defaultTab: 'dashboard',
    allowedTabs: ['dashboard', 'peta', 'penerimaan', 'pemulasaraan', 'laporan'],
    accentNote: 'Kelola 10 Bed, 3 Chiller, order ruangan & pemulasaraan.',
  },
  {
    id: 'dokter',
    label: 'Dokter (DPJP / Forensik)',
    shortLabel: 'Dokter',
    title: 'Medis & Surat Kematian',
    description: 'Diagnosa penyebab kematian, visum, dan persetujuan SKK.',
    defaultTab: 'dashboard',
    allowedTabs: ['dashboard', 'dokumen', 'peta'],
    accentNote: 'Tinjau antrean pasien yang menunggu persetujuan SKK.',
  },
  {
    id: 'admin',
    label: 'Admin Kamar Jenazah',
    shortLabel: 'Admin KMJ',
    title: 'Administrasi & Ambulans',
    description: 'Verifikasi KTP/KK, jadwal ambulans, dan cetak surat.',
    defaultTab: 'dashboard',
    allowedTabs: ['dashboard', 'dokumen', 'peta', 'laporan'],
    accentNote: 'Verifikasi KTP/KK keluarga & pastikan validasi Kasir sebelum cetak Surat Jalan.',
  },
  {
    id: 'kepala',
    label: 'Kepala Instalasi',
    shortLabel: 'Kepala Inst.',
    title: 'Supervisi & Monitoring',
    description: 'Pantau okupansi unit, audit log, dan koreksi data.',
    defaultTab: 'dashboard',
    allowedTabs: ['dashboard', 'peta', 'penerimaan', 'pemulasaraan', 'dokumen', 'laporan'],
    accentNote: 'Akses supervisi penuh untuk monitoring unit & koreksi data.',
  },
  {
    id: 'perawat',
    label: 'Perawat Ruangan',
    shortLabel: 'Perawat',
    title: 'Order Pemindahan Pasien',
    description: 'Kirim order pemindahan dari ruangan dan pantau kapasitas.',
    defaultTab: 'dashboard',
    allowedTabs: ['dashboard', 'penerimaan', 'peta'],
    accentNote: 'Pantau ketersediaan Bed & Chiller lalu kirim order pemindahan.',
  },
  {
    id: 'kasir',
    label: 'Kasir (Billing)',
    shortLabel: 'Kasir',
    title: 'Kasir & Validasi Billing',
    description: 'Rincian biaya pemulasaraan & validasi pembayaran.',
    defaultTab: 'dashboard',
    allowedTabs: ['dashboard', 'pemulasaraan', 'peta', 'laporan'],
    accentNote: 'Validasi pembayaran untuk membuka kunci cetak Surat Jalan.',
  },
];

export const PROCEDURE_CATALOG: ProcedureCatalogItem[] = [
  {
    id: 'memandikan',
    label: 'Memandikan Jenazah',
    description: 'Layanan pembersihan & pemandian sesuai syariat/protokol medis',
    price: 400000,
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
    description: 'Pengantaran jenazah dari RSU Famindrea Medika ke rumah duka / pemakaman',
    price: 500000,
  },
];

export const AMBULANCE_UNITS: string[] = [
  'Unit Ambulans 01',
  'Unit Ambulans 02',
  'Unit Ambulans 03',
  'Kendaraan Pribadi Keluarga',
];

const SHORT_MONTHS_ID = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

export function formatIsoDateId(isoDate: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!match) return isoDate.trim();
  const year = match[1];
  const monthIdx = Number(match[2]) - 1;
  const day = Number(match[3]);
  const monthLabel = SHORT_MONTHS_ID[monthIdx];
  if (!monthLabel || day < 1 || day > 31) return isoDate.trim();
  return `${day} ${monthLabel} ${year}`;
}

export function formatJadwalAmbulans(
  tanggal?: string,
  waktu?: string,
  unit?: string
): string {
  const cleanDate = (tanggal ?? '').trim();
  const cleanTime = (waktu ?? '').trim();
  const cleanUnit = (unit ?? '').trim();

  if (!cleanDate && !cleanTime) {
    if (cleanUnit) {
      return `Belum dijadwalkan (${cleanUnit})`;
    }
    return 'Belum dijadwalkan';
  }

  const timeParts: string[] = [];
  if (cleanDate) timeParts.push(formatIsoDateId(cleanDate));
  if (cleanTime) timeParts.push(`${cleanTime} WIB`);

  const base = timeParts.join(', ');
  return cleanUnit ? `${base} — ${cleanUnit}` : base;
}

export function parseJadwalAmbulans(
  admin: Pick<
    AdminVerification,
    'jadwalAmbulans' | 'tanggalAmbulans' | 'waktuAmbulans' | 'unitAmbulans'
  >
): { tanggalAmbulans: string; waktuAmbulans: string; unitAmbulans: string } {
  const raw = admin.jadwalAmbulans || '';

  let tanggalAmbulans = admin.tanggalAmbulans ?? '';
  let waktuAmbulans = admin.waktuAmbulans ?? '';
  let unitAmbulans = admin.unitAmbulans ?? '';

  if (!waktuAmbulans) {
    const timeMatch = /\b([01]\d|2[0-3]):([0-5]\d)\b/.exec(raw);
    if (timeMatch) {
      waktuAmbulans = `${timeMatch[1]}:${timeMatch[2]}`;
    }
  }

  if (!unitAmbulans) {
    const matchedUnit = AMBULANCE_UNITS.find((u) =>
      raw.toLowerCase().includes(u.toLowerCase())
    );
    if (matchedUnit) {
      unitAmbulans = matchedUnit;
    } else if (raw.toLowerCase().includes('kendaraan pribadi')) {
      unitAmbulans = 'Kendaraan Pribadi Keluarga';
    }
  }

  if (!tanggalAmbulans) {
    const isoMatch = /\b(\d{4}-\d{2}-\d{2})\b/.exec(raw);
    if (isoMatch) {
      tanggalAmbulans = isoMatch[1];
    } else {
      const idMatch = /\b(\d{1,2})\s+(Jan|Feb|Mar|Apr|Mei|Jun|Jul|Agu|Sep|Okt|Nov|Des)\s+(\d{4})\b/i.exec(
        raw
      );
      if (idMatch) {
        const day = idMatch[1].padStart(2, '0');
        const monthIdx = SHORT_MONTHS_ID.findIndex(
          (m) => m.toLowerCase() === idMatch[2].toLowerCase()
        );
        if (monthIdx >= 0) {
          tanggalAmbulans = `${idMatch[3]}-${String(monthIdx + 1).padStart(2, '0')}-${day}`;
        }
      }
    }
  }

  return { tanggalAmbulans, waktuAmbulans, unitAmbulans };
}

export const DEFAULT_CHILLER_PRICE = 300000;

export const DEFAULT_PROCEDURE_PRICES: Record<ProcedureId, number> = PROCEDURE_CATALOG.reduce(
  (acc, item) => {
    acc[item.id] = item.price;
    return acc;
  },
  {} as Record<ProcedureId, number>
);

export function calculateTotalCost(
  tindakan: Record<ProcedureId, boolean>,
  storageKind: StorageKind = 'bed',
  customPrices?: Record<ProcedureId, number>,
  customChillerPrice?: number
): number {
  const procSum = PROCEDURE_CATALOG.reduce((sum, item) => {
    const unitPrice = customPrices ? customPrices[item.id] ?? item.price : item.price;
    return sum + (tindakan[item.id] ? unitPrice : 0);
  }, 0);
  // Biaya fasilitas pendingin Chiller (2°C)
  const chillerFee =
    storageKind === 'chiller' ? (customChillerPrice ?? DEFAULT_CHILLER_PRICE) : 0;
  return procSum + chillerFee;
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
    slotId: 'B01',
    storageKind: 'bed',
    status: 'di_kamar',
    nama: 'Tn. Hendra Wijaya',
    noRm: 'RM-2026-04182',
    nik: '3273081405620004',
    umur: 64,
    jenisKelamin: 'Laki-laki',
    agama: 'Islam',
    alamat: 'Jl. Gebang Lor No. 18, Sukolilo, Surabaya',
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
      namaDokter: 'dr. Aditya Pratama, Sp.PD',
      penyebabKematian: 'Gagal napas akut sekunder terhadap pneumonia berat & sepsis',
      catatanVisum:
        'Kematian wajar di ruang ICU. Tidak ditemukan tanda kekerasan pada pemeriksaan luar.',
      disetujui: true,
      waktuPersetujuan: '09:05 WIB',
      nomorSuratKematian: 'SKK/FM/2026/XII/0182',
    },
    admin: {
      namaKeluarga: 'Rizky Wijaya',
      hubunganKeluarga: 'Anak Kandung',
      noKtpKeluarga: '3273082209910002',
      noHpKeluarga: '0812-2345-8890',
      ktpKkTerverifikasi: true,
      jadwalAmbulans: 'Belum dijadwalkan (Kendaraan Pribadi Keluarga)',
      tanggalAmbulans: '',
      waktuAmbulans: '',
      unitAmbulans: 'Kendaraan Pribadi Keluarga',
      tujuanPemakaman: 'TPU Keputih, Surabaya',
      nomorSuratJalan: 'SJ/FM-KMJ/2026/XII/0182',
    },
    kasir: {
      statusPembayaran: 'belum_bayar',
    },
    serahTerima: {
      sudahDiserahkan: false,
    },
    satusehat: {
      ihsNumber: 'P03273081405',
      encounterId: 'enc-ss-jnz-001-b01',
      conditionId: 'cond-ss-jnz-001-j189',
      observationId: 'obs-ss-jnz-001-visum',
      compositionId: 'comp-ss-jnz-001-skk',
      icd10Code: 'A41.9',
      icd10Display: 'Sepsis, unspecified',
      encounterStatus: 'in-progress',
      syncStatus: 'synced',
      lastSyncedAt: '09:05 WIB',
      lastEvent: 'SKK & ICD-10 A41.9 terkirim ke SATUSEHAT',
    },
  },
  {
    id: 'JNZ-002',
    slotId: 'B02',
    storageKind: 'bed',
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
      namaDokter: 'dr. Aditya Pratama, Sp.PD',
      penyebabKematian: 'Henti jantung mendadak (Suspek infark miokard akut)',
      catatanVisum: 'Menunggu pemeriksaan akhir & persetujuan tanda tangan Dokter DPJP.',
      disetujui: false,
      nomorSuratKematian: 'SKK/FM/2026/XII/0195',
    },
    admin: {
      namaKeluarga: 'Dedi Kurniawan',
      hubunganKeluarga: 'Suami',
      noKtpKeluarga: '3273121004650001',
      noHpKeluarga: '0813-9821-4402',
      ktpKkTerverifikasi: false,
      jadwalAmbulans: 'Menunggu konfirmasi keluarga',
      tujuanPemakaman: 'Rumah Duka Cimahi Selatan',
      nomorSuratJalan: 'SJ/FM-KMJ/2026/XII/0195',
    },
    kasir: {
      statusPembayaran: 'belum_bayar',
    },
    serahTerima: {
      sudahDiserahkan: false,
    },
    satusehat: {
      ihsNumber: 'P03273125108',
      encounterId: 'enc-ss-jnz-002-b02',
      encounterStatus: 'in-progress',
      syncStatus: 'synced',
      lastSyncedAt: '10:25 WIB',
      lastEvent: 'Encounter KMJ terkirim (menunggu persetujuan SKK Dokter)',
    },
  },
  {
    id: 'JNZ-004',
    slotId: 'B04',
    storageKind: 'bed',
    status: 'di_kamar',
    nama: 'Tn. Budi Santoso',
    noRm: 'RM-2026-04167',
    nik: '3204051903750009',
    umur: 51,
    jenisKelamin: 'Laki-laki',
    agama: 'Kristen',
    alamat: 'Perum Wisma Permai Barat No. 45, Mulyorejo, Surabaya',
    asalRuangan: 'Rawat Inap',
    detailRuangan: 'Ruang Isolasi Terpadu Lt. 2',
    tanggalMeninggal: '10 Desember 2026',
    jamMeninggal: '07:30',
    jamMasuk: '07:55',
    infeksius: true,
    catatanInfeksius:
      'Penyakit Menular (TB Paru MDR aktif). Wajib APD lengkap, pembungkusan plastik kedap ganda & peti tertutup segel.',
    barangBawaan:
      'Tidak ada barang berharga (seluruh pakaian telah masuk kantong limbah infeksius)',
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
      nomorSuratKematian: 'SKK/FM/2026/XII/0167',
    },
    admin: {
      namaKeluarga: 'Maria Santoso',
      hubunganKeluarga: 'Istri',
      noKtpKeluarga: '3204055207780003',
      noHpKeluarga: '0811-2209-6712',
      ktpKkTerverifikasi: true,
      jadwalAmbulans: '10 Des 2026, 14:00 WIB — Unit Ambulans 02',
      tanggalAmbulans: '2026-12-10',
      waktuAmbulans: '14:00',
      unitAmbulans: 'Unit Ambulans 02',
      tujuanPemakaman: 'TPU Ngagel, Surabaya',
      nomorSuratJalan: 'SJ/FM-KMJ/2026/XII/0167',
    },
    kasir: {
      statusPembayaran: 'bpjs_asuransi',
      waktuValidasi: '10:15 WIB',
      namaKasir: 'Farel Pratama, S.E',
      catatanBilling: 'Ditanggung Jaminan BPJS Kesehatan Kelas 2 + peti khusus.',
    },
    serahTerima: {
      sudahDiserahkan: false,
    },
    satusehat: {
      ihsNumber: 'P03204051903',
      encounterId: 'enc-ss-jnz-004-b04',
      conditionId: 'cond-ss-jnz-004-a150',
      observationId: 'obs-ss-jnz-004-visum',
      compositionId: 'comp-ss-jnz-004-skk',
      icd10Code: 'A15.0',
      icd10Display: 'Tuberculosis of lung',
      encounterStatus: 'in-progress',
      syncStatus: 'synced',
      lastSyncedAt: '08:20 WIB',
      lastEvent: 'SKK & ICD-10 A15.0 (Infeksius TB MDR) terkirim',
    },
  },
  {
    id: 'JNZ-007',
    slotId: 'B07',
    storageKind: 'bed',
    status: 'siap_pulang',
    nama: 'Ny. Rahmawati Kusuma',
    noRm: 'RM-2026-04150',
    nik: '3273026602540005',
    umur: 72,
    jenisKelamin: 'Perempuan',
    agama: 'Islam',
    alamat: 'Jl. Arief Rahman Hakim No. 7, Keputih, Surabaya',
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
      nomorSuratKematian: 'SKK/FM/2026/XII/0150',
    },
    admin: {
      namaKeluarga: 'Irwan Kusuma',
      hubunganKeluarga: 'Anak Kandung',
      noKtpKeluarga: '3273021511810006',
      noHpKeluarga: '0812-8871-3304',
      ktpKkTerverifikasi: true,
      jadwalAmbulans: '10 Des 2026, 13:00 WIB — Unit Ambulans 01',
      tanggalAmbulans: '2026-12-10',
      waktuAmbulans: '13:00',
      unitAmbulans: 'Unit Ambulans 01',
      tujuanPemakaman: 'Rumah Duka Jl. Setiabudi & TPU Sirnaraga',
      nomorSuratJalan: 'SJ/FM-KMJ/2026/XII/0150',
    },
    kasir: {
      statusPembayaran: 'belum_bayar',
    },
    serahTerima: {
      sudahDiserahkan: false,
    },
    satusehat: {
      ihsNumber: 'P03273026602',
      encounterId: 'enc-ss-jnz-007-b07',
      conditionId: 'cond-ss-jnz-007-i619',
      observationId: 'obs-ss-jnz-007-visum',
      compositionId: 'comp-ss-jnz-007-skk',
      icd10Code: 'I61.9',
      icd10Display: 'Intracerebral haemorrhage, unspecified',
      encounterStatus: 'in-progress',
      syncStatus: 'synced',
      lastSyncedAt: '07:05 WIB',
      lastEvent: 'SKK & ICD-10 I61.9 terkirim ke SATUSEHAT',
    },
  },
  // 1 Jenazah contoh di Unit Chiller Pendingin (CH01) — menunggu keluarga dari luar kota
  {
    id: 'JNZ-CH1',
    slotId: 'CH01',
    storageKind: 'chiller',
    status: 'di_kamar',
    nama: 'Tn. Darmawan Putra',
    noRm: 'RM-2026-04133',
    nik: '3174011104590008',
    umur: 67,
    jenisKelamin: 'Laki-laki',
    agama: 'Katolik',
    alamat: 'Jl. Tebet Barat Dalam No. 22, Jakarta Selatan',
    asalRuangan: 'Kiriman Luar RS',
    detailRuangan: 'Titipan Pengawetan Dingin (Keluarga dari Luar Kota)',
    tanggalMeninggal: '10 Desember 2026',
    jamMeninggal: '04:45',
    jamMasuk: '05:30',
    infeksius: false,
    barangBawaan: 'KTP asli & kartu identitas keluarga (disimpan di brankas Admin KMJ)',
    tindakan: {
      memandikan: true,
      mengkafani: false,
      formalin: true,
      peti: true,
      ambulans: false,
    },
    dokter: {
      namaDokter: 'dr. Aditya Pratama, Sp.PD',
      penyebabKematian: 'Gagal jantung kongestif terminal (surat rujukan medis terlampir)',
      catatanVisum:
        'Pemeriksaan luar lengkap, disimpan di Chiller 01 (1.8°C) menunggu kedatangan keluarga inti.',
      disetujui: true,
      waktuPersetujuan: '06:15 WIB',
      nomorSuratKematian: 'SKK/FM/2026/XII/0133',
    },
    admin: {
      namaKeluarga: 'Clara Darmawan',
      hubunganKeluarga: 'Anak Kandung',
      noKtpKeluarga: '3174015509880003',
      noHpKeluarga: '0811-9045-1120',
      ktpKkTerverifikasi: true,
      jadwalAmbulans: '11 Des 2026, 09:00 WIB — Unit Ambulans 03',
      tanggalAmbulans: '2026-12-11',
      waktuAmbulans: '09:00',
      unitAmbulans: 'Unit Ambulans 03',
      tujuanPemakaman: 'Rumah Duka St. Carolus, Jakarta',
      nomorSuratJalan: 'SJ/FM-KMJ/2026/XII/0133',
    },
    kasir: {
      statusPembayaran: 'lunas',
      waktuValidasi: '09:40 WIB',
      namaKasir: 'Farel Pratama, S.E',
      catatanBilling: 'Lunas termasuk tarif Chiller Pendingin 24 jam + formalin & peti.',
    },
    serahTerima: {
      sudahDiserahkan: false,
    },
    satusehat: {
      ihsNumber: 'P03174011104',
      encounterId: 'enc-ss-jnz-ch1-ch01',
      conditionId: 'cond-ss-jnz-ch1-i500',
      observationId: 'obs-ss-jnz-ch1-visum',
      compositionId: 'comp-ss-jnz-ch1-skk',
      icd10Code: 'I50.0',
      icd10Display: 'Congestive heart failure',
      encounterStatus: 'in-progress',
      syncStatus: 'synced',
      lastSyncedAt: '06:15 WIB',
      lastEvent: 'Encounter Chiller 01 & SKK terkirim ke SATUSEHAT',
    },
  },
  // 1 Riwayat Jenazah Sudah Pulang Hari Ini
  {
    id: 'JNZ-000',
    slotId: null,
    storageKind: 'bed',
    status: 'sudah_pulang',
    nama: 'Tn. Slamet Riyadi',
    noRm: 'RM-2026-04118',
    nik: '3273010906490002',
    umur: 77,
    jenisKelamin: 'Laki-laki',
    agama: 'Islam',
    alamat: 'Jl. Dharmahusada Indah No. 29, Surabaya',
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
      namaDokter: 'dr. Aditya Pratama, Sp.PD',
      penyebabKematian: 'Gagal ginjal kronik stadium akhir dengan edema paru',
      catatanVisum: 'Kematian wajar, tanpa tanda kekerasan.',
      disetujui: true,
      waktuPersetujuan: '03:10 WIB',
      nomorSuratKematian: 'SKK/FM/2026/XII/0118',
    },
    admin: {
      namaKeluarga: 'Bambang Riyadi',
      hubunganKeluarga: 'Anak Kandung',
      noKtpKeluarga: '3273011805770001',
      noHpKeluarga: '0815-6100-9921',
      ktpKkTerverifikasi: true,
      jadwalAmbulans: '10 Des 2026, 06:00 WIB — Unit Ambulans 01',
      tanggalAmbulans: '2026-12-10',
      waktuAmbulans: '06:00',
      unitAmbulans: 'Unit Ambulans 01',
      tujuanPemakaman: 'TPU Babat Jerawat, Surabaya',
      nomorSuratJalan: 'SJ/FM-KMJ/2026/XII/0118',
    },
    kasir: {
      statusPembayaran: 'lunas',
      waktuValidasi: '05:35 WIB',
      namaKasir: 'Farel Pratama, S.E',
      catatanBilling: 'Lunas via transfer bank RSU Famindrea Medika.',
    },
    serahTerima: {
      sudahDiserahkan: true,
      waktuSerahTerima: '05:55 WIB',
      petugasPenyerah: 'Andrea Saputra (Petugas KMJ)',
      catatanSerahTerima: 'Jenazah & barang bawaan diserahkan lengkap ke pihak keluarga.',
    },
    satusehat: {
      ihsNumber: 'P03273010906',
      encounterId: 'enc-ss-jnz-000-fin',
      conditionId: 'cond-ss-jnz-000-n185',
      observationId: 'obs-ss-jnz-000-visum',
      compositionId: 'comp-ss-jnz-000-skk',
      icd10Code: 'N18.5',
      icd10Display: 'Chronic kidney disease, stage 5',
      encounterStatus: 'finished',
      syncStatus: 'synced',
      lastSyncedAt: '05:55 WIB',
      lastEvent: 'Encounter selesai (finished · dischargeDisposition: exp)',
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
    pengirimPerawat: 'Ns. Faila Lestari, S.Kep',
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
    pengirimPerawat: 'Ns. Faila Lestari, S.Kep',
    waktuOrder: '10:12 WIB',
    status: 'diterima_di_bed',
    assignedSlotId: 'B02',
  },
];

export const INITIAL_LOGS: ActivityLog[] = [
  {
    id: 'LOG-6',
    waktu: '11:32 WIB',
    role: 'perawat',
    actor: 'Ns. Faila Lestari, S.Kep',
    pesan: 'Mengirim order pemindahan jenazah Tn. Ahmad Fauzi dari Ruang Flamboyan 402.',
  },
  {
    id: 'LOG-5',
    waktu: '10:25 WIB',
    role: 'petugas',
    actor: 'Andrea Saputra',
    pesan: 'Menerima jenazah Ny. Siti Aminah (IGD) dan menempatkan di Bed 02.',
  },
  {
    id: 'LOG-4',
    waktu: '10:15 WIB',
    role: 'kasir',
    actor: 'Farel Pratama, S.E',
    pesan: 'Memvalidasi pembayaran Jaminan BPJS untuk Tn. Budi Santoso (Bed 04).',
  },
  {
    id: 'LOG-3',
    waktu: '09:40 WIB',
    role: 'kasir',
    actor: 'Farel Pratama, S.E',
    pesan: 'Memvalidasi pembayaran Lunas untuk Tn. Darmawan Putra (Chiller 01).',
  },
  {
    id: 'LOG-2',
    waktu: '09:05 WIB',
    role: 'dokter',
    actor: 'dr. Aditya Pratama, Sp.PD',
    pesan: 'Menyetujui Surat Keterangan Kematian Tn. Hendra Wijaya (Bed 01).',
  },
  {
    id: 'LOG-1',
    waktu: '05:55 WIB',
    role: 'petugas',
    actor: 'Andrea Saputra',
    pesan: 'Menyelesaikan serah terima pulang jenazah Tn. Slamet Riyadi kepada keluarga.',
  },
];
