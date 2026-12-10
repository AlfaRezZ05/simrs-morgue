import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Lock,
  Plus,
  Snowflake,
  User,
} from 'lucide-react';
import { CorpseRecord } from '../types/morgue';
import {
  BED_SLOTS,
  CHILLER_SLOTS,
  formatSlotLabel,
  isPaymentValidated,
} from '../data/seedData';

interface BedGrid2DProps {
  corpses: CorpseRecord[];
  selectedSlotId: string | null;
  filterStatus: 'all' | 'occupied' | 'empty' | 'infectious' | 'waiting_cashier' | 'chiller';
  onSelectSlot: (slotId: string) => void;
}

export const BedGrid2D: React.FC<BedGrid2DProps> = ({
  corpses,
  selectedSlotId,
  filterStatus,
  onSelectSlot,
}) => {
  const occupiedMap = new Map<string, CorpseRecord>();
  corpses.forEach((c) => {
    if (c.slotId && c.status !== 'sudah_pulang') {
      occupiedMap.set(c.slotId, c);
    }
  });

  const renderCard = (slotId: string, isChiller: boolean, temp?: string) => {
    const label = formatSlotLabel(slotId);
    const occupant = occupiedMap.get(slotId);
    const isSelected = selectedSlotId === slotId;
    const paid = occupant ? isPaymentValidated(occupant.kasir.statusPembayaran) : false;

    const matchesFilter =
      filterStatus === 'all' ||
      (filterStatus === 'occupied' && !!occupant) ||
      (filterStatus === 'empty' && !occupant) ||
      (filterStatus === 'infectious' && !!occupant?.infeksius) ||
      (filterStatus === 'waiting_cashier' && !!occupant && !paid) ||
      (filterStatus === 'chiller' && isChiller);

    if (!occupant) {
      return (
        <button
          key={slotId}
          onClick={() => onSelectSlot(slotId)}
          className={`group text-left rounded-2xl p-4 border-2 border-dashed transition-all duration-200 cursor-pointer flex flex-col justify-between min-h-[188px] ${
            isChiller
              ? 'bg-cyan-50/40 border-cyan-400 hover:border-cyan-600 hover:bg-cyan-50'
              : 'bg-white border-[#A5A5DF] hover:border-[#6565A8] hover:bg-[#FAF9FF]'
          } ${isSelected ? 'ring-2 ring-[#34346A] shadow-md' : 'hover:shadow-md'} ${
            !matchesFilter ? 'opacity-30' : ''
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-bold text-[#17172B] flex items-center gap-1.5">
              {isChiller && <Snowflake className="w-3.5 h-3.5 text-cyan-600" />}
              {label}
            </span>
            <span
              className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                isChiller
                  ? 'bg-cyan-100 text-cyan-900'
                  : 'bg-[#F5F2FF] text-[#6565A8] border border-[#D7D5FF]'
              }`}
            >
              Kosong
            </span>
          </div>

          <div className="my-3.5 flex flex-col items-center justify-center text-center gap-1.5">
            <div
              className={`w-10 h-10 rounded-2xl border flex items-center justify-center transition ${
                isChiller
                  ? 'bg-white border-cyan-300 text-cyan-700 group-hover:bg-cyan-700 group-hover:text-white'
                  : 'bg-[#F5F2FF] border-[#D7D5FF] text-[#6565A8] group-hover:bg-[#34346A] group-hover:text-white'
              }`}
            >
              <Plus className="w-5 h-5" />
            </div>
            <p className="text-xs font-medium text-[#6565A8] group-hover:text-[#34346A]">
              {isChiller ? 'Masukkan ke Chiller' : 'Masukkan jenazah baru'}
            </p>
          </div>

          <div className="pt-2 border-t border-[#D7D5FF]/60 flex items-center justify-between text-[11px] text-[#6565A8]">
            <span>{isChiller ? `Suhu ${temp}` : 'Ruang 18°C'}</span>
            <span className="font-semibold text-[#34346A]">Tersedia</span>
          </div>
        </button>
      );
    }

    const cardTone = occupant.infeksius
      ? 'border-rose-400 bg-gradient-to-b from-rose-50/75 to-white'
      : isChiller
        ? 'border-cyan-500 bg-gradient-to-b from-cyan-50/75 to-white'
        : occupant.status === 'siap_pulang' && !paid
          ? 'border-amber-400 bg-gradient-to-b from-amber-50/65 to-white'
          : paid
            ? 'border-emerald-400 bg-gradient-to-b from-emerald-50/55 to-white'
            : 'border-[#A5A5DF] bg-white';

    return (
      <button
        key={slotId}
        onClick={() => onSelectSlot(slotId)}
        className={`group text-left rounded-2xl p-4 border-2 transition-all duration-200 cursor-pointer flex flex-col justify-between min-h-[188px] hover:shadow-lg hover:-translate-y-0.5 ${cardTone} ${
          isSelected ? 'ring-2 ring-[#34346A] shadow-md' : ''
        } ${!matchesFilter ? 'opacity-30' : ''}`}
      >
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-1.5">
            <span className="text-sm font-bold text-[#17172B] flex items-center gap-1.5">
              {isChiller && <Snowflake className="w-3.5 h-3.5 text-cyan-600" />}
              {label}
            </span>
            <span
              className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                occupant.infeksius
                  ? 'bg-rose-100 text-rose-800'
                  : isChiller
                    ? 'bg-cyan-100 text-cyan-900'
                    : 'bg-[#D7D5FF] text-[#17172B]'
              }`}
            >
              {isChiller ? `Terisi · ${temp}` : 'Terisi'}
            </span>
          </div>

          <div>
            <div className="flex items-center gap-1.5 text-sm font-bold text-[#17172B]">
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
                {occupant.status === 'siap_pulang' ? 'Tunggu Kasir' : 'Belum Validasi'}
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
          <span className="font-semibold text-[#34346A] group-hover:underline">Detail →</span>
        </div>
      </button>
    );
  };

  return (
    <div className="space-y-6">
      {/* Section 1: 10 Bed Jenazah */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="text-sm font-bold text-[#17172B]">
            Zona 10 Bed Penyimpanan Jenazah (Bed 01 – Bed 10)
          </h4>
          <span className="text-xs text-[#6565A8]">Klik bed untuk melihat detail atau menerima jenazah</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
          {BED_SLOTS.map((slotId) => renderCard(slotId, false))}
        </div>
      </div>

      {/* Section 2: 4 Unit Chiller Pendingin */}
      <div className="space-y-3 pt-2 border-t border-[#D7D5FF]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-sm font-bold text-cyan-950 flex items-center gap-2">
            <Snowflake className="w-4 h-4 text-cyan-600" />
            Unit Chiller Pendingin Jenazah (CH-01 – CH-04 · Suhu 1.8°C – 2.1°C)
          </h4>
          <span className="text-xs text-cyan-800">
            Untuk penyimpanan berpendingin / menunggu keluarga dari luar kota
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {CHILLER_SLOTS.map((ch) => renderCard(ch.id, true, ch.temp))}
        </div>
      </div>
    </div>
  );
};
