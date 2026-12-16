import { describe, expect, it } from 'vitest';
import {
  BED_SLOTS,
  CHILLER_SLOTS,
  calculateTotalCost,
  formatRupiah,
  formatSlotLabel,
  getPaymentStatusLabel,
  isChillerSlot,
  isPaymentValidated,
} from '../data/seedData';
import { verifyRoleCredentials } from '../data/authAccounts';
import { buildCsvContent, buildExcelHtmlTemplate, escapeCsvCell } from '../utils/exportCsv';

describe('Morgue Billing & Slot Helpers', () => {
  it('detects chiller slots vs bed slots accurately', () => {
    expect(isChillerSlot('CH01')).toBe(true);
    expect(isChillerSlot('CH04')).toBe(true);
    expect(isChillerSlot('B01')).toBe(false);
    expect(isChillerSlot(null)).toBe(false);
    expect(BED_SLOTS).toHaveLength(10);
    expect(CHILLER_SLOTS).toHaveLength(4);
  });

  it('formats slot labels cleanly', () => {
    expect(formatSlotLabel('B01')).toBe('Bed 01');
    expect(formatSlotLabel('CH02')).toContain('02');
  });

  it('calculates total cost including chiller fee when stored in chiller', () => {
    const tindakan = {
      memandikan: true,
      mengkafani: true,
      formalin: false,
      peti: false,
      ambulans: false,
    };
    const baseCost = calculateTotalCost(tindakan, 'bed');
    const chillerCost = calculateTotalCost(tindakan, 'chiller');
    expect(baseCost).toBeGreaterThan(0);
    expect(chillerCost).toBeGreaterThan(baseCost);
  });

  it('enforces cashier payment validation gate', () => {
    expect(isPaymentValidated('belum_bayar')).toBe(false);
    expect(isPaymentValidated('lunas')).toBe(true);
    expect(isPaymentValidated('bpjs_asuransi')).toBe(true);
    expect(isPaymentValidated('gratis')).toBe(true);
    expect(getPaymentStatusLabel('lunas')).toBeTruthy();
  });

  it('formats Rupiah currency with Rp prefix', () => {
    const formatted = formatRupiah(350000);
    expect(formatted).toContain('Rp');
    expect(formatted).toContain('350.000');
  });
});

describe('Role Authentication (SHA-256)', () => {
  it('accepts valid credentials for petugas role', async () => {
    const res = await verifyRoleCredentials('petugas', 'andrea.kmj', 'Kmj#2026');
    expect(res.ok).toBe(true);
  });

  it('rejects wrong password for petugas role', async () => {
    const res = await verifyRoleCredentials('petugas', 'andrea.kmj', 'WrongPass');
    expect(res.ok).toBe(false);
  });

  it('rejects valid username with mismatched role', async () => {
    const res = await verifyRoleCredentials('kasir', 'andrea.kmj', 'Kmj#2026');
    expect(res.ok).toBe(false);
  });
});

describe('CSV Export Utility', () => {
  it('escapes commas, quotes, and newlines according to RFC 4180', () => {
    expect(escapeCsvCell('Normal')).toBe('Normal');
    expect(escapeCsvCell('Jl. Melati, No. 5')).toBe('"Jl. Melati, No. 5"');
    expect(escapeCsvCell('Catatan "Penting"')).toBe('"Catatan ""Penting"""');
    expect(escapeCsvCell(null)).toBe('');
  });

  it('builds CSV with UTF-8 BOM, sep=; hint, and semicolon delimiter', () => {
    const csv = buildCsvContent(['Nama', 'Biaya'], [['Tn. Budi', 150000]]);
    expect(csv.startsWith('\uFEFFsep=;\r\n')).toBe(true);
    expect(csv).toContain('Nama;Biaya\r\nTn. Budi;150000');
  });

  it('builds styled Excel HTML template with Kop RS and text-formatted cells', () => {
    const html = buildExcelHtmlTemplate(
      'REKAP TEST',
      'Subtitle test',
      [
        { header: 'NIK', isText: true },
        { header: 'Nama' },
      ],
      [['3578010101800001', 'Tn. Budi']]
    );
    expect(html).toContain('RUMAH SAKIT UMUM FAMINDREA MEDIKA');
    expect(html).toContain("mso-number-format:'\\@'");
    expect(html).toContain('3578010101800001');
  });
});
