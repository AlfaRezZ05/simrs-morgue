import React, { useMemo, useState } from 'react';
import {
  Activity,
  BedDouble,
  CheckCircle2,
  ClipboardList,
  Download,
  LogIn,
  LogOut,
  Printer,
  RotateCcw,
  Search,
  Snowflake,
  X,
} from 'lucide-react';
import { useMorgue } from '../context/MorgueContext';
import {
  TOTAL_BEDS,
  TOTAL_CHILLERS,
  calculateTotalCost,
  formatRupiah,
  formatSlotLabel,
  getPaymentStatusLabel,
  isChillerSlot,
  isPaymentValidated,
} from '../data/seedData';
import { CorpseRecord, OriginUnit, PrintDocType } from '../types/morgue';
import { exportCorpsesToCsv, exportLogsToCsv } from '../utils/exportCsv';

interface SummaryReportsViewProps {
  onSelectSlot: (slotId: string) => void;
  onOpenPrint: (corpse: CorpseRecord, docType: PrintDocType) => void;
}

export const SummaryReportsView: React.FC<SummaryReportsViewProps> = ({
  onSelectSlot,
  onOpenPrint,
}) => {
  const { corpses, logs, emptyBedSlots, emptyChillerSlots, resetDemoData, notify } = useMorgue();
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'discharged' | 'infectious'>('all');

  const filteredCorpses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return corpses.filter((c) => {
      if (statusFilter === 'active' && (c.slotId === null || c.status === 'sudah_pulang')) return false;
      if (statusFilter === 'discharged' && c.status !== 'sudah_pulang') return false;
      if (statusFilter === 'infectious' && !c.infeksius) return false;
      if (!q) return true;
      return (
        c.nama.toLowerCase().includes(q) ||
        c.noRm.toLowerCase().includes(q) ||
        c.nik.toLowerCase().includes(q) ||
        (c.slotId ?? '').toLowerCase().includes(q) ||
        c.asalRuangan.toLowerCase().includes(q)
      );
    });
  }, [corpses, searchQuery, statusFilter]);

  const totalMasukHariIni = corpses.length;
  const totalKeluarHariIni = corpses.filter((c) => c.status === 'sudah_pulang').length;
  const sisaBed = emptyBedSlots.length;
  const sisaChiller = emptyChillerSlots.length;

  const originCounts: Record<OriginUnit, number> = {
    IGD: 0,
    ICU: 0,
    'Rawat Inap': 0,
    'Kiriman Luar RS': 0,
  };
  corpses.forEach((c) => {
    originCounts[c.asalRuangan] = (originCounts[c.asalRuangan] || 0) + 1;
  });

  const totalTagihanHariIni = corpses.reduce(
    (sum, c) => sum + calculateTotalCost(c.tindakan, c.storageKind),
    0
  );

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl bg-white border border-slate-200 p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Jenazah Masuk Hari Ini</span>
            <div className="w-9 h-9 rounded-xl bg-[#F4F3FA] text-[#524E8A] flex items-center justify-center">
              <LogIn className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2">{totalMasukHariIni}</p>
          <p className="text-[11px] text-slate-500 mt-0.5">Total penerimaan tercatat</p>
        </div>

        <div className="rounded-xl bg-white border border-slate-200 p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Sudah Serah Terima Pulang</span>
            <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
              <LogOut className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2">{totalKeluarHariIni}</p>
          <p className="text-[11px] text-emerald-700 mt-0.5">Selesai &amp; diserahkan ke keluarga</p>
        </div>

        <div className="rounded-xl bg-white border border-slate-200 p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Sisa Bed &amp; Chiller</span>
            <div className="w-9 h-9 rounded-xl bg-slate-50 border border-slate-200 text-slate-500 flex items-center justify-center">
              <BedDouble className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2">
            {sisaBed}/{TOTAL_BEDS}{' '}
            <span className="text-sm font-semibold text-cyan-700">
              · {sisaChiller}/{TOTAL_CHILLERS} Chiller
            </span>
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">Unit kosong siap digunakan</p>
        </div>

        <div className="rounded-xl bg-white border border-slate-200 p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Akumulasi Biaya Hari Ini</span>
            <div className="w-9 h-9 rounded-xl bg-[#635F9E] text-white flex items-center justify-center">
              <ClipboardList className="w-4 h-4" />
            </div>
          </div>
          <p className="text-xl font-bold text-slate-900 mt-2">{formatRupiah(totalTagihanHariIni)}</p>
          <p className="text-[11px] text-slate-500 mt-0.5">Termasuk pemulasaraan &amp; chiller</p>
        </div>
      </div>

      <div className="rounded-xl bg-white border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Rekap Harian Jenazah Masuk &amp; Keluar
            </h2>
            <p className="text-xs text-slate-500">
              Daftar seluruh jenazah di Bed, Chiller Pendingin, maupun yang telah serah terima pulang
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                exportCorpsesToCsv(filteredCorpses);
                notify(`Rekap ${filteredCorpses.length} data jenazah berhasil diunduh (CSV).`, 'success');
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-[#635F9E] text-white hover:bg-[#524E8A] transition cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>
            <button
              onClick={resetDemoData}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold border border-slate-200 bg-slate-50 text-[#524E8A] hover:bg-[#F4F3FA] transition cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Data Contoh
            </button>
          </div>
        </div>

        {/* Search & Filter Toolbar */}
        <div className="px-5 py-3 bg-slate-50/70 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama, No. RM, NIK, atau slot..."
              className="w-full pl-8 pr-8 py-1.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#635F9E]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Hapus pencarian"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                ['all', 'Semua'],
                ['active', 'Di Unit'],
                ['discharged', 'Pulang'],
                ['infectious', 'Infeksius'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setStatusFilter(key)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition cursor-pointer ${
                  statusFilter === key
                    ? 'bg-slate-900 text-white'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#635F9E] text-white">
                <th className="py-3 px-4 font-semibold">Lokasi / Status</th>
                <th className="py-3 px-4 font-semibold">Nama &amp; No. RM</th>
                <th className="py-3 px-4 font-semibold">Asal Ruangan</th>
                <th className="py-3 px-4 font-semibold">Jam Masuk</th>
                <th className="py-3 px-4 font-semibold">Biaya</th>
                <th className="py-3 px-4 font-semibold">Validasi Kasir</th>
                <th className="py-3 px-4 font-semibold text-right">Cetak</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredCorpses.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 px-4 text-center text-xs text-slate-500">
                    Tidak ada data jenazah yang cocok dengan pencarian atau filter.
                  </td>
                </tr>
              ) : filteredCorpses.map((c) => {
                const paid = isPaymentValidated(c.kasir.statusPembayaran);
                const chiller = isChillerSlot(c.slotId);
                return (
                  <tr key={c.id} className="hover:bg-slate-50/80 transition">
                    <td className="py-3 px-4 whitespace-nowrap">
                      {c.slotId ? (
                        <button
                          onClick={() => onSelectSlot(c.slotId!)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-bold cursor-pointer ${
                            chiller
                              ? 'bg-cyan-100 text-cyan-900 hover:bg-cyan-200'
                              : 'bg-[#F4F3FA] text-slate-900 hover:bg-slate-400'
                          }`}
                        >
                          {chiller && <Snowflake className="w-3 h-3" />}
                          {formatSlotLabel(c.slotId)}
                        </button>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-800 font-semibold">
                          <CheckCircle2 className="w-3 h-3" />
                          Pulang ({c.serahTerima.waktuSerahTerima})
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-bold text-slate-900">{c.nama}</p>
                      <p className="text-[11px] text-slate-500">
                        {c.noRm} · {c.umur} th
                        {c.satusehat?.ihsNumber && (
                          <span className="ml-1.5 text-emerald-700 font-medium">
                            · IHS {c.satusehat.ihsNumber}
                          </span>
                        )}
                        {c.infeksius && (
                          <span className="ml-1.5 text-rose-600 font-bold">· MENULAR</span>
                        )}
                      </p>
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-medium text-slate-900">{c.asalRuangan}</p>
                      <p className="text-[11px] text-slate-500">{c.detailRuangan}</p>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap font-medium">{c.jamMasuk} WIB</td>
                    <td className="py-3 px-4 whitespace-nowrap font-bold text-[#524E8A]">
                      {formatRupiah(calculateTotalCost(c.tindakan, c.storageKind))}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`px-2.5 py-1 rounded-lg font-semibold ${
                          paid
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {getPaymentStatusLabel(c.kasir.statusPembayaran)}
                      </span>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          onClick={() => onOpenPrint(c, 'surat_kematian')}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-[#524E8A] font-semibold hover:bg-slate-100 cursor-pointer"
                        >
                          <Printer className="w-3 h-3" />
                          SKK
                        </button>
                        {paid && (
                          <button
                            onClick={() => onOpenPrint(c, 'surat_jalan')}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#635F9E] text-white font-semibold hover:bg-[#635F9E] cursor-pointer"
                          >
                            <Printer className="w-3 h-3" />
                            SJ
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 rounded-xl bg-white border border-slate-200 p-5 shadow-xs space-y-3.5">
          <h3 className="text-sm font-bold text-slate-900">Distribusi Asal Jenazah Hari Ini</h3>
          <div className="space-y-3 text-xs">
            {(Object.entries(originCounts) as [OriginUnit, number][]).map(([unit, count]) => {
              const pct = totalMasukHariIni > 0 ? Math.round((count / totalMasukHariIni) * 100) : 0;
              return (
                <div key={unit} className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-slate-900">{unit}</span>
                    <span className="font-bold text-[#524E8A]">
                      {count} ({pct}%)
                    </span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-slate-50 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#635F9E] transition-all duration-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-7 rounded-xl bg-white border border-slate-200 p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Activity className="w-4 h-4 text-slate-500" />
              Log Aktivitas Operasional &amp; Keamanan Terbaru
            </h3>
            <button
              type="button"
              onClick={() => {
                exportLogsToCsv(logs);
                notify(`Audit log (${logs.length} entri) berhasil diunduh (CSV).`, 'success');
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition cursor-pointer"
            >
              <Download className="w-3 h-3" />
              Unduh Log
            </button>
          </div>
          <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
            {logs.map((log) => (
              <div
                key={log.id}
                className="flex items-start gap-3 p-2.5 rounded-xl bg-slate-50/80 border border-slate-200 text-xs"
              >
                <span className="px-2 py-0.5 rounded-lg bg-[#F4F3FA] text-slate-900 font-semibold shrink-0 text-[11px]">
                  {log.waktu}
                </span>
                <div className="min-w-0">
                  <p className="text-slate-900">{log.pesan}</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">Oleh: {log.actor}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
