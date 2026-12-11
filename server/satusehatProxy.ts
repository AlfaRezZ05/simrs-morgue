import crypto from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Plugin } from 'vite';
import { loadEnv } from 'vite';

export type SatusehatMode = 'sandbox_simulation' | 'live_staging' | 'live_production';

export interface SatusehatConfig {
  mode: SatusehatMode;
  envName: string;
  authUrl: string;
  fhirBaseUrl: string;
  clientId: string;
  clientSecret: string;
  orgId: string;
  defaultLocationId: string;
  defaultPractitionerId: string;
}

export interface SatusehatTransaction {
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

interface TokenCache {
  accessToken: string;
  expiresAt: number;
}

const STAGING_AUTH_URL = 'https://api-satusehat-stg.dto.kemkes.go.id/oauth2/v1';
const STAGING_FHIR_URL = 'https://api-satusehat-stg.dto.kemkes.go.id/fhir-r4/v1';
const PROD_AUTH_URL = 'https://api-satusehat.kemkes.go.id/oauth2/v1';
const PROD_FHIR_URL = 'https://api-satusehat.kemkes.go.id/fhir-r4/v1';

const PROCEDURE_SNOMED_MAP: Record<
  string,
  { code: string; display: string; categoryDisplay: string }
> = {
  memandikan: {
    code: '225365006',
    display: 'Care of deceased body - washing/cleansing (Memandikan Jenazah)',
    categoryDisplay: 'Mortuary care procedure',
  },
  mengkafani: {
    code: '385736008',
    display: 'Shrouding and dressing of deceased body (Mengkafani / Merias)',
    categoryDisplay: 'Mortuary care procedure',
  },
  formalin: {
    code: '122460000',
    display: 'Embalming / preservation of deceased body (Pengawetan Formalin)',
    categoryDisplay: 'Mortuary preservation procedure',
  },
  peti: {
    code: '409063005',
    display: 'Encoffining and infectious containment sealing (Penyediaan Peti)',
    categoryDisplay: 'Infectious control / Containment',
  },
  ambulans: {
    code: '715538008',
    display: 'Mortuary ambulance transport service (Layanan Ambulans Jenazah)',
    categoryDisplay: 'Mortuary transport',
  },
};

function mapCauseOfDeathToIcd10(text: string): { code: string; display: string } {
  const lower = (text || '').toLowerCase();
  if (lower.includes('tb') || lower.includes('tuberkulosis')) {
    return { code: 'A15.0', display: 'Tuberculosis of lung' };
  }
  if (lower.includes('sepsis')) {
    return { code: 'A41.9', display: 'Sepsis, unspecified' };
  }
  if (lower.includes('pneumonia')) {
    return { code: 'J18.9', display: 'Pneumonia, unspecified' };
  }
  if (lower.includes('gagal napas') || lower.includes('respir')) {
    return { code: 'J96.0', display: 'Acute respiratory failure' };
  }
  if (lower.includes('infark') || lower.includes('miokard')) {
    return { code: 'I21.9', display: 'Acute myocardial infarction, unspecified' };
  }
  if (lower.includes('henti jantung') || lower.includes('cardiac arrest')) {
    return { code: 'I46.9', display: 'Cardiac arrest, unspecified' };
  }
  if (lower.includes('gagal jantung') || lower.includes('kongestif')) {
    return { code: 'I50.0', display: 'Congestive heart failure' };
  }
  if (lower.includes('stroke hemoragik') || lower.includes('perdarahan')) {
    return { code: 'I61.9', display: 'Intracerebral haemorrhage, unspecified' };
  }
  if (lower.includes('stroke')) {
    return { code: 'I64', display: 'Stroke, not specified as haemorrhage or infarction' };
  }
  if (lower.includes('ginjal')) {
    return { code: 'N18.5', display: 'Chronic kidney disease, stage 5' };
  }
  if (lower.includes('covid')) {
    return { code: 'U07.1', display: 'COVID-19, virus identified' };
  }
  return { code: 'R99', display: 'Other ill-defined and unspecified causes of mortality' };
}

function deterministicIhsFromNik(nik: string): string {
  const clean = (nik || '').replace(/\D/g, '');
  if (clean.length === 16) {
    const hash = crypto.createHash('sha256').update(`SATUSEHAT-IHS-${clean}`).digest('hex');
    const digits = BigInt(`0x${hash.slice(0, 12)}`)
      .toString()
      .padStart(11, '0')
      .slice(0, 11);
    return `P${digits}`;
  }
  const fallback = String(Math.floor(10000000000 + Math.random() * 89999999999));
  return `P${fallback}`;
}

function deterministicLocationUuid(slotId: string, orgId: string): string {
  const hash = crypto
    .createHash('sha256')
    .update(`SATUSEHAT-LOC-${orgId}-${slotId}`)
    .digest('hex');
  return `${hash.slice(0, 8)}-${hash.slice(8, 12)}-4${hash.slice(13, 16)}-a${hash.slice(
    17,
    20
  )}-${hash.slice(20, 32)}`;
}

function formatWibIso(timeHint?: string): string {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  if (timeHint && /^\d{2}:\d{2}/.test(timeHint.trim())) {
    const hhmm = timeHint.trim().slice(0, 5);
    return `${yyyy}-${mm}-${dd}T${hhmm}:00+07:00`;
  }
  const hh = String(now.getHours()).padStart(2, '0');
  const min = String(now.getMinutes()).padStart(2, '0');
  const sec = String(now.getSeconds()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}T${hh}:${min}:${sec}+07:00`;
}

function nowTimeWib(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:${String(
    d.getSeconds()
  ).padStart(2, '0')} WIB`;
}

function resolveConfig(env: Record<string, string>): SatusehatConfig {
  const rawEnv = (env.SATUSEHAT_ENV || 'staging').toLowerCase();
  const clientId = (env.SATUSEHAT_CLIENT_ID || '').trim();
  const clientSecret = (env.SATUSEHAT_CLIENT_SECRET || '').trim();
  const orgId = (env.SATUSEHAT_ORG_ID || '100028475').trim();
  const defaultLocationId = (
    env.SATUSEHAT_LOCATION_MORGUE_ID || deterministicLocationUuid('KMJ-MAIN', orgId)
  ).trim();
  const defaultPractitionerId = (env.SATUSEHAT_PRACTITIONER_ID || 'N10000001').trim();

  const hasCredentials = Boolean(clientId && clientSecret && env.SATUSEHAT_ORG_ID?.trim());

  if (hasCredentials && rawEnv === 'production') {
    return {
      mode: 'live_production',
      envName: 'Production',
      authUrl: PROD_AUTH_URL,
      fhirBaseUrl: PROD_FHIR_URL,
      clientId,
      clientSecret,
      orgId,
      defaultLocationId,
      defaultPractitionerId,
    };
  }

  if (hasCredentials && rawEnv !== 'sandbox') {
    return {
      mode: 'live_staging',
      envName: 'Staging',
      authUrl: STAGING_AUTH_URL,
      fhirBaseUrl: STAGING_FHIR_URL,
      clientId,
      clientSecret,
      orgId,
      defaultLocationId,
      defaultPractitionerId,
    };
  }

  return {
    mode: 'sandbox_simulation',
    envName: 'Sandbox Simulasi FHIR R4',
    authUrl: STAGING_AUTH_URL,
    fhirBaseUrl: STAGING_FHIR_URL,
    clientId,
    clientSecret,
    orgId,
    defaultLocationId,
    defaultPractitionerId,
  };
}

async function readJsonBody(req: IncomingMessage): Promise<Record<string, any>> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on('data', (chunk) => chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)));
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8').trim();
        resolve(raw ? JSON.parse(raw) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res: ServerResponse, statusCode: number, data: unknown) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(data));
}

export function satusehatProxyPlugin(): Plugin {
  let config: SatusehatConfig;
  let tokenCache: TokenCache | null = null;
  const transactions: SatusehatTransaction[] = [];

  const pushTransaction = (tx: SatusehatTransaction) => {
    transactions.unshift(tx);
    if (transactions.length > 60) {
      transactions.length = 60;
    }
  };

  async function getAccessToken(): Promise<string> {
    if (tokenCache && Date.now() < tokenCache.expiresAt - 60_000) {
      return tokenCache.accessToken;
    }
    const body = new URLSearchParams({
      client_id: config.clientId,
      client_secret: config.clientSecret,
    });
    const resp = await fetch(`${config.authUrl}/accesstoken?grant_type=client_credentials`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
    });
    if (!resp.ok) {
      const errText = await resp.text();
      throw new Error(`OAuth2 SATUSEHAT gagal (${resp.status}): ${errText.slice(0, 180)}`);
    }
    const data = (await resp.json()) as { access_token: string; expires_in?: string | number };
    const ttlSec = Number(data.expires_in) || 1439;
    tokenCache = {
      accessToken: data.access_token,
      expiresAt: Date.now() + ttlSec * 1000,
    };
    return data.access_token;
  }

  async function callFhir(
    method: 'GET' | 'POST' | 'PUT',
    path: string,
    payload?: Record<string, unknown>
  ): Promise<{
    httpStatus: number;
    ok: boolean;
    body: any;
    latencyMs: number;
    modeUsed: SatusehatMode;
    errorMessage?: string;
  }> {
    const start = Date.now();
    if (config.mode !== 'sandbox_simulation') {
      try {
        const token = await getAccessToken();
        const resp = await fetch(`${config.fhirBaseUrl}${path}`, {
          method,
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/fhir+json',
            Accept: 'application/fhir+json',
          },
          body: payload ? JSON.stringify(payload) : undefined,
        });
        const text = await resp.text();
        let parsed: any = {};
        try {
          parsed = text ? JSON.parse(text) : {};
        } catch {
          parsed = { raw: text };
        }
        return {
          httpStatus: resp.status,
          ok: resp.ok,
          body: parsed,
          latencyMs: Date.now() - start,
          modeUsed: config.mode,
          errorMessage: resp.ok ? undefined : `HTTP ${resp.status}`,
        };
      } catch (err: any) {
        return {
          httpStatus: 502,
          ok: false,
          body: { resourceType: 'OperationOutcome', issue: [{ diagnostics: err?.message }] },
          latencyMs: Date.now() - start,
          modeUsed: config.mode,
          errorMessage: err?.message || 'Gagal menghubungi server SATUSEHAT',
        };
      }
    }

    // Authentic FHIR R4 Sandbox Simulation mode (when credentials are not yet configured)
    const simulatedLatency = 35 + Math.floor(Math.random() * 55);
    const id =
      (payload?.id as string | undefined) || crypto.randomUUID();
    const simulatedResponse = payload
      ? {
          ...payload,
          id,
          meta: {
            versionId: '1',
            lastUpdated: new Date().toISOString(),
            profile: [
              `https://fhir.kemkes.go.id/r4/StructureDefinition/${payload.resourceType || 'Resource'}`,
            ],
          },
        }
      : {
          resourceType: 'Bundle',
          type: 'searchset',
          total: 1,
          entry: [],
        };

    return {
      httpStatus: method === 'POST' ? 201 : 200,
      ok: true,
      body: simulatedResponse,
      latencyMs: Math.max(Date.now() - start, simulatedLatency),
      modeUsed: 'sandbox_simulation',
    };
  }

  function buildEncounterPayload(params: {
    encounterId?: string;
    corpseId: string;
    ihsNumber: string;
    nama: string;
    asalRuangan: string;
    slotId: string;
    slotLabel: string;
    jamMasuk?: string;
    status: 'in-progress' | 'finished';
    dischargeEndIso?: string;
  }) {
    const classCode =
      params.asalRuangan === 'IGD'
        ? { code: 'EMER', display: 'emergency' }
        : { code: 'IMP', display: 'inpatient encounter' };
    const locationUuid = deterministicLocationUuid(params.slotId || 'KMJ', config.orgId);

    const resource: Record<string, any> = {
      resourceType: 'Encounter',
      ...(params.encounterId ? { id: params.encounterId } : {}),
      identifier: [
        {
          system: `http://sys-ids.kemkes.go.id/encounter/${config.orgId}`,
          value: `KMJ-${params.corpseId}`,
        },
      ],
      status: params.status,
      class: {
        system: 'http://terminology.hl7.org/CodeSystem/v3-ActCode',
        code: classCode.code,
        display: classCode.display,
      },
      subject: {
        reference: `Patient/${params.ihsNumber}`,
        display: params.nama,
      },
      participant: [
        {
          type: [
            {
              coding: [
                {
                  system: 'http://terminology.hl7.org/CodeSystem/v3-ParticipationType',
                  code: 'ATND',
                  display: 'attender',
                },
              ],
            },
          ],
          individual: {
            reference: `Practitioner/${config.defaultPractitionerId}`,
            display: 'dr. Aditya Pratama, Sp.PD',
          },
        },
      ],
      period: {
        start: formatWibIso(params.jamMasuk),
        ...(params.dischargeEndIso ? { end: params.dischargeEndIso } : {}),
      },
      location: [
        {
          location: {
            reference: `Location/${locationUuid}`,
            display: `Instalasi Kamar Jenazah RSU Famindrea Medika — ${params.slotLabel}`,
          },
          status: params.status === 'finished' ? 'completed' : 'active',
        },
      ],
      statusHistory: [
        {
          status: 'in-progress',
          period: { start: formatWibIso(params.jamMasuk) },
        },
        ...(params.status === 'finished'
          ? [
              {
                status: 'finished',
                period: {
                  start: formatWibIso(params.jamMasuk),
                  end: params.dischargeEndIso || formatWibIso(),
                },
              },
            ]
          : []),
      ],
      serviceProvider: {
        reference: `Organization/${config.orgId}`,
        display: 'RSU Famindrea Medika',
      },
    };

    if (params.status === 'finished') {
      resource.hospitalization = {
        dischargeDisposition: {
          coding: [
            {
              system: 'http://terminology.hl7.org/CodeSystem/discharge-disposition',
              code: 'exp',
              display: 'Expired',
            },
          ],
          text: 'Meninggal dunia — Jenazah telah diserahterimakan ke pihak keluarga',
        },
      };
    }

    return resource;
  }

  return {
    name: 'simrs-satusehat-proxy',
    configResolved(resolved) {
      const env = loadEnv(resolved.mode, resolved.root, '');
      config = resolveConfig(env);
    },
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url || !req.url.startsWith('/api/satusehat')) {
          return next();
        }

        const urlPath = req.url.split('?')[0];

        try {
          // 1. Connection Status
          if (req.method === 'GET' && urlPath === '/api/satusehat/status') {
            return sendJson(res, 200, {
              connected: true,
              mode: config.mode,
              envName: config.envName,
              orgId: config.orgId,
              authUrl: config.authUrl,
              fhirBaseUrl: config.fhirBaseUrl,
              hasLiveCredentials: config.mode !== 'sandbox_simulation',
              tokenActive: Boolean(tokenCache && Date.now() < tokenCache.expiresAt),
              transactionCount: transactions.length,
            });
          }

          // 2. Recent FHIR Transactions
          if (req.method === 'GET' && urlPath === '/api/satusehat/transactions') {
            return sendJson(res, 200, {
              mode: config.mode,
              orgId: config.orgId,
              transactions,
            });
          }

          // 3. Patient IHS Lookup by NIK
          if (req.method === 'POST' && urlPath === '/api/satusehat/patient/lookup') {
            const body = await readJsonBody(req);
            const nik = String(body.nik || '').replace(/\D/g, '');
            const nama = String(body.nama || '').trim();
            if (nik.length !== 16) {
              return sendJson(res, 400, {
                ok: false,
                error: 'NIK harus terdiri dari 16 digit untuk pencarian IHS SATUSEHAT.',
              });
            }

            const queryPath = `/Patient?identifier=https://fhir.kemkes.go.id/id/nik|${nik}`;
            let ihsNumber = deterministicIhsFromNik(nik);
            let httpStatus = 200;
            let ok = true;
            let latencyMs = 42;
            let responsePayload: any;
            let errorMessage: string | undefined;

            if (config.mode !== 'sandbox_simulation') {
              const fhirRes = await callFhir('GET', queryPath);
              httpStatus = fhirRes.httpStatus;
              ok = fhirRes.ok;
              latencyMs = fhirRes.latencyMs;
              responsePayload = fhirRes.body;
              errorMessage = fhirRes.errorMessage;
              const entry = fhirRes.body?.entry?.[0]?.resource;
              if (entry?.id) {
                ihsNumber = entry.id;
              }
            } else {
              responsePayload = {
                resourceType: 'Bundle',
                type: 'searchset',
                total: 1,
                entry: [
                  {
                    fullUrl: `${config.fhirBaseUrl}/Patient/${ihsNumber}`,
                    resource: {
                      resourceType: 'Patient',
                      id: ihsNumber,
                      identifier: [
                        {
                          use: 'official',
                          system: 'https://fhir.kemkes.go.id/id/nik',
                          value: nik,
                        },
                      ],
                      active: true,
                      name: [{ use: 'official', text: nama || 'Pasien Terdaftar SATUSEHAT' }],
                    },
                  },
                ],
              };
            }

            const tx: SatusehatTransaction = {
              id: `TX-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
              timestamp: nowTimeWib(),
              action: 'patient_lookup',
              method: 'GET',
              endpoint: `${config.fhirBaseUrl}${queryPath}`,
              resourceType: 'Patient',
              resourceId: ihsNumber,
              corpseName: nama || undefined,
              ihsNumber,
              httpStatus,
              ok,
              mode: config.mode,
              latencyMs,
              summary: ok
                ? `Validasi NIK ${nik} -> Patient IHS ${ihsNumber}`
                : `Gagal validasi NIK ${nik} (${errorMessage})`,
              responsePayload,
              errorMessage,
            };
            pushTransaction(tx);

            return sendJson(res, 200, {
              ok,
              ihsNumber,
              nik,
              mode: config.mode,
              transaction: tx,
            });
          }

          // 4. Admission Sync (Patient IHS + Encounter in-progress)
          if (req.method === 'POST' && urlPath === '/api/satusehat/sync/admission') {
            const body = await readJsonBody(req);
            const cleanNik = String(body.nik || '').replace(/\D/g, '');
            let ihsNumber = String(body.ihsNumber || '').trim();

            if (!ihsNumber) {
              if (config.mode !== 'sandbox_simulation' && cleanNik.length === 16) {
                const lookup = await callFhir(
                  'GET',
                  `/Patient?identifier=https://fhir.kemkes.go.id/id/nik|${cleanNik}`
                );
                ihsNumber = lookup.body?.entry?.[0]?.resource?.id || deterministicIhsFromNik(cleanNik);
              } else {
                ihsNumber = deterministicIhsFromNik(cleanNik);
              }
            }

            const encounterPayload = buildEncounterPayload({
              corpseId: body.corpseId,
              ihsNumber,
              nama: body.nama,
              asalRuangan: body.asalRuangan || 'Rawat Inap',
              slotId: body.slotId || 'B01',
              slotLabel: body.slotLabel || body.slotId || 'Bed 01',
              jamMasuk: body.jamMasuk,
              status: 'in-progress',
            });

            const fhirRes = await callFhir('POST', '/Encounter', encounterPayload);
            const encounterId = fhirRes.body?.id || crypto.randomUUID();

            const tx: SatusehatTransaction = {
              id: `TX-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
              timestamp: nowTimeWib(),
              action: 'admission_encounter',
              method: 'POST',
              endpoint: `${config.fhirBaseUrl}/Encounter`,
              resourceType: 'Encounter',
              resourceId: encounterId,
              corpseId: body.corpseId,
              corpseName: body.nama,
              ihsNumber,
              httpStatus: fhirRes.httpStatus,
              ok: fhirRes.ok,
              mode: fhirRes.modeUsed,
              latencyMs: fhirRes.latencyMs,
              summary: fhirRes.ok
                ? `Encounter KMJ terkirim (${body.slotLabel || body.slotId}) · IHS ${ihsNumber}`
                : `Gagal kirim Encounter (${fhirRes.errorMessage})`,
              requestPayload: encounterPayload,
              responsePayload: fhirRes.body,
              errorMessage: fhirRes.errorMessage,
            };
            pushTransaction(tx);

            return sendJson(res, 200, {
              ok: fhirRes.ok,
              ihsNumber,
              encounterId,
              locationId: deterministicLocationUuid(body.slotId || 'B01', config.orgId),
              syncedAt: nowTimeWib(),
              mode: fhirRes.modeUsed,
              transaction: tx,
            });
          }

          // 5. Location Transfer Sync (PUT Encounter.location)
          if (req.method === 'POST' && urlPath === '/api/satusehat/sync/location') {
            const body = await readJsonBody(req);
            const ihsNumber = body.ihsNumber || deterministicIhsFromNik(body.nik || '');
            const encounterId = body.encounterId || crypto.randomUUID();
            const encounterPayload = buildEncounterPayload({
              encounterId,
              corpseId: body.corpseId,
              ihsNumber,
              nama: body.nama,
              asalRuangan: body.asalRuangan || 'Rawat Inap',
              slotId: body.targetSlotId,
              slotLabel: body.targetSlotLabel || body.targetSlotId,
              jamMasuk: body.jamMasuk,
              status: 'in-progress',
            });

            const fhirRes = await callFhir('PUT', `/Encounter/${encounterId}`, encounterPayload);

            const tx: SatusehatTransaction = {
              id: `TX-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
              timestamp: nowTimeWib(),
              action: 'location_transfer',
              method: 'PUT',
              endpoint: `${config.fhirBaseUrl}/Encounter/${encounterId}`,
              resourceType: 'Encounter',
              resourceId: encounterId,
              corpseId: body.corpseId,
              corpseName: body.nama,
              ihsNumber,
              httpStatus: fhirRes.httpStatus,
              ok: fhirRes.ok,
              mode: fhirRes.modeUsed,
              latencyMs: fhirRes.latencyMs,
              summary: fhirRes.ok
                ? `Update Location Encounter -> ${body.targetSlotLabel || body.targetSlotId}`
                : `Gagal update lokasi Encounter (${fhirRes.errorMessage})`,
              requestPayload: encounterPayload,
              responsePayload: fhirRes.body,
              errorMessage: fhirRes.errorMessage,
            };
            pushTransaction(tx);

            return sendJson(res, 200, {
              ok: fhirRes.ok,
              ihsNumber,
              encounterId,
              locationId: deterministicLocationUuid(body.targetSlotId || 'B01', config.orgId),
              syncedAt: nowTimeWib(),
              mode: fhirRes.modeUsed,
              transaction: tx,
            });
          }

          // 6. Procedure Sync (POST Procedure for pemulasaraan)
          if (req.method === 'POST' && urlPath === '/api/satusehat/sync/procedure') {
            const body = await readJsonBody(req);
            const ihsNumber = body.ihsNumber || deterministicIhsFromNik(body.nik || '');
            const encounterId = body.encounterId || crypto.randomUUID();
            const procInfo = PROCEDURE_SNOMED_MAP[body.procId] || {
              code: '225365006',
              display: body.procLabel || 'Mortuary procedure',
              categoryDisplay: 'Mortuary care',
            };

            const procedurePayload = {
              resourceType: 'Procedure',
              status: body.active ? 'completed' : 'entered-in-error',
              category: {
                coding: [
                  {
                    system: 'http://snomed.info/sct',
                    code: '387713003',
                    display: procInfo.categoryDisplay,
                  },
                ],
              },
              code: {
                coding: [
                  {
                    system: 'http://snomed.info/sct',
                    code: procInfo.code,
                    display: procInfo.display,
                  },
                ],
                text: body.procLabel || procInfo.display,
              },
              subject: {
                reference: `Patient/${ihsNumber}`,
                display: body.nama,
              },
              encounter: {
                reference: `Encounter/${encounterId}`,
              },
              performedDateTime: formatWibIso(),
              performer: [
                {
                  actor: {
                    reference: `Practitioner/${config.defaultPractitionerId}`,
                    display: body.actorName || 'Petugas Kamar Jenazah',
                  },
                },
              ],
            };

            const fhirRes = await callFhir('POST', '/Procedure', procedurePayload);
            const procedureId = fhirRes.body?.id || crypto.randomUUID();

            const tx: SatusehatTransaction = {
              id: `TX-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
              timestamp: nowTimeWib(),
              action: 'procedure_sync',
              method: 'POST',
              endpoint: `${config.fhirBaseUrl}/Procedure`,
              resourceType: 'Procedure',
              resourceId: procedureId,
              corpseId: body.corpseId,
              corpseName: body.nama,
              ihsNumber,
              httpStatus: fhirRes.httpStatus,
              ok: fhirRes.ok,
              mode: fhirRes.modeUsed,
              latencyMs: fhirRes.latencyMs,
              summary: fhirRes.ok
                ? `Tindakan "${body.procLabel}" (${procInfo.code}) terkirim`
                : `Gagal kirim Procedure (${fhirRes.errorMessage})`,
              requestPayload: procedurePayload,
              responsePayload: fhirRes.body,
              errorMessage: fhirRes.errorMessage,
            };
            pushTransaction(tx);

            return sendJson(res, 200, {
              ok: fhirRes.ok,
              procedureId,
              syncedAt: nowTimeWib(),
              mode: fhirRes.modeUsed,
              transaction: tx,
            });
          }

          // 7. Death Certificate Sync (Condition ICD-10 + Observation Visum + Composition SKK)
          if (req.method === 'POST' && urlPath === '/api/satusehat/sync/death-certificate') {
            const body = await readJsonBody(req);
            const ihsNumber = body.ihsNumber || deterministicIhsFromNik(body.nik || '');
            const encounterId = body.encounterId || crypto.randomUUID();
            const icd10 = mapCauseOfDeathToIcd10(body.penyebabKematian || '');

            const conditionPayload = {
              resourceType: 'Condition',
              clinicalStatus: {
                coding: [
                  {
                    system: 'http://terminology.hl7.org/CodeSystem/condition-clinical',
                    code: 'active',
                    display: 'Active',
                  },
                ],
              },
              category: [
                {
                  coding: [
                    {
                      system: 'http://terminology.hl7.org/CodeSystem/condition-category',
                      code: 'encounter-diagnosis',
                      display: 'Encounter Diagnosis',
                    },
                  ],
                },
              ],
              code: {
                coding: [
                  {
                    system: 'http://hl7.org/fhir/sid/icd-10',
                    code: icd10.code,
                    display: icd10.display,
                  },
                ],
                text: body.penyebabKematian || icd10.display,
              },
              subject: {
                reference: `Patient/${ihsNumber}`,
                display: body.nama,
              },
              encounter: {
                reference: `Encounter/${encounterId}`,
              },
              recordedDate: formatWibIso(),
            };

            const condRes = await callFhir('POST', '/Condition', conditionPayload);
            const conditionId = condRes.body?.id || crypto.randomUUID();

            const observationPayload = {
              resourceType: 'Observation',
              status: 'final',
              category: [
                {
                  coding: [
                    {
                      system: 'http://terminology.hl7.org/CodeSystem/observation-category',
                      code: 'exam',
                      display: 'Exam',
                    },
                  ],
                },
              ],
              code: {
                coding: [
                  {
                    system: 'http://loinc.org',
                    code: '31211-6',
                    display: 'Postmortem exam',
                  },
                ],
                text: 'Pemeriksaan Luar / Visum Jenazah',
              },
              subject: {
                reference: `Patient/${ihsNumber}`,
                display: body.nama,
              },
              encounter: {
                reference: `Encounter/${encounterId}`,
              },
              effectiveDateTime: formatWibIso(body.jamMeninggal),
              valueString:
                body.catatanVisum ||
                (body.infeksius
                  ? 'Pemeriksaan luar selesai. Status kasus penyakit menular (infeksius).'
                  : 'Pemeriksaan luar selesai. Kematian wajar.'),
            };

            const obsRes = await callFhir('POST', '/Observation', observationPayload);
            const observationId = obsRes.body?.id || crypto.randomUUID();

            const compositionPayload = {
              resourceType: 'Composition',
              identifier: {
                system: `http://sys-ids.kemkes.go.id/composition/${config.orgId}`,
                value: body.nomorSuratKematian || `SKK-${body.corpseId}`,
              },
              status: body.disetujui ? 'final' : 'preliminary',
              type: {
                coding: [
                  {
                    system: 'http://loinc.org',
                    code: '64297-5',
                    display: 'Death certificate',
                  },
                ],
              },
              subject: {
                reference: `Patient/${ihsNumber}`,
                display: body.nama,
              },
              encounter: {
                reference: `Encounter/${encounterId}`,
              },
              date: formatWibIso(),
              author: [
                {
                  reference: `Practitioner/${config.defaultPractitionerId}`,
                  display: body.namaDokter || 'dr. Aditya Pratama, Sp.PD',
                },
              ],
              title: `Surat Keterangan Kematian (${body.nomorSuratKematian || body.corpseId})`,
              custodian: {
                reference: `Organization/${config.orgId}`,
                display: 'RSU Famindrea Medika',
              },
              section: [
                {
                  title: 'Penyebab Kematian (ICD-10)',
                  entry: [{ reference: `Condition/${conditionId}` }],
                },
                {
                  title: 'Pemeriksaan Luar / Visum',
                  entry: [{ reference: `Observation/${observationId}` }],
                },
              ],
            };

            const compRes = await callFhir('POST', '/Composition', compositionPayload);
            const compositionId = compRes.body?.id || crypto.randomUUID();
            const allOk = condRes.ok && obsRes.ok && compRes.ok;

            const tx: SatusehatTransaction = {
              id: `TX-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
              timestamp: nowTimeWib(),
              action: 'death_certificate',
              method: 'POST',
              endpoint: `${config.fhirBaseUrl}/Composition`,
              resourceType: 'Condition + Observation + Composition',
              resourceId: compositionId,
              corpseId: body.corpseId,
              corpseName: body.nama,
              ihsNumber,
              httpStatus: compRes.httpStatus,
              ok: allOk,
              mode: compRes.modeUsed,
              latencyMs: condRes.latencyMs + obsRes.latencyMs + compRes.latencyMs,
              summary: allOk
                ? `SKK (${body.nomorSuratKematian}) & ICD-10 ${icd10.code} terkirim ke SATUSEHAT`
                : `Sinkronisasi SKK sebagian gagal (${compRes.errorMessage || condRes.errorMessage})`,
              requestPayload: {
                condition: conditionPayload,
                observation: observationPayload,
                composition: compositionPayload,
              },
              responsePayload: {
                conditionId,
                observationId,
                compositionId,
                icd10,
                composition: compRes.body,
              },
              errorMessage: compRes.errorMessage || condRes.errorMessage,
            };
            pushTransaction(tx);

            return sendJson(res, 200, {
              ok: allOk,
              ihsNumber,
              encounterId,
              conditionId,
              observationId,
              compositionId,
              icd10Code: icd10.code,
              icd10Display: icd10.display,
              syncedAt: nowTimeWib(),
              mode: compRes.modeUsed,
              transaction: tx,
            });
          }

          // 8. Handover / Discharge Deceased Sync (PUT Encounter status=finished, disposition=exp)
          if (req.method === 'POST' && urlPath === '/api/satusehat/sync/handover') {
            const body = await readJsonBody(req);
            const ihsNumber = body.ihsNumber || deterministicIhsFromNik(body.nik || '');
            const encounterId = body.encounterId || crypto.randomUUID();
            const endIso = formatWibIso();

            const encounterPayload = buildEncounterPayload({
              encounterId,
              corpseId: body.corpseId,
              ihsNumber,
              nama: body.nama,
              asalRuangan: body.asalRuangan || 'Rawat Inap',
              slotId: body.lastSlotId || 'KMJ',
              slotLabel: body.lastSlotLabel || 'Instalasi Kamar Jenazah',
              jamMasuk: body.jamMasuk,
              status: 'finished',
              dischargeEndIso: endIso,
            });

            const fhirRes = await callFhir('PUT', `/Encounter/${encounterId}`, encounterPayload);

            const tx: SatusehatTransaction = {
              id: `TX-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
              timestamp: nowTimeWib(),
              action: 'handover_discharge',
              method: 'PUT',
              endpoint: `${config.fhirBaseUrl}/Encounter/${encounterId}`,
              resourceType: 'Encounter',
              resourceId: encounterId,
              corpseId: body.corpseId,
              corpseName: body.nama,
              ihsNumber,
              httpStatus: fhirRes.httpStatus,
              ok: fhirRes.ok,
              mode: fhirRes.modeUsed,
              latencyMs: fhirRes.latencyMs,
              summary: fhirRes.ok
                ? `Encounter selesai (finished · dischargeDisposition: exp/Expired)`
                : `Gagal finalisasi Encounter (${fhirRes.errorMessage})`,
              requestPayload: encounterPayload,
              responsePayload: fhirRes.body,
              errorMessage: fhirRes.errorMessage,
            };
            pushTransaction(tx);

            return sendJson(res, 200, {
              ok: fhirRes.ok,
              ihsNumber,
              encounterId,
              dischargedAt: nowTimeWib(),
              mode: fhirRes.modeUsed,
              transaction: tx,
            });
          }

          return sendJson(res, 404, { ok: false, error: `Endpoint tidak ditemukan: ${urlPath}` });
        } catch (err: any) {
          return sendJson(res, 500, {
            ok: false,
            error: err?.message || 'Kesalahan internal SATUSEHAT proxy',
          });
        }
      });
    },
  };
}
