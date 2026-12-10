import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Lock,
  Plus,
  User,
} from 'lucide-react';
import { CorpseRecord } from '../types/morgue';
import { TOTAL_BEDS, isPaymentValidated } from '../data/seedData';

interface BedGrid2DProps {
  corpses: CorpseRecord[];
  selectedBedId: number | null;
  filterStatus: 'all' | 'occupied' | 'empty' | 'infectious' | 'waiting_cashier';
  onSelectBed: (bedId: number) => void;
}

export const BedGrid2D: React.FC<BedGrid2DProps> = ({
  corpses,
  selectedBedId,
  filterStatus,
  onSelectBed,
}) => {
  const occupiedMap = new Map<number, CorpseRecord>();
  corpses.forEach((c) => {
    if (c.bedId !== null && c.status !== 'sudah_pulang') {
      occupiedMap.set(c.bedId, c);
    }
  });

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {Array.from({ length: TOTAL_BEDS }, (_, idx) => {
          const bedId = idx + 1;
          const bedCode = `Bed ${String(bedId).padStart(2, '0')}`;
          const occupant = occupiedMap.get(bedId);
          const isSelected = selectedBedId === bedId;
          const paid = occupant ? isPaymentValidated(occupant.kasir.statusPembayaran) : false;

          const matchesFilter =
            filterStatus === 'all' ||
            (filterStatus === 'occupied' && !!occupant) ||
            (filterStatus === 'empty' && !occupant) ||
            (filterStatus === 'infectious' && !!occupant?.infeksius) ||
            (filterStatus === 'waiting_cashier' && !!occupant && !paid);

          if (!occupant) {
            return (
              <button
                key={bedId}
                onClick={() => onSelectBed(bedId)}
                className={`group text-left rounded-2xl p-4 bg-white border-2 border-dashed transition-all duration-200 cursor-pointer flex flex-col justify-between min-h-[196px] ${
                  isSelected
                    ? 'border-[#34346A] ring-2 ring-[#D7D5FF] bg-[#FAF9FF]'
                    : 'border-[#A5A5DF] hover:border-[#6565A8] hover:bg-[#FAF9FF] hover:shadow-md'
                } ${!matchesFilter ? 'opacity-35' : ''}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-[#17172B]">{bedCode}</span>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#F5F2FF] text-[#6565A8] border border-[#D7D5FF]">
                    Kosong / Tersedia
                  </span>
                </div>

                <div className="my-4 flex flex-col items-center justify-center text-center gap-2">
                  <div className="w-11 h-11 rounded-2xl bg-[#F5F2FF] border border-[#D7D5FF] text-[#6565A8] group-hover:bg-[#34346A] group-hover:text-white transition flex items-center justify-center">
                    <Plus className="w-5 h-5" />
                  </div>
                  <p className="text-xs font-medium text-[#6565A8] group-hover:text-[#34346A]">
                    Klik untuk masukkan jenazah baru
                  </p>
                </div>

                <div className="pt-2 border-t border-[#F5F2FF] flex items-center justify-between text-[11px] text-[#6565A8]">
                  <span>Loker Pendingin 4°C</span>
                  <span className="font-semibold text-[#34346A]">Siap</span>
                </div>
              </button>
            );
          }

          const cardTone = occupant.infeksius
            ? 'border-rose-400 bg-gradient-to-b from-rose-50/70 to-white'
            : occupant.status === 'siap_pulang' && !paid
              ? 'border-amber-400 bg-gradient-to-b from-amber-50/60 to-white'
              : paid
                ? 'border-emerald-400 bg-gradient-to-b from-emerald-50/50 to-white'
                : 'border-[#A5A5DF] bg-white';

          return (
            <button
              key={bedId}
              onClick={() => onSelectBed(bedId)}
              className={`group text-left rounded-2xl p-4 border-2 transition-all duration-200 cursor-pointer flex flex-col justify-between min-h-[196px] hover:shadow-lg hover:-translate-y-0.5 ${cardTone} ${
                isSelected ? 'ring-2 ring-[#34346A] shadow-md' : ''
              } ${!matchesFilter ? 'opacity-35' : ''}`}
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-1.5">
                  <span className="text-sm font-bold text-[#17172B]">{bedCode}</span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                      occupant.infeksius
                        ? 'bg-rose-100 text-rose-800'
                        : 'bg-[#D7D5FF] text-[#17172B]'
                    }`}
                  >
                    Terisi
                  </span>
                </div>

                <div>
                  <div className="flex items-center gap-1.5 text-sm font-bold text-[#17172B] line-clamp-1">
                    <User className="w-3.5 h-3.5 text-[#6565A8] shrink-0" />
                    <span className="truncate">{occupant.nama}</span>
                  </div>
                  <p className="text-xs text-[#6565A8] mt-0.5 truncate">
                    {occupant.asalRuangan} · {occupant.umur} th
                  </p>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {occupant.infeksius && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-rose-600 text-white">
                      <AlertTriangle className="w-3 h-3" />
                      Menular
                    </span>
                  )}
                  {!paid ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 text-amber-800">
                      <Lock className="w-3 h-3" />
                      {occupant.status === 'siap_pulang' ? 'Siap Pulang · Kasir' : 'Belum Validasi'}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-800">
                      <CheckCircle2 className="w-3 h-3" />
                      Kasir Valid
                    </span>
                  )}
                </div>
              </div>

              <div className="pt-2.5 mt-3 border-t border-[#D7D5FF]/70 flex items-center justify-between text-[11px] text-[#6565A8]">
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  Masuk {occupant.jamMasuk}
                </span>
                <span className="font-semibold text-[#34346A] group-hover:underline">
                  Lihat Detail →
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
