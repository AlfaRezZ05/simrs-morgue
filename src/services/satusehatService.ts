import {
  CorpseRecord,
  ProcedureId,
  SatusehatStatusInfo,
  SatusehatTransactionItem,
} from '../types/morgue';
import { PROCEDURE_CATALOG, formatSlotLabel } from '../data/seedData';

const BASE = '/api/satusehat';

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...init,
  });
  const data = await res.json();
  if (!res.ok && data?.error) {
    throw new Error(data.error);
  }
  return data as T;
}

export async function fetchSatusehatStatus(): Promise<SatusehatStatusInfo> {
  return requestJson<SatusehatStatusInfo>('/status');
}

export async function fetchSatusehatTransactions(): Promise<{
  mode: SatusehatStatusInfo['mode'];
  orgId: string;
  transactions: SatusehatTransactionItem[];
}> {
  return requestJson('/transactions');
}

export async function lookupPatientIhsByNik(
  nik: string,
  nama?: string
): Promise<{
  ok: boolean;
  ihsNumber: string;
  nik: string;
  mode: SatusehatStatusInfo['mode'];
  transaction: SatusehatTransactionItem;
}> {
  return requestJson('/patient/lookup', {
    method: 'POST',
    body: JSON.stringify({ nik, nama }),
  });
}

export async function syncAdmissionToSatusehat(record: CorpseRecord): Promise<{
  ok: boolean;
  ihsNumber: string;
  encounterId: string;
  locationId: string;
  syncedAt: string;
  mode: SatusehatStatusInfo['mode'];
  transaction: SatusehatTransactionItem;
}> {
  return requestJson('/sync/admission', {
    method: 'POST',
    body: JSON.stringify({
      corpseId: record.id,
      nik: record.nik,
      ihsNumber: record.satusehat?.ihsNumber,
      nama: record.nama,
      asalRuangan: record.asalRuangan,
      slotId: record.slotId,
      slotLabel: formatSlotLabel(record.slotId),
      jamMasuk: record.jamMasuk,
    }),
  });
}

export async function syncLocationTransferToSatusehat(
  record: CorpseRecord,
  targetSlotId: string
): Promise<{
  ok: boolean;
  ihsNumber: string;
  encounterId: string;
  locationId: string;
  syncedAt: string;
  mode: SatusehatStatusInfo['mode'];
  transaction: SatusehatTransactionItem;
}> {
  return requestJson('/sync/location', {
    method: 'POST',
    body: JSON.stringify({
      corpseId: record.id,
      nik: record.nik,
      ihsNumber: record.satusehat?.ihsNumber,
      encounterId: record.satusehat?.encounterId,
      nama: record.nama,
      asalRuangan: record.asalRuangan,
      targetSlotId,
      targetSlotLabel: formatSlotLabel(targetSlotId),
      jamMasuk: record.jamMasuk,
    }),
  });
}

export async function syncProcedureToSatusehat(
  record: CorpseRecord,
  procId: ProcedureId,
  active: boolean,
  actorName: string
): Promise<{
  ok: boolean;
  procedureId: string;
  syncedAt: string;
  mode: SatusehatStatusInfo['mode'];
  transaction: SatusehatTransactionItem;
}> {
  const catalogItem = PROCEDURE_CATALOG.find((p) => p.id === procId);
  return requestJson('/sync/procedure', {
    method: 'POST',
    body: JSON.stringify({
      corpseId: record.id,
      nik: record.nik,
      ihsNumber: record.satusehat?.ihsNumber,
      encounterId: record.satusehat?.encounterId,
      nama: record.nama,
      procId,
      procLabel: catalogItem?.label ?? procId,
      active,
      actorName,
    }),
  });
}

export async function syncDeathCertificateToSatusehat(record: CorpseRecord): Promise<{
  ok: boolean;
  ihsNumber: string;
  encounterId: string;
  conditionId: string;
  observationId: string;
  compositionId: string;
  icd10Code: string;
  icd10Display: string;
  syncedAt: string;
  mode: SatusehatStatusInfo['mode'];
  transaction: SatusehatTransactionItem;
}> {
  return requestJson('/sync/death-certificate', {
    method: 'POST',
    body: JSON.stringify({
      corpseId: record.id,
      nik: record.nik,
      ihsNumber: record.satusehat?.ihsNumber,
      encounterId: record.satusehat?.encounterId,
      nama: record.nama,
      jamMeninggal: record.jamMeninggal,
      infeksius: record.infeksius,
      namaDokter: record.dokter.namaDokter,
      penyebabKematian: record.dokter.penyebabKematian,
      catatanVisum: record.dokter.catatanVisum,
      disetujui: record.dokter.disetujui,
      nomorSuratKematian: record.dokter.nomorSuratKematian,
    }),
  });
}

export async function syncHandoverToSatusehat(
  record: CorpseRecord,
  lastSlotId: string | null
): Promise<{
  ok: boolean;
  ihsNumber: string;
  encounterId: string;
  dischargedAt: string;
  mode: SatusehatStatusInfo['mode'];
  transaction: SatusehatTransactionItem;
}> {
  return requestJson('/sync/handover', {
    method: 'POST',
    body: JSON.stringify({
      corpseId: record.id,
      nik: record.nik,
      ihsNumber: record.satusehat?.ihsNumber,
      encounterId: record.satusehat?.encounterId,
      nama: record.nama,
      asalRuangan: record.asalRuangan,
      lastSlotId,
      lastSlotLabel: formatSlotLabel(lastSlotId),
      jamMasuk: record.jamMasuk,
    }),
  });
}
