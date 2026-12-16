import { ActivityLog, CorpseRecord } from '../types/morgue';
import {
  calculateTotalCost,
  formatSlotLabel,
  getPaymentStatusLabel,
} from '../data/seedData';

export function escapeCsvCell(value: string | number | boolean | null | undefined): string {
  const str = value === null || value === undefined ? '' : String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildCsvContent(headers: string[], rows: (string | number | boolean | null | undefined)[][]): string {
  const headerLine = headers.map(escapeCsvCell).join(',');
  const bodyLines = rows.map((row) => row.map(escapeCsvCell).join(','));
  // Prepend UTF-8 BOM so Microsoft Excel reads Indonesian characters properly
  return '\uFEFF' + [headerLine, ...bodyLines].join('\r\n');
}

function triggerCsvDownload(filename: string, csvContent: string): void {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportCorpsesToCsv(corpses: CorpseRecord[]): void {
  const headers = [
    'ID',
    'Lokasi / Status',
    'Nama Jenazah',
    'No. RM',
    'NIK',
    'Umur',
    'Jenis Kelamin',
    'Asal Ruangan',
    'Detail Ruangan',
    'Jam Masuk',
    'Infeksius',
    'Total Biaya (Rp)',
    'Status Pembayaran',
    'SKK Disetujui',
    'Waktu Serah Terima',
  ];

  const rows = corpses.map((c) => [
    c.id,
    c.slotId ? formatSlotLabel(c.slotId) : 'Sudah Pulang',
    c.nama,
    c.noRm,
    c.nik,
    c.umur,
    c.jenisKelamin,
    c.asalRuangan,
    c.detailRuangan,
    `${c.jamMasuk} WIB`,
    c.infeksius ? 'Ya' : 'Tidak',
    calculateTotalCost(c.tindakan, c.storageKind),
    getPaymentStatusLabel(c.kasir.statusPembayaran),
    c.dokter.disetujui ? 'Disetujui' : 'Belum',
    c.serahTerima.waktuSerahTerima ?? '-',
  ]);

  const dateStamp = new Date().toISOString().slice(0, 10);
  triggerCsvDownload(`rekap-kamar-jenazah-${dateStamp}.csv`, buildCsvContent(headers, rows));
}

export function exportLogsToCsv(logs: ActivityLog[]): void {
  const headers = ['ID Log', 'Waktu', 'Petugas / Aktor', 'Aktivitas'];
  const rows = logs.map((l) => [l.id, l.waktu, l.actor, l.pesan]);
  const dateStamp = new Date().toISOString().slice(0, 10);
  triggerCsvDownload(`audit-log-kamar-jenazah-${dateStamp}.csv`, buildCsvContent(headers, rows));
}
