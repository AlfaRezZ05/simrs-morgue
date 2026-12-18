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

export interface RoomDefinition {
  id: string;
  name: string;
  bedSlots: string[];
  chillerSlots: { id: string; label: string; temp: string }[];
}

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
  tanggalAmbulans?: string;
  waktuAmbulans?: string;
  unitAmbulans?: string;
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

export type SatusehatMode = 'sandbox_simulation' | 'live_staging' | 'live_production';

export type SatusehatSyncStatus = 'synced' | 'syncing' | 'pending' | 'error';

export interface SatusehatRecordMeta {
  ihsNumber?: string;
  encounterId?: string;
  locationId?: string;
  conditionId?: string;
  observationId?: string;
  compositionId?: string;
  icd10Code?: string;
  icd10Display?: string;
  procedureIds?: Partial<Record<ProcedureId, string>>;
  encounterStatus?: 'in-progress' | 'finished';
  syncStatus: SatusehatSyncStatus;
  lastSyncedAt?: string;
  lastEvent?: string;
  lastError?: string;
}

export interface SatusehatStatusInfo {
  connected: boolean;
  mode: SatusehatMode;
  envName: string;
  orgId: string;
  authUrl: string;
  fhirBaseUrl: string;
  hasLiveCredentials: boolean;
  tokenActive: boolean;
  transactionCount: number;
}

export interface SatusehatTransactionItem {
  id: string;
  timestamp: string;
  action:
    | 'patient_lookup'
    | 'admission_encounter'
    | 'location_transfer'
    | 'procedure_sync'
    | 'death_certificate'
    | 'handover_discharge';
  method: 'GET' | 'POST' | 'PUT';
  endpoint: string;
  resourceType: string;
  resourceId: string;
  corpseId?: string;
  corpseName?: string;
  ihsNumber?: string;
  httpStatus: number;
  ok: boolean;
  mode: SatusehatMode;
  latencyMs: number;
  summary: string;
  requestPayload?: unknown;
  responsePayload?: unknown;
  errorMessage?: string;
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
  satusehat?: SatusehatRecordMeta;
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
  assignedCorpseId?: string;
}

export interface ActivityLog {
  id: string;
  waktu: string;
  role: RoleId;
  actor: string;
  pesan: string;
}

export type PrintDocType = 'surat_kematian' | 'surat_jalan';
