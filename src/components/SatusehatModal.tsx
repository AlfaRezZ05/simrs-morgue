import React, { useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Globe,
  RefreshCw,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useMorgue } from '../context/MorgueContext';

interface SatusehatModalProps {
  onClose: () => void;
}

export const SatusehatModal: React.FC<SatusehatModalProps> = ({ onClose }) => {
  const {
    corpses,
    satusehatStatus,
    satusehatTransactions,
    refreshSatusehat,
    resyncCorpseSatusehat,
  } = useMorgue();
  const [expandedTxId, setExpandedTxId] = useState<string | null>(null);
  const [syncingId, setSyncingId] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = async () => {
    setRefreshing(true);
    await refreshSatusehat();
    setRefreshing(false);
  };

  const handleResync = async (corpseId: string) => {
    setSyncingId(corpseId);
    await resyncCorpseSatusehat(corpseId);
    setSyncingId(null);
  };

  const modeLabel =
    satusehatStatus?.mode === 'live_production'
      ? 'Live Production (Kemenkes RI)'
      : satusehatStatus?.mode === 'live_staging'
        ? 'Live Staging (Kemenkes RI)'
        : 'Sandbox Simulasi FHIR R4';

  return (
    <div
      className="animate-backdrop-in fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="animate-modal-pop w-full max-w-3xl rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-slate-900 text-white px-5 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center shrink-0">
              <Globe className="w-5 h-5 text-emerald-300" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-bold truncate">
                Integrasi SATUSEHAT Kemenkes RI (FHIR R4)
              </h2>
              <p className="text-xs text-[#F7F4D5] truncate">
                Mode: {modeLabel} · Org ID: {satusehatStatus?.orgId ?? '100028475'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleRefresh}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold transition cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              Muat Ulang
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

        <div className="p-5 max-h-[75vh] overflow-y-auto space-y-4 text-xs">
          {/* Connection Summary */}
          <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3.5 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <p className="text-[11px] text-slate-500">Endpoint FHIR R4</p>
              <p className="font-mono text-[11px] font-semibold text-slate-900 break-all">
                {satusehatStatus?.fhirBaseUrl ??
                  'https://api-satusehat-stg.dto.kemkes.go.id/fhir-r4/v1'}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-slate-500">Status Koneksi Bridge</p>
              <p className="font-semibold text-emerald-700 inline-flex items-center gap-1.5 mt-0.5">
                <ShieldCheck className="w-4 h-4" />
                Terhubung · {satusehatTransactions.length} transaksi sesi ini
              </p>
            </div>
          </div>

          {/* Per-Corpse Sync Status */}
          <div className="space-y-2">
            <h3 className="font-bold text-[#0A3323] uppercase tracking-wider text-[11px]">
              Status Sinkronisasi Data Jenazah ({corpses.length})
            </h3>
            <div className="divide-y divide-slate-200 rounded-2xl border border-slate-200 overflow-hidden">
              {corpses.map((c) => (
                <div
                  key={c.id}
                  className="p-3 bg-white flex flex-wrap items-center justify-between gap-2"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-bold text-slate-900">{c.nama}</span>
                      <span className="px-2 py-0.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 font-mono text-[10px] font-semibold">
                        IHS: {c.satusehat?.ihsNumber ?? 'Belum'}
                      </span>
                      {c.satusehat?.icd10Code && (
                        <span className="px-2 py-0.5 rounded-lg bg-slate-50 border border-slate-200 text-[#0A3323] font-mono text-[10px] font-semibold">
                          ICD-10: {c.satusehat.icd10Code}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 truncate">
                      Encounter: {c.satusehat?.encounterId ?? '-'} ·{' '}
                      {c.satusehat?.lastEvent ?? 'Menunggu sinkronisasi'}
                    </p>
                  </div>
                  <button
                    disabled={syncingId === c.id}
                    onClick={() => handleResync(c.id)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50/80 text-[#0A3323] hover:bg-slate-100 font-semibold transition cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3 h-3 ${syncingId === c.id ? 'animate-spin' : ''}`} />
                    Sinkronkan
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Live FHIR Transaction Inspector */}
          <div className="space-y-2">
            <h3 className="font-bold text-[#0A3323] uppercase tracking-wider text-[11px]">
              Log Transaksi API FHIR R4 Real-Time ({satusehatTransactions.length})
            </h3>
            {satusehatTransactions.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 p-4 text-center text-slate-500">
                Belum ada transaksi baru pada sesi ini. Lakukan penerimaan jenazah, pindah
                Bed/Chiller, centang tindakan, persetujuan SKK Dokter, serah terima pulang, atau
                klik tombol <strong>Sinkronkan</strong> di atas untuk melihat payload FHIR R4.
              </div>
            ) : (
              <div className="space-y-2">
                {satusehatTransactions.map((tx) => {
                  const isOpen = expandedTxId === tx.id;
                  return (
                    <div
                      key={tx.id}
                      className="rounded-xl border border-slate-200 bg-slate-50/80 overflow-hidden"
                    >
                      <button
                        onClick={() => setExpandedTxId(isOpen ? null : tx.id)}
                        className="w-full p-3 text-left flex flex-wrap items-center justify-between gap-2 hover:bg-slate-50 transition cursor-pointer"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className={`px-2 py-0.5 rounded-lg text-[10px] font-bold ${
                                tx.ok
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-rose-100 text-rose-800'
                              }`}
                            >
                              {tx.method} · HTTP {tx.httpStatus}
                            </span>
                            <span className="font-bold text-slate-900">{tx.resourceType}</span>
                            <span className="text-[11px] text-slate-500">
                              ({tx.timestamp} · {tx.latencyMs}ms)
                            </span>
                          </div>
                          <p className="text-[11px] text-[#0A3323]">{tx.summary}</p>
                        </div>
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          JSON
                          {isOpen ? (
                            <ChevronUp className="w-3.5 h-3.5" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5" />
                          )}
                        </span>
                      </button>

                      {isOpen && (
                        <div className="px-3 pb-3 pt-1 border-t border-slate-200 space-y-2 bg-white">
                          <p className="font-mono text-[10px] text-slate-500 break-all">
                            Endpoint: {tx.endpoint}
                          </p>
                          {tx.requestPayload !== undefined && (
                            <div>
                              <p className="text-[10px] font-bold text-[#0A3323] mb-1">
                                Request FHIR R4 Payload:
                              </p>
                              <pre className="p-2.5 rounded-xl bg-slate-900 text-[#F7F4D5] text-[10px] overflow-x-auto max-h-52">
                                {JSON.stringify(tx.requestPayload, null, 2)}
                              </pre>
                            </div>
                          )}
                          {tx.responsePayload !== undefined && (
                            <div>
                              <p className="text-[10px] font-bold text-emerald-800 mb-1">
                                Response SATUSEHAT:
                              </p>
                              <pre className="p-2.5 rounded-xl bg-slate-900 text-emerald-200 text-[10px] overflow-x-auto max-h-52">
                                {JSON.stringify(tx.responsePayload, null, 2)}
                              </pre>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
