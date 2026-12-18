import React, { useState } from 'react';
import {
  BadgeCheck,
  CheckCircle2,
  ClipboardCheck,
  CreditCard,
  Edit3,
  Lock,
  Printer,
  RotateCcw,
  Save,
  ShieldCheck,
  Snowflake,
  Unlock,
} from 'lucide-react';
import { useMorgue } from '../context/MorgueContext';
import {
  PROCEDURE_CATALOG,
  calculateTotalCost,
  formatRupiah,
  formatSlotLabel,
  getPaymentStatusLabel,
  getSlotTemperature,
  isChillerSlot,
  isPaymentValidated,
} from '../data/seedData';
import { CorpseRecord, PaymentStatus, PrintDocType, ProcedureId } from '../types/morgue';

interface ProceduresBillingViewProps {
  onOpenPrint: (corpse: CorpseRecord, docType: PrintDocType) => void;
}

export const ProceduresBillingView: React.FC<ProceduresBillingViewProps> = ({ onOpenPrint }) => {
  const {
    role,
    corpses,
    toggleProcedure,
    validatePayment,
    procedurePrices,
    chillerPrice,
    updateProcedurePrices,
    resetPricesToDefault,
  } = useMorgue();
  const activeCorpses = corpses.filter((c) => c.status !== 'sudah_pulang');
  const [selectedId, setSelectedId] = useState<string>(
    activeCorpses.find((c) => c.slotId === 'B07')?.id ?? activeCorpses[0]?.id ?? ''
  );
  const [billingNote, setBillingNote] = useState('');
  const [editingPrices, setEditingPrices] = useState(false);
  const [draftPrices, setDraftPrices] = useState<Record<ProcedureId, number>>(procedurePrices);
  const [draftChillerPrice, setDraftChillerPrice] = useState<number>(chillerPrice);

  const selected = activeCorpses.find((c) => c.id === selectedId) ?? activeCorpses[0] ?? null;

  if (!selected) {
    return (
      <div className="rounded-xl bg-white border border-slate-200 p-8 text-center text-sm text-slate-500">
        Saat ini tidak ada jenazah aktif di kamar jenazah.
      </div>
    );
  }

  const totalCost = calculateTotalCost(
    selected.tindakan,
    selected.storageKind,
    procedurePrices,
    chillerPrice
  );
  const paid = isPaymentValidated(selected.kasir.statusPembayaran);
  const isChiller = isChillerSlot(selected.slotId);
  const canEditProc = role === 'petugas' || role === 'kepala';
  const canValidateKasir = role === 'kasir' || role === 'kepala';
  const canEditPrices = role === 'kasir' || role === 'kepala';

  const openPriceEditor = () => {
    setDraftPrices({ ...procedurePrices });
    setDraftChillerPrice(chillerPrice);
    setEditingPrices((v) => !v);
  };

  const handleSavePrices = (e: React.FormEvent) => {
    e.preventDefault();
    updateProcedurePrices(draftPrices, Math.max(0, draftChillerPrice));
    setEditingPrices(false);
  };

  const handleValidate = (status: PaymentStatus) => {
    validatePayment(selected.id, status, billingNote);
    setBillingNote('');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Left Selector */}
      <div className="lg:col-span-4 rounded-xl bg-white border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-4 py-3.5 bg-[#7B75C9] text-white">
          <h2 className="text-sm font-bold">Jenazah Aktif ({activeCorpses.length})</h2>
          <p className="text-[11px] text-[#EAF7ED]">
            Pemulasaraan &amp; validasi kasir
          </p>
        </div>
        <div className="p-3 space-y-2">
          {activeCorpses.map((item) => {
            const isSel = item.id === selected.id;
            const itemPaid = isPaymentValidated(item.kasir.statusPembayaran);
            const cost = calculateTotalCost(
              item.tindakan,
              item.storageKind,
              procedurePrices,
              chillerPrice
            );
            const itemChiller = isChillerSlot(item.slotId);
            return (
              <button
                key={item.id}
                onClick={() => setSelectedId(item.id)}
                className={`w-full text-left p-3.5 rounded-2xl border transition cursor-pointer ${
                  isSel
                    ? 'bg-slate-50 border-[#7B75C9] ring-1 ring-[#7B75C9]/30'
                    : 'bg-white border-slate-200 hover:bg-slate-50/80'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-[11px] font-bold ${
                      itemChiller ? 'bg-cyan-700 text-white' : 'bg-[#7B75C9] text-white'
                    }`}
                  >
                    {itemChiller && <Snowflake className="w-3 h-3" />}
                    {formatSlotLabel(item.slotId)}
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
                <p className="text-sm font-bold text-slate-900 mt-2 truncate">{item.nama}</p>
                <div className="flex items-center justify-between text-xs text-slate-500 mt-1">
                  <span>{item.asalRuangan}</span>
                  <span className="font-bold text-[#2A3B63]">{formatRupiah(cost)}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Right Column */}
      <div className="lg:col-span-8 space-y-5">
        <div className="rounded-xl bg-white border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 bg-slate-50/80 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <ClipboardCheck className="w-4 h-4 text-slate-500" />
                Tindakan Pemulasaraan — {selected.nama} ({formatSlotLabel(selected.slotId)})
              </h3>
              <p className="text-xs text-slate-500">
                Centang tindakan yang dilakukan; biaya pemulasaraan &amp; chiller terhitung otomatis
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {canEditPrices && (
                <button
                  type="button"
                  onClick={openPriceEditor}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-slate-300 bg-white text-[#2A3B63] text-xs font-semibold hover:bg-slate-100 transition cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  {editingPrices ? 'Tutup Edit Harga' : 'Edit Harga'}
                </button>
              )}
              <div className="px-4 py-1.5 rounded-lg bg-[#7B75C9] text-white text-sm font-bold">
                Total: {formatRupiah(totalCost)}
              </div>
            </div>
          </div>

          {editingPrices && canEditPrices && (
            <form
              onSubmit={handleSavePrices}
              className="mx-5 mt-4 rounded-2xl bg-amber-50/70 border border-amber-300 p-4 space-y-3 text-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-bold text-amber-950 flex items-center gap-1.5">
                  <Edit3 className="w-4 h-4 text-amber-700" />
                  Pengaturan Tarif Layanan (Kasir &amp; Kepala Instalasi)
                </p>
                <button
                  type="button"
                  onClick={() => {
                    resetPricesToDefault();
                    setEditingPrices(false);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-amber-300 bg-white text-amber-900 font-semibold hover:bg-amber-100 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  Reset Default
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {PROCEDURE_CATALOG.map((proc) => (
                  <label key={proc.id} className="space-y-1">
                    <span className="font-semibold text-slate-800">{proc.label} (Rp)</span>
                    <input
                      type="number"
                      min={0}
                      step={5000}
                      value={draftPrices[proc.id] ?? proc.price}
                      onChange={(e) =>
                        setDraftPrices((prev) => ({
                          ...prev,
                          [proc.id]: Math.max(0, Number(e.target.value) || 0),
                        }))
                      }
                      className="w-full px-3 py-2 rounded-xl bg-white border border-amber-300 font-semibold text-slate-900"
                    />
                  </label>
                ))}
                <label className="space-y-1">
                  <span className="font-semibold text-slate-800">Fasilitas Chiller Pendingin (Rp)</span>
                  <input
                    type="number"
                    min={0}
                    step={5000}
                    value={draftChillerPrice}
                    onChange={(e) => setDraftChillerPrice(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-amber-300 font-semibold text-slate-900"
                  />
                </label>
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setEditingPrices(false)}
                  className="px-3.5 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 font-semibold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#7B75C9] text-white font-semibold hover:bg-[#2A3B63] cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  Simpan Harga
                </button>
              </div>
            </form>
          )}

          <div className="p-5 space-y-2.5">
            {isChiller && (
              <div className="flex items-center justify-between gap-3 p-3.5 rounded-2xl border border-cyan-300 bg-cyan-50/70">
                <div className="flex items-start gap-3">
                  <Snowflake className="w-4 h-4 mt-0.5 text-cyan-700 shrink-0" />
                  <div>
                    <p className="text-sm font-semibold text-cyan-950">
                      Fasilitas Chiller Pendingin ({getSlotTemperature(selected.slotId)})
                    </p>
                    <p className="text-xs text-cyan-800">
                      Otomatis ditambahkan untuk jenazah di unit pendingin Chiller
                    </p>
                  </div>
                </div>
                <span className="text-sm font-bold text-cyan-900 shrink-0">
                  {formatRupiah(chillerPrice)}
                </span>
              </div>
            )}

            {PROCEDURE_CATALOG.map((proc) => {
              const checked = selected.tindakan[proc.id];
              return (
                <label
                  key={proc.id}
                  className={`flex items-center justify-between gap-3 p-3.5 rounded-2xl border transition ${
                    checked ? 'bg-slate-50 border-slate-300' : 'bg-white border-slate-200'
                  } ${canEditProc ? 'cursor-pointer hover:border-[#7B75C9]' : 'opacity-90'}`}
                >
                  <div className="flex items-start gap-3">
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={!canEditProc}
                      onChange={() => toggleProcedure(selected.id, proc.id)}
                      className="w-4 h-4 mt-0.5 accent-[#7B75C9] cursor-pointer"
                    />
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{proc.label}</p>
                      <p className="text-xs text-slate-500">{proc.description}</p>
                    </div>
                  </div>
                  <span className="text-sm font-bold text-[#2A3B63] shrink-0">
                    {formatRupiah(procedurePrices[proc.id] ?? proc.price)}
                  </span>
                </label>
              );
            })}

            {!canEditProc && (
              <p className="text-xs text-slate-500 pt-1">
                * Mode hanya-baca untuk checklist tindakan (hanya dapat diubah oleh Petugas Kamar
                Jenazah atau Kepala Instalasi).
              </p>
            )}
          </div>
        </div>

        {/* Kunci Validasi Kasir */}
        <div
          className={`rounded-2xl border-2 shadow-sm overflow-hidden ${
            paid ? 'bg-emerald-50/40 border-emerald-400' : 'bg-white border-[#7B75C9]'
          }`}
        >
          <div
            className={`px-5 py-4 flex flex-wrap items-center justify-between gap-2 ${
              paid ? 'bg-emerald-600 text-white' : 'bg-slate-900 text-white'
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
            <span className="px-3 py-1 rounded-lg bg-white/15 text-xs font-bold">
              {getPaymentStatusLabel(selected.kasir.statusPembayaran)}
            </span>
          </div>

          <div className="p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-slate-50 border border-slate-200">
              <div>
                <p className="text-xs text-slate-500">Total Tagihan Pemulasaraan &amp; Fasilitas</p>
                <p className="text-2xl font-bold text-slate-900">{formatRupiah(totalCost)}</p>
              </div>
              {paid ? (
                <div className="text-right text-xs text-emerald-800 space-y-0.5">
                  <p className="font-bold flex items-center justify-end gap-1">
                    <BadgeCheck className="w-4 h-4" />
                    Tervalidasi pada {selected.kasir.waktuValidasi}
                  </p>
                  <p>Kasir: {selected.kasir.namaKasir}</p>
                  {selected.kasir.catatanBilling && (
                    <p className="text-slate-500">{selected.kasir.catatanBilling}</p>
                  )}
                </div>
              ) : (
                <div className="text-xs text-amber-800 font-semibold flex items-center gap-1.5 bg-amber-100 px-3 py-1.5 rounded-lg">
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
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-xs"
                />
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => handleValidate('lunas')}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 transition cursor-pointer"
                  >
                    <CreditCard className="w-4 h-4" />
                    Validasi Lunas
                  </button>
                  <button
                    onClick={() => handleValidate('bpjs_asuransi')}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#7B75C9] text-white text-xs font-semibold hover:bg-[#7B75C9] transition cursor-pointer"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    Validasi Jaminan BPJS / Asuransi
                  </button>
                  <button
                    onClick={() => handleValidate('gratis')}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#7B75C9] text-white text-xs font-semibold hover:bg-[#7B75C9] transition cursor-pointer"
                  >
                    Validasi Gratis (Sosial)
                  </button>
                  {paid && (
                    <button
                      onClick={() => handleValidate('belum_bayar')}
                      className="ml-auto px-3.5 py-2 rounded-lg border border-rose-300 text-rose-700 text-xs font-medium hover:bg-rose-50 cursor-pointer"
                    >
                      Batalkan Validasi
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                Hak akses terbatas: tombol validasi pembayaran hanya tersedia saat login menggunakan
                akun <strong>Kasir (Billing)</strong> atau <strong>Kepala Instalasi</strong>.
              </div>
            )}

            <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center justify-end gap-2">
              <button
                onClick={() => onOpenPrint(selected, 'surat_kematian')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 bg-white text-[#2A3B63] text-xs font-semibold hover:bg-slate-100 transition cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                Pratinjau Surat Kematian
              </button>
              <button
                disabled={!paid}
                onClick={() => onOpenPrint(selected, 'surat_jalan')}
                className={`inline-flex items-center gap-1.5 px-5 py-2 rounded-lg text-xs font-semibold transition ${
                  paid
                    ? 'bg-[#7B75C9] text-white hover:bg-slate-900 cursor-pointer'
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
