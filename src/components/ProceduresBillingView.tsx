import React, { useState } from 'react';
import {
  BadgeCheck,
  CheckCircle2,
  ClipboardCheck,
  CreditCard,
  Lock,
  Printer,
  ShieldCheck,
  Unlock,
} from 'lucide-react';
import { useMorgue } from '../context/MorgueContext';
import {
  PROCEDURE_CATALOG,
  calculateTotalCost,
  formatRupiah,
  getPaymentStatusLabel,
  isPaymentValidated,
} from '../data/seedData';
import { CorpseRecord, PaymentStatus, PrintDocType } from '../types/morgue';

interface ProceduresBillingViewProps {
  onOpenPrint: (corpse: CorpseRecord, docType: PrintDocType) => void;
}

export const ProceduresBillingView: React.FC<ProceduresBillingViewProps> = ({ onOpenPrint }) => {
  const { role, setRole, corpses, toggleProcedure, validatePayment } = useMorgue();
  const activeCorpses = corpses.filter((c) => c.status !== 'sudah_pulang');
  const [selectedId, setSelectedId] = useState<string>(
    activeCorpses.find((c) => c.bedId === 7)?.id ?? activeCorpses[0]?.id ?? ''
  );
  const [billingNote, setBillingNote] = useState('');

  const selected =
    activeCorpses.find((c) => c.id === selectedId) ?? activeCorpses[0] ?? null;

  if (!selected) {
    return (
      <div className="rounded-2xl bg-white border border-[#A5A5DF] p-8 text-center text-sm text-[#6565A8]">
        Saat ini tidak ada jenazah aktif di kamar jenazah.
      </div>
    );
  }

  const totalCost = calculateTotalCost(selected.tindakan);
  const paid = isPaymentValidated(selected.kasir.statusPembayaran);
  const canEditProc = role === 'petugas' || role === 'kepala' || role === 'admin';
  const canValidateKasir = role === 'kasir' || role === 'kepala';

  const handleValidate = (status: PaymentStatus) => {
    validatePayment(selected.id, status, billingNote);
    setBillingNote('');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Left Selector: Active Corpses in Mortuary */}
      <div className="lg:col-span-4 rounded-2xl bg-white border border-[#A5A5DF]/70 shadow-sm overflow-hidden">
        <div className="px-4 py-3.5 bg-[#34346A] text-white">
          <h2 className="text-sm font-bold">Daftar Jenazah Aktif ({activeCorpses.length})</h2>
          <p className="text-[11px] text-[#D7D5FF]">
            Pilih jenazah untuk kelola pemulasaraan & validasi kasir
          </p>
        </div>
        <div className="p-3 space-y-2">
          {activeCorpses.map((item) => {
            const isSel = item.id === selected.id;
            const itemPaid = isPaymentValidated(item.kasir.statusPembayaran);
            const cost = calculateTotalCost(item.tindakan);
            return (
              <button
                key={item.id}
                onClick={() => setSelectedId(item.id)}
                className={`w-full text-left p-3.5 rounded-2xl border transition cursor-pointer ${
                  isSel
                    ? 'bg-[#F5F2FF] border-[#34346A] ring-1 ring-[#6565A8]'
                    : 'bg-white border-[#D7D5FF] hover:bg-[#FAF9FF]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#34346A] text-white">
                    Bed {String(item.bedId).padStart(2, '0')}
                  </span>
                  {itemPaid ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Validasi OK
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700">
                      <Lock className="w-3 h-3" />
                      Tunggu Kasir
                    </span>
                  )}
                </div>
                <p className="text-sm font-bold text-[#17172B] mt-2 truncate">{item.nama}</p>
                <div className="flex items-center justify-between text-xs text-[#6565A8] mt-1">
                  <span>{item.asalRuangan}</span>
                  <span className="font-bold text-[#34346A]">{formatRupiah(cost)}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Right Column: Pemulasaraan Checklist + Kasir Validation Gate */}
      <div className="lg:col-span-8 space-y-5">
        {/* Card 1: Checklist Tindakan Pemulasaraan */}
        <div className="rounded-2xl bg-white border border-[#A5A5DF]/70 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-[#D7D5FF] bg-[#FAF9FF] flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-[#17172B] flex items-center gap-2">
                <ClipboardCheck className="w-4 h-4 text-[#6565A8]" />
                Tindakan Pemulasaraan — {selected.nama} (Bed{' '}
                {String(selected.bedId).padStart(2, '0')})
              </h3>
              <p className="text-xs text-[#6565A8]">
                Centang tindakan yang dilakukan; total biaya terhitung otomatis
              </p>
            </div>
            <div className="px-4 py-1.5 rounded-full bg-[#34346A] text-white text-sm font-bold">
              Total: {formatRupiah(totalCost)}
            </div>
          </div>

          <div className="p-5 space-y-2.5">
            {PROCEDURE_CATALOG.map((proc) => {
              const checked = selected.tindakan[proc.id];
              return (
                <label
                  key={proc.id}
                  className={`flex items-center justify-between gap-3 p-3.5 rounded-2xl border transition ${
                    checked
                      ? 'bg-[#F5F2FF] border-[#6565A8]'
                      : 'bg-white border-[#D7D5FF]'
                  } ${canEditProc ? 'cursor-pointer hover:border-[#34346A]' : 'opacity-90'}`}
                >
                  <div className="flex items-start gap-3">
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={!canEditProc}
                      onChange={() => toggleProcedure(selected.id, proc.id)}
                      className="w-4 h-4 mt-0.5 accent-[#34346A] cursor-pointer"
                    />
                    <div>
                      <p className="text-sm font-semibold text-[#17172B]">{proc.label}</p>
                      <p className="text-xs text-[#6565A8]">{proc.description}</p>
                    </div>
                  </div>
                  <span className="text-sm font-bold text-[#34346A] shrink-0">
                    {formatRupiah(proc.price)}
                  </span>
                </label>
              );
            })}

            {!canEditProc && (
              <p className="text-xs text-[#6565A8] pt-1">
                * Mode hanya-baca untuk checklist tindakan. Pindah ke role{' '}
                <strong>Petugas Kamar Jenazah</strong> untuk mengubah tindakan.
              </p>
            )}
          </div>
        </div>

        {/* Card 2: Kunci Validasi Pembayaran Kasir */}
        <div
          className={`rounded-2xl border-2 shadow-sm overflow-hidden ${
            paid ? 'bg-emerald-50/40 border-emerald-400' : 'bg-white border-[#34346A]'
          }`}
        >
          <div
            className={`px-5 py-4 flex flex-wrap items-center justify-between gap-2 ${
              paid ? 'bg-emerald-600 text-white' : 'bg-[#17172B] text-white'
            }`}
          >
            <div className="flex items-center gap-2.5">
              {paid ? <Unlock className="w-5 h-5" /> : <Lock className="w-5 h-5 text-amber-300" />}
              <div>
                <h3 className="text-base font-bold">
                  Validasi Pembayaran Kasir (Kunci Cetak Surat Jalan)
                </h3>
                <p className="text-xs text-white/80">
                  {paid
                    ? 'Pembayaran telah divalidasi — Surat Jalan Jenazah sudah terbuka untuk dicetak.'
                    : 'Surat Jalan Jenazah TERKUNCI sampai Kasir menekan tombol Validasi Lunas / Jaminan.'}
                </p>
              </div>
            </div>
            <span className="px-3 py-1 rounded-full bg-white/15 text-xs font-bold">
              {getPaymentStatusLabel(selected.kasir.statusPembayaran)}
            </span>
          </div>

          <div className="p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-[#F5F2FF] border border-[#D7D5FF]">
              <div>
                <p className="text-xs text-[#6565A8]">Total Tagihan Pemulasaraan & Fasilitas</p>
                <p className="text-2xl font-bold text-[#17172B]">{formatRupiah(totalCost)}</p>
              </div>
              {paid ? (
                <div className="text-right text-xs text-emerald-800 space-y-0.5">
                  <p className="font-bold flex items-center justify-end gap-1">
                    <BadgeCheck className="w-4 h-4" />
                    Tervalidasi pada {selected.kasir.waktuValidasi}
                  </p>
                  <p>Kasir: {selected.kasir.namaKasir}</p>
                  {selected.kasir.catatanBilling && (
                    <p className="text-[#6565A8]">{selected.kasir.catatanBilling}</p>
                  )}
                </div>
              ) : (
                <div className="text-xs text-amber-800 font-semibold flex items-center gap-1.5 bg-amber-100 px-3 py-1.5 rounded-full">
                  <Lock className="w-3.5 h-3.5" />
                  Surat Jalan Masih Terkunci
                </div>
              )}
            </div>

            {canValidateKasir ? (
              <div className="space-y-3">
                <input
                  value={billingNote}
                  onChange={(e) => setBillingNote(e.target.value)}
                  placeholder="Catatan Kasir (mis. No. Kwitansi / No. SEP BPJS / Keterangan Bebas Biaya)..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#A5A5DF] text-xs focus:outline-none focus:border-[#34346A]"
                />
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => handleValidate('lunas')}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 transition cursor-pointer"
                  >
                    <CreditCard className="w-4 h-4" />
                    Validasi Lunas
                  </button>
                  <button
                    onClick={() => handleValidate('bpjs_asuransi')}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#34346A] text-white text-xs font-semibold hover:bg-[#6565A8] transition cursor-pointer"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    Validasi Jaminan BPJS / Asuransi
                  </button>
                  <button
                    onClick={() => handleValidate('gratis')}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#6565A8] text-white text-xs font-semibold hover:bg-[#34346A] transition cursor-pointer"
                  >
                    Validasi Gratis (Sosial)
                  </button>
                  {paid && (
                    <button
                      onClick={() => handleValidate('belum_bayar')}
                      className="ml-auto px-3.5 py-2 rounded-full border border-rose-300 text-rose-700 text-xs font-medium hover:bg-rose-50 cursor-pointer"
                    >
                      Batalkan Validasi
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                <span>
                  Tombol validasi pembayaran hanya dapat ditekan oleh role{' '}
                  <strong>Kasir (Billing)</strong>.
                </span>
                <button
                  onClick={() => setRole('kasir')}
                  className="px-3.5 py-1.5 rounded-full bg-[#34346A] text-white font-semibold hover:bg-[#6565A8] transition cursor-pointer"
                >
                  Pindah ke Role Kasir (1-Klik)
                </button>
              </div>
            )}

            {/* Instant Print Surat Jalan Button */}
            <div className="pt-3 border-t border-[#D7D5FF] flex flex-wrap items-center justify-end gap-2">
              <button
                onClick={() => onOpenPrint(selected, 'surat_kematian')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#6565A8] bg-white text-[#34346A] text-xs font-semibold hover:bg-[#D7D5FF]/50 transition cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                Pratinjau Surat Kematian
              </button>
              <button
                disabled={!paid}
                onClick={() => onOpenPrint(selected, 'surat_jalan')}
                className={`inline-flex items-center gap-1.5 px-5 py-2 rounded-full text-xs font-semibold transition ${
                  paid
                    ? 'bg-[#34346A] text-white hover:bg-[#17172B] cursor-pointer'
                    : 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
                }`}
              >
                {paid ? <Printer className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                Cetak Surat Jalan Jenazah
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
