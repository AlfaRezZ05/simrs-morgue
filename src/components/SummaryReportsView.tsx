import React from 'react';
import {
  Activity,
  BedDouble,
  CheckCircle2,
  ClipboardList,
  LogIn,
  LogOut,
  Printer,
  RotateCcw,
} from 'lucide-react';
import { useMorgue } from '../context/MorgueContext';
import {
  TOTAL_BEDS,
  calculateTotalCost,
  formatRupiah,
  getPaymentStatusLabel,
  isPaymentValidated,
} from '../data/seedData';
import { CorpseRecord, OriginUnit, PrintDocType } from '../types/morgue';

interface SummaryReportsViewProps {
  onSelectBed: (bedId: number) => void;
  onOpenPrint: (corpse: CorpseRecord, docType: PrintDocType) => void;
}

export const SummaryReportsView: React.FC<SummaryReportsViewProps> = ({
  onSelectBed,
  onOpenPrint,
}) => {
  const { corpses, logs, emptyBedIds, resetDemoData } = useMorgue();

  const totalMasukHariIni = corpses.length;
  const totalKeluarHariIni = corpses.filter((c) => c.status === 'sudah_pulang').length;
  const masihDiKamar = corpses.filter((c) => c.status !== 'sudah_pulang').length;
  const sisaBed = emptyBedIds.length;
  const occupancyPct = Math.round((masihDiKamar / TOTAL_BEDS) * 100);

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
    (sum, c) => sum + calculateTotalCost(c.tindakan),
    0
  );

  return (
    <div className="space-y-5">
      {/* Top Daily Summary KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white border border-[#A5A5DF]/70 p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#6565A8]">Jenazah Masuk Hari Ini</span>
            <div className="w-9 h-9 rounded-xl bg-[#D7D5FF] text-[#34346A] flex items-center justify-center">
              <LogIn className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-[#17172B] mt-2">{totalMasukHariIni}</p>
          <p className="text-[11px] text-[#6565A8] mt-0.5">Total penerimaan tercatat</p>
        </div>

        <div className="rounded-2xl bg-white border border-[#A5A5DF]/70 p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#6565A8]">Sudah Serah Terima Pulang</span>
            <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
              <LogOut className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-[#17172B] mt-2">{totalKeluarHariIni}</p>
          <p className="text-[11px] text-emerald-700 mt-0.5">Selesai & diserahkan ke keluarga</p>
        </div>

        <div className="rounded-2xl bg-white border border-[#A5A5DF]/70 p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#6565A8]">Sisa Bed Tersedia</span>
            <div className="w-9 h-9 rounded-xl bg-[#F5F2FF] border border-[#D7D5FF] text-[#6565A8] flex items-center justify-center">
              <BedDouble className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-[#17172B] mt-2">
            {sisaBed} <span className="text-sm font-medium text-[#6565A8]">/ {TOTAL_BEDS}</span>
          </p>
          <p className="text-[11px] text-[#6565A8] mt-0.5">Okupansi saat ini {occupancyPct}%</p>
        </div>

        <div className="rounded-2xl bg-white border border-[#A5A5DF]/70 p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#6565A8]">Akumulasi Biaya Hari Ini</span>
            <div className="w-9 h-9 rounded-xl bg-[#34346A] text-white flex items-center justify-center">
              <ClipboardList className="w-4 h-4" />
            </div>
          </div>
          <p className="text-xl font-bold text-[#17172B] mt-2">{formatRupiah(totalTagihanHariIni)}</p>
          <p className="text-[11px] text-[#6565A8] mt-0.5">Termasuk lunas & jaminan BPJS</p>
        </div>
      </div>

      {/* Main Rekap Table */}
      <div className="rounded-2xl bg-white border border-[#A5A5DF]/70 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-[#D7D5FF] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[#17172B]">
              Rekap Harian Jenazah Masuk & Keluar
            </h2>
            <p className="text-xs text-[#6565A8]">
              Daftar seluruh catatan jenazah hari ini beserta status bed, pembayaran, dan dokumen
            </p>
          </div>
          <button
            onClick={resetDemoData}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold border border-[#A5A5DF] bg-[#F5F2FF] text-[#34346A] hover:bg-[#D7D5FF] transition cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Data Contoh
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#34346A] text-white">
                <th className="py-3 px-4 font-semibold">Bed / Status</th>
                <th className="py-3 px-4 font-semibold">Nama & No. RM</th>
                <th className="py-3 px-4 font-semibold">Asal Ruangan</th>
                <th className="py-3 px-4 font-semibold">Jam Masuk</th>
                <th className="py-3 px-4 font-semibold">Biaya</th>
                <th className="py-3 px-4 font-semibold">Validasi Kasir</th>
                <th className="py-3 px-4 font-semibold text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D7D5FF]">
              {corpses.map((c) => {
                const paid = isPaymentValidated(c.kasir.statusPembayaran);
                return (
                  <tr key={c.id} className="hover:bg-[#FAF9FF] transition">
                    <td className="py-3 px-4 whitespace-nowrap">
                      {c.bedId ? (
                        <button
                          onClick={() => onSelectBed(c.bedId!)}
                          className="px-2.5 py-1 rounded-full bg-[#D7D5FF] text-[#17172B] font-bold hover:bg-[#A5A5DF] cursor-pointer"
                        >
                          Bed {String(c.bedId).padStart(2, '0')}
                        </button>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 font-semibold">
                          <CheckCircle2 className="w-3 h-3" />
                          Pulang ({c.serahTerima.waktuSerahTerima})
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-bold text-[#17172B]">{c.nama}</p>
                      <p className="text-[11px] text-[#6565A8]">
                        {c.noRm} · {c.umur} th
                        {c.infeksius && (
                          <span className="ml-1.5 text-rose-600 font-bold">· MENULAR</span>
                        )}
                      </p>
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-medium text-[#17172B]">{c.asalRuangan}</p>
                      <p className="text-[11px] text-[#6565A8]">{c.detailRuangan}</p>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap font-medium">{c.jamMasuk} WIB</td>
                    <td className="py-3 px-4 whitespace-nowrap font-bold text-[#34346A]">
                      {formatRupiah(calculateTotalCost(c.tindakan))}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`px-2.5 py-1 rounded-full font-semibold ${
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
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-[#A5A5DF] bg-white text-[#34346A] font-semibold hover:bg-[#D7D5FF]/60 cursor-pointer"
                          title="Cetak Surat Kematian"
                        >
                          <Printer className="w-3 h-3" />
                          SKK
                        </button>
                        {paid && (
                          <button
                            onClick={() => onOpenPrint(c, 'surat_jalan')}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#34346A] text-white font-semibold hover:bg-[#6565A8] cursor-pointer"
                            title="Cetak Surat Jalan"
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

      {/* Bottom Grid: Origin Breakdown + Activity Log */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 rounded-2xl bg-white border border-[#A5A5DF]/70 p-5 shadow-xs space-y-3.5">
          <h3 className="text-sm font-bold text-[#17172B]">Distribusi Asal Jenazah Hari Ini</h3>
          <div className="space-y-3 text-xs">
            {(Object.entries(originCounts) as [OriginUnit, number][]).map(([unit, count]) => {
              const pct = totalMasukHariIni > 0 ? Math.round((count / totalMasukHariIni) * 100) : 0;
              return (
                <div key={unit} className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-[#17172B]">{unit}</span>
                    <span className="font-bold text-[#34346A]">
                      {count} ({pct}%)
                    </span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-[#F5F2FF] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#6565A8] transition-all duration-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-7 rounded-2xl bg-white border border-[#A5A5DF]/70 p-5 shadow-xs space-y-3">
          <h3 className="text-sm font-bold text-[#17172B] flex items-center gap-2">
            <Activity className="w-4 h-4 text-[#6565A8]" />
            Log Aktivitas Operasional Terbaru
          </h3>
          <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
            {logs.map((log) => (
              <div
                key={log.id}
                className="flex items-start gap-3 p-2.5 rounded-xl bg-[#FAF9FF] border border-[#D7D5FF]/70 text-xs"
              >
                <span className="px-2 py-0.5 rounded-full bg-[#D7D5FF] text-[#17172B] font-semibold shrink-0 text-[11px]">
                  {log.waktu}
                </span>
                <div className="min-w-0">
                  <p className="text-[#17172B]">{log.pesan}</p>
                  <p className="text-[11px] text-[#6565A8] mt-0.5">Oleh: {log.actor}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
