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
  bedSlots?: string[];
  chillerSlots?: { id: string; label: string; temp: string }[];
}

export const BedGrid2D: React.FC<BedGrid2DProps> = ({
  corpses,
  selectedSlotId,
  filterStatus,
  onSelectSlot,
  bedSlots = BED_SLOTS,
  chillerSlots = CHILLER_SLOTS,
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
          className={`motion-card group text-left rounded-2xl p-4 border-2 border-dashed cursor-pointer flex flex-col justify-between min-h-[188px] ${
            isChiller
              ? 'bg-cyan-50/40 border-cyan-400 hover:border-cyan-600 hover:bg-cyan-50'
              : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50/80'
          } ${
            isSelected
              ? 'ring-2 ring-[#7B75C9] shadow-md'
              : filterStatus !== 'all' && matchesFilter
                ? 'ring-2 ring-[#7B75C9]/45 shadow-sm'
                : 'hover:shadow-md'
          } ${!matchesFilter ? 'opacity-30' : ''}`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
              {isChiller && <Snowflake className="w-3.5 h-3.5 text-cyan-600" />}
              {label}
            </span>
            <span
              className={`px-2.5 py-0.5 rounded-lg text-[11px] font-semibold ${
                isChiller
                  ? 'bg-cyan-100 text-cyan-900'
                  : 'bg-slate-50 text-slate-500 border border-slate-200'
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
                  : 'bg-slate-50 border-slate-200 text-slate-500 group-hover:bg-[#7B75C9] group-hover:text-white'
              }`}
            >
              <Plus className="w-5 h-5" />
            </div>
            <p className="text-xs font-medium text-slate-500 group-hover:text-[#2A3B63]">
              {isChiller ? 'Masukkan ke Chiller' : 'Masukkan jenazah baru'}
            </p>
          </div>

          <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-[11px] text-slate-500">
            <span>{isChiller ? `Suhu ${temp}` : 'Ruang 18°C'}</span>
            <span className="font-semibold text-[#2A3B63]">Tersedia</span>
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
            : 'border-slate-200 bg-white';

    return (
      <button
        key={slotId}
        onClick={() => onSelectSlot(slotId)}
        className={`motion-card group text-left rounded-2xl p-4 border-2 cursor-pointer flex flex-col justify-between min-h-[188px] hover:shadow-lg ${cardTone} ${
          isSelected
            ? 'ring-2 ring-[#7B75C9] shadow-md'
            : filterStatus !== 'all' && matchesFilter
              ? 'ring-2 ring-[#7B75C9]/45 shadow-sm'
              : ''
        } ${!matchesFilter ? 'opacity-30' : ''}`}
      >
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-1.5">
            <span className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
              {isChiller && <Snowflake className="w-3.5 h-3.5 text-cyan-600" />}
              {label}
            </span>
            <span
              className={`px-2.5 py-0.5 rounded-lg text-[11px] font-semibold ${
                occupant.infeksius
                  ? 'bg-rose-100 text-rose-800'
                  : isChiller
                    ? 'bg-cyan-100 text-cyan-900'
                    : 'bg-[#E0FAFF] text-slate-900'
              }`}
            >
              {isChiller ? `Terisi · ${temp}` : 'Terisi'}
            </span>
          </div>

          <div>
            <div className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
              <User className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              <span className="truncate">{occupant.nama}</span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5 truncate">
              {occupant.asalRuangan} · {occupant.umur} th
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {occupant.infeksius && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] font-semibold bg-rose-600 text-white">
                <AlertTriangle className="w-3 h-3" />
                Menular
              </span>
            )}
            {!paid ? (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] font-semibold bg-amber-100 text-amber-800">
                <Lock className="w-3 h-3" />
                {occupant.status === 'siap_pulang' ? 'Tunggu Kasir' : 'Belum Validasi'}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] font-semibold bg-emerald-100 text-emerald-800">
                <CheckCircle2 className="w-3 h-3" />
                Kasir Valid
              </span>
            )}
          </div>
        </div>

        <div className="pt-2.5 mt-3 border-t border-slate-200 flex items-center justify-between text-[11px] text-slate-500">
          <span className="inline-flex items-center gap-1">
            <Clock className="w-3 h-3" />
            Masuk {occupant.jamMasuk}
          </span>
          <span className="font-semibold text-[#2A3B63] group-hover:underline">Detail →</span>
        </div>
      </button>
    );
  };

  return (
    <div className="space-y-6">
      {/* Section 1: 10 Bed Jenazah */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="text-sm font-bold text-slate-900">
            Zona {bedSlots.length} Bed Penyimpanan Jenazah
          </h4>
          <span className="text-xs text-slate-500">Klik bed untuk melihat detail atau menerima jenazah</span>
        </div>
        {bedSlots.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-4 text-xs text-slate-500 text-center">
            Belum ada Bed di ruangan ini. Klik <span className="font-semibold text-slate-700">+ Tambah Bed</span> di atas untuk menambahkan.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5 animate-stagger">
            {bedSlots.map((slotId) => renderCard(slotId, false))}
          </div>
        )}
      </div>

      {/* Section 2: Unit Chiller Pendingin */}
      <div className="space-y-3 pt-2 border-t border-slate-200">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-sm font-bold text-cyan-950 flex items-center gap-2">
            <Snowflake className="w-4 h-4 text-cyan-600" />
            Unit Chiller Pendingin Jenazah ({chillerSlots.length} Unit · Suhu 1.8°C – 2.1°C)
          </h4>
          <span className="text-xs text-cyan-800">
            Untuk penyimpanan berpendingin / menunggu keluarga dari luar kota
          </span>
        </div>
        {chillerSlots.length === 0 ? (
          <div className="rounded-xl border border-dashed border-cyan-300 bg-cyan-50/50 p-4 text-xs text-cyan-800 text-center">
            Belum ada Chiller di ruangan ini. Klik <span className="font-semibold">+ Tambah Chiller</span> di atas untuk menambahkan.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 animate-stagger">
            {chillerSlots.map((ch) => renderCard(ch.id, true, ch.temp))}
          </div>
        )}
      </div>
    </div>
  );
};
