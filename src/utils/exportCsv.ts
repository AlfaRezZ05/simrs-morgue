import { ActivityLog, CorpseRecord } from '../types/morgue';
import {
  calculateTotalCost,
  formatRupiah,
  formatSlotLabel,
  getPaymentStatusLabel,
} from '../data/seedData';
import { HOSPITAL_INFO } from '../data/authAccounts';

export function escapeCsvCell(value: string | number | boolean | null | undefined): string {
  const str = value === null || value === undefined ? '' : String(value);
  if (/[";,\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildCsvContent(
  headers: string[],
  rows: (string | number | boolean | null | undefined)[][]
): string {
  // Use semicolon delimiter + sep=; hint so Indonesian Excel & WPS Office split columns cleanly
  const headerLine = headers.map(escapeCsvCell).join(';');
  const bodyLines = rows.map((row) => row.map(escapeCsvCell).join(';'));
  return '\uFEFFsep=;\r\n' + [headerLine, ...bodyLines].join('\r\n');
}

function escapeHtml(value: string | number | boolean | null | undefined): string {
  const str = value === null || value === undefined ? '' : String(value);
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export interface ExcelColumnSpec {
  header: string;
  width?: number;
  align?: 'left' | 'center' | 'right';
  isText?: boolean;
}

export function buildExcelHtmlTemplate(
  title: string,
  subtitle: string,
  columns: ExcelColumnSpec[],
  rows: (string | number | boolean | null | undefined)[][]
): string {
  const colCount = columns.length;
  const colgroup = columns
    .map((c) => `<col style="width:${c.width ?? 120}px;" />`)
    .join('');

  const headerCells = columns
    .map(
      (c) =>
        `<th style="background-color:#105666;color:#FFFFFF;font-weight:bold;padding:8px 10px;border:1px solid #0A3323;text-align:${c.align ?? 'left'};vertical-align:middle;">${escapeHtml(c.header)}</th>`
    )
    .join('');

  const bodyRows = rows
    .map((row, rIdx) => {
      const bg = rIdx % 2 === 1 ? '#F7F4D5' : '#FFFFFF';
      const cells = row
        .map((cell, cIdx) => {
          const col = columns[cIdx];
          const textFmt = col?.isText ? "mso-number-format:'\\@';" : '';
          return `<td style="background-color:${bg};padding:6px 10px;border:1px solid #CBD5E1;text-align:${col?.align ?? 'left'};vertical-align:middle;${textFmt}">${escapeHtml(cell)}</td>`;
        })
        .join('');
      return `<tr>${cells}</tr>`;
    })
    .join('');

  return `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
<head>
<meta charset="UTF-8" />
<style>
  body { font-family: Calibri, Arial, sans-serif; font-size: 11pt; color: #0F172A; }
  table { border-collapse: collapse; }
</style>
</head>
<body>
  <table>
    <colgroup>${colgroup}</colgroup>
    <tr>
      <td colspan="${colCount}" style="font-size:14pt;font-weight:bold;color:#0F172A;padding:6px 4px 2px 4px;">
        ${escapeHtml(HOSPITAL_INFO.fullName)}
      </td>
    </tr>
    <tr>
      <td colspan="${colCount}" style="font-size:10pt;color:#475569;padding:0 4px 8px 4px;border-bottom:2px solid #105666;">
        ${escapeHtml(HOSPITAL_INFO.tagline)} · ${escapeHtml(HOSPITAL_INFO.address)}
      </td>
    </tr>
    <tr><td colspan="${colCount}" style="height:8px;"></td></tr>
    <tr>
      <td colspan="${colCount}" style="font-size:12pt;font-weight:bold;color:#0A3323;padding:4px;">
        ${escapeHtml(title)}
      </td>
    </tr>
    <tr>
      <td colspan="${colCount}" style="font-size:9.5pt;color:#64748B;padding:0 4px 8px 4px;">
        ${escapeHtml(subtitle)}
      </td>
    </tr>
    <thead>
      <tr>${headerCells}</tr>
    </thead>
    <tbody>
      ${bodyRows}
    </tbody>
  </table>
</body>
</html>`;
}

function triggerExcelDownload(filename: string, htmlContent: string): void {
  const blob = new Blob(['\uFEFF' + htmlContent], {
    type: 'application/vnd.ms-excel;charset=utf-8;',
  });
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
  const columns: ExcelColumnSpec[] = [
    { header: 'No', width: 45, align: 'center' },
    { header: 'ID', width: 90, align: 'center', isText: true },
    { header: 'Lokasi / Status', width: 120, align: 'center' },
    { header: 'Nama Jenazah', width: 185 },
    { header: 'No. RM', width: 130, align: 'center', isText: true },
    { header: 'NIK', width: 165, align: 'center', isText: true },
    { header: 'Umur', width: 65, align: 'center' },
    { header: 'Jenis Kelamin', width: 110, align: 'center' },
    { header: 'Asal Ruangan', width: 130 },
    { header: 'Detail Ruangan', width: 180 },
    { header: 'Jam Masuk', width: 95, align: 'center' },
    { header: 'Infeksius', width: 85, align: 'center' },
    { header: 'Total Biaya', width: 130, align: 'right' },
    { header: 'Status Pembayaran', width: 165, align: 'center' },
    { header: 'SKK', width: 95, align: 'center' },
    { header: 'Waktu Pulang', width: 115, align: 'center' },
  ];

  const rows = corpses.map((c, idx) => [
    idx + 1,
    c.id,
    c.slotId ? formatSlotLabel(c.slotId) : 'Sudah Pulang',
    c.nama,
    c.noRm,
    c.nik,
    `${c.umur} th`,
    c.jenisKelamin,
    c.asalRuangan,
    c.detailRuangan,
    `${c.jamMasuk} WIB`,
    c.infeksius ? 'Ya (Menular)' : 'Tidak',
    formatRupiah(calculateTotalCost(c.tindakan, c.storageKind)),
    getPaymentStatusLabel(c.kasir.statusPembayaran),
    c.dokter.disetujui ? 'Disetujui' : 'Belum',
    c.serahTerima.waktuSerahTerima ?? '-',
  ]);

  const dateStamp = new Date().toISOString().slice(0, 10);
  const html = buildExcelHtmlTemplate(
    'REKAP HARIAN JENAZAH MASUK & KELUAR',
    `Dicetak pada: ${dateStamp} · Total data: ${corpses.length} jenazah`,
    columns,
    rows
  );
  triggerExcelDownload(`rekap-kamar-jenazah-${dateStamp}.xls`, html);
}

export function exportLogsToCsv(logs: ActivityLog[]): void {
  const columns: ExcelColumnSpec[] = [
    { header: 'No', width: 45, align: 'center' },
    { header: 'ID Log', width: 165, isText: true },
    { header: 'Waktu', width: 105, align: 'center' },
    { header: 'Petugas / Aktor', width: 195 },
    { header: 'Aktivitas', width: 420 },
  ];

  const rows = logs.map((l, idx) => [idx + 1, l.id, l.waktu, l.actor, l.pesan]);
  const dateStamp = new Date().toISOString().slice(0, 10);
  const html = buildExcelHtmlTemplate(
    'AUDIT LOG AKTIVITAS OPERASIONAL & KEAMANAN',
    `Dicetak pada: ${dateStamp} · Total entri: ${logs.length} log`,
    columns,
    rows
  );
  triggerExcelDownload(`audit-log-kamar-jenazah-${dateStamp}.xls`, html);
}
