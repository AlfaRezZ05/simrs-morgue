export type RoleId =
  | 'petugas'
  | 'dokter'
  | 'admin'
  | 'kepala'
  | 'perawat'
  | 'kasir';

export type NavTab =
  | 'dashboard'
  | 'peta'
  | 'penerimaan'
  | 'pemulasaraan'
  | 'dokumen'
  | 'laporan';

export type StorageKind = 'bed' | 'chiller';

export interface RoleDefinition {
  id: RoleId;
  label: string;
  shortLabel: string;
  title: string;
  description: string;
  defaultTab: NavTab;
  allowedTabs: NavTab[];
  accentNote: string;
}

export interface AuthUser {
  username: string;
  role: RoleId;
  displayName: string;
  nip: string;
  unit: string;
  loginAt: string;
}

export type OriginUnit = 'IGD' | 'ICU' | 'Rawat Inap' | 'Kiriman Luar RS';

export type ProcedureId =
  | 'memandikan'
  | 'mengkafani'
  | 'formalin'
  | 'peti'
  | 'ambulans';

export interface ProcedureCatalogItem {
  id: ProcedureId;
  label: string;
  description: string;
  price: number;
}

export type PaymentStatus =
  | 'belum_bayar'
  | 'lunas'
  | 'bpjs_asuransi'
  | 'gratis';

export interface DoctorAssessment {
  namaDokter: string;
  penyebabKematian: string;
  catatanVisum: string;
  disetujui: boolean;
  waktuPersetujuan?: string;
  nomorSuratKematian: string;
}

export interface AdminVerification {
  namaKeluarga: string;
  hubunganKeluarga: string;
  noKtpKeluarga: string;
  noHpKeluarga: string;
  ktpKkTerverifikasi: boolean;
  jadwalAmbulans: string;
  tujuanPemakaman: string;
  nomorSuratJalan: string;
}

export interface BillingInfo {
  statusPembayaran: PaymentStatus;
  waktuValidasi?: string;
  namaKasir?: string;
  catatanBilling?: string;
}

export interface HandoverInfo {
  sudahDiserahkan: boolean;
  waktuSerahTerima?: string;
  petugasPenyerah?: string;
  catatanSerahTerima?: string;
}

/**
 * Storage slot IDs:
 * - Bed 01..10: 'B01' .. 'B10'
 * - Chiller 01..04: 'CH01' .. 'CH04'
 */
export interface CorpseRecord {
  id: string;
  slotId: string | null; // e.g., 'B01'..'B10' or 'CH01'..'CH04', null when discharged
  storageKind: StorageKind;
  status: 'di_kamar' | 'siap_pulang' | 'sudah_pulang';
  nama: string;
  noRm: string;
  nik: string;
  umur: number;
  jenisKelamin: 'Laki-laki' | 'Perempuan';
  agama: string;
  alamat: string;
  asalRuangan: OriginUnit;
  detailRuangan: string;
  tanggalMeninggal: string;
  jamMeninggal: string;
  jamMasuk: string;
  infeksius: boolean;
  catatanInfeksius?: string;
  barangBawaan: string;
  tindakan: Record<ProcedureId, boolean>;
  dokter: DoctorAssessment;
  admin: AdminVerification;
  kasir: BillingInfo;
  serahTerima: HandoverInfo;
}

export interface TransferOrder {
  id: string;
  namaPasien: string;
  noRm: string;
  umur: number;
  jenisKelamin: 'Laki-laki' | 'Perempuan';
  asalRuangan: Exclude<OriginUnit, 'Kiriman Luar RS'>;
  detailRuangan: string;
  jamMeninggal: string;
  infeksius: boolean;
  catatanInfeksius?: string;
  barangBawaan: string;
  pengirimPerawat: string;
  waktuOrder: string;
  status: 'menunggu_jemput' | 'diterima_di_bed';
  assignedSlotId?: string;
}

export interface ActivityLog {
  id: string;
  waktu: string;
  role: RoleId;
  actor: string;
  pesan: string;
}

export type PrintDocType = 'surat_kematian' | 'surat_jalan';
