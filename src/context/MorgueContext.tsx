import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  ActivityLog,
  AdminVerification,
  CorpseRecord,
  DoctorAssessment,
  NavTab,
  OriginUnit,
  PaymentStatus,
  ProcedureId,
  RoleId,
  TransferOrder,
} from '../types/morgue';
import {
  INITIAL_CORPSES,
  INITIAL_LOGS,
  INITIAL_ORDERS,
  ROLES,
  TOTAL_BEDS,
  getPaymentStatusLabel,
  isPaymentValidated,
} from '../data/seedData';

const STORAGE_KEY = 'simrs_kamar_jenazah_state_v1';

interface StoredState {
  corpses: CorpseRecord[];
  orders: TransferOrder[];
  logs: ActivityLog[];
}

export interface AdmitCorpsePayload {
  bedId: number;
  nama: string;
  noRm: string;
  nik: string;
  umur: number;
  jenisKelamin: 'Laki-laki' | 'Perempuan';
  agama: string;
  alamat: string;
  asalRuangan: OriginUnit;
  detailRuangan: string;
  jamMeninggal: string;
  infeksius: boolean;
  catatanInfeksius?: string;
  barangBawaan: string;
  fromOrderId?: string;
}

export interface CreateOrderPayload {
  namaPasien: string;
  noRm: string;
  umur: number;
  jenisKelamin: 'Laki-laki' | 'Perempuan';
  asalRuangan: Exclude<OriginUnit, 'Kiriman Luar RS'>;
  detailRuangan: string;
  jamMeninggal: string;
  infeksius: boolean;
  catatanInfeksius?: string;
  barangBawaan: string;
  pengirimPerawat: string;
}

interface ToastMessage {
  id: number;
  text: string;
  tone: 'info' | 'success' | 'warning';
}

interface MorgueContextValue {
  role: RoleId;
  setRole: (role: RoleId) => void;
  activeTab: NavTab;
  setActiveTab: (tab: NavTab) => void;
  corpses: CorpseRecord[];
  orders: TransferOrder[];
  logs: ActivityLog[];
  toast: ToastMessage | null;
  notify: (text: string, tone?: ToastMessage['tone']) => void;
  getBedOccupant: (bedId: number) => CorpseRecord | undefined;
  emptyBedIds: number[];
  admitCorpse: (payload: AdmitCorpsePayload) => CorpseRecord | null;
  moveBed: (corpseId: string, targetBedId: number) => boolean;
  toggleProcedure: (corpseId: string, procId: ProcedureId) => void;
  updateDoctorAssessment: (corpseId: string, patch: Partial<DoctorAssessment>) => void;
  updateAdminVerification: (corpseId: string, patch: Partial<AdminVerification>) => void;
  validatePayment: (corpseId: string, status: PaymentStatus, catatan?: string) => void;
  completeHandover: (corpseId: string, catatan?: string) => boolean;
  supervisorEditCorpse: (
    corpseId: string,
    patch: Partial<
      Pick<
        CorpseRecord,
        | 'nama'
        | 'noRm'
        | 'nik'
        | 'umur'
        | 'jenisKelamin'
        | 'agama'
        | 'alamat'
        | 'asalRuangan'
        | 'detailRuangan'
        | 'jamMeninggal'
        | 'infeksius'
        | 'catatanInfeksius'
        | 'barangBawaan'
      >
    >
  ) => void;
  createTransferOrder: (payload: CreateOrderPayload) => void;
  resetDemoData: () => void;
}

const MorgueContext = createContext<MorgueContextValue | null>(null);

function nowTimeWib(): string {
  const d = new Date();
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

function todayIndonesian(): string {
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date());
}

function loadInitialState(): StoredState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as StoredState;
      if (Array.isArray(parsed.corpses) && Array.isArray(parsed.orders)) {
        return parsed;
      }
    }
  } catch {
    // ignore storage errors
  }
  return {
    corpses: INITIAL_CORPSES,
    orders: INITIAL_ORDERS,
    logs: INITIAL_LOGS,
  };
}

export const MorgueProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const initial = useMemo(() => loadInitialState(), []);
  const [role, setRoleState] = useState<RoleId>('petugas');
  const [activeTab, setActiveTab] = useState<NavTab>('peta');
  const [corpses, setCorpses] = useState<CorpseRecord[]>(initial.corpses);
  const [orders, setOrders] = useState<TransferOrder[]>(initial.orders);
  const [logs, setLogs] = useState<ActivityLog[]>(initial.logs);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ corpses, orders, logs }));
    } catch {
      // ignore storage quota errors
    }
  }, [corpses, orders, logs]);

  const notify = (text: string, tone: ToastMessage['tone'] = 'info') => {
    const id = Date.now();
    setToast({ id, text, tone });
    window.setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 3600);
  };

  const pushLog = (pesan: string, actorOverride?: string, roleOverride?: RoleId) => {
    const currentRole = roleOverride ?? role;
    const roleMeta = ROLES.find((r) => r.id === currentRole);
    const entry: ActivityLog = {
      id: `LOG-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      waktu: `${nowTimeWib()} WIB`,
      role: currentRole,
      actor: actorOverride ?? roleMeta?.label ?? 'Petugas',
      pesan,
    };
    setLogs((prev) => [entry, ...prev].slice(0, 40));
  };

  const setRole = (nextRole: RoleId) => {
    setRoleState(nextRole);
    const meta = ROLES.find((r) => r.id === nextRole);
    if (meta) {
      notify(`Beralih ke tampilan ${meta.label}`, 'info');
    }
  };

  const getBedOccupant = (bedId: number) =>
    corpses.find((c) => c.bedId === bedId && c.status !== 'sudah_pulang');

  const emptyBedIds = useMemo(() => {
    const occupied = new Set(
      corpses.filter((c) => c.bedId !== null && c.status !== 'sudah_pulang').map((c) => c.bedId as number)
    );
    const result: number[] = [];
    for (let i = 1; i <= TOTAL_BEDS; i++) {
      if (!occupied.has(i)) result.push(i);
    }
    return result;
  }, [corpses]);

  const admitCorpse = (payload: AdmitCorpsePayload): CorpseRecord | null => {
    if (getBedOccupant(payload.bedId)) {
      notify(`Bed ${String(payload.bedId).padStart(2, '0')} sudah terisi. Pilih bed lain.`, 'warning');
      return null;
    }
    const seq = String(Math.floor(210 + Math.random() * 780));
    const record: CorpseRecord = {
      id: `JNZ-${Date.now().toString().slice(-4)}`,
      bedId: payload.bedId,
      status: 'di_kamar',
      nama: payload.nama.trim(),
      noRm: payload.noRm.trim() || `RM-2026-04${seq}`,
      nik: payload.nik.trim() || '-',
      umur: payload.umur || 0,
      jenisKelamin: payload.jenisKelamin,
      agama: payload.agama || 'Islam',
      alamat: payload.alamat.trim() || '-',
      asalRuangan: payload.asalRuangan,
      detailRuangan: payload.detailRuangan.trim() || payload.asalRuangan,
      tanggalMeninggal: todayIndonesian(),
      jamMeninggal: payload.jamMeninggal || nowTimeWib(),
      jamMasuk: nowTimeWib(),
      infeksius: payload.infeksius,
      catatanInfeksius: payload.infeksius
        ? payload.catatanInfeksius?.trim() || 'Wajib protokol APD lengkap & pengemasan khusus penyakit menular.'
        : undefined,
      barangBawaan: payload.barangBawaan.trim() || 'Tidak ada barang bawaan berharga',
      tindakan: {
        memandikan: false,
        mengkafani: false,
        formalin: false,
        peti: payload.infeksius,
        ambulans: false,
      },
      dokter: {
        namaDokter: 'Belum diisi Dokter',
        penyebabKematian: '',
        catatanVisum: '',
        disetujui: false,
        nomorSuratKematian: `SKK/2026/XII/0${seq}`,
      },
      admin: {
        namaKeluarga: '',
        hubunganKeluarga: '',
        noKtpKeluarga: '',
        noHpKeluarga: '',
        ktpKkTerverifikasi: false,
        jadwalAmbulans: 'Belum dijadwalkan',
        tujuanPemakaman: '',
        nomorSuratJalan: `SJ/KMJ/2026/XII/0${seq}`,
      },
      kasir: {
        statusPembayaran: 'belum_bayar',
      },
      serahTerima: {
        sudahDiserahkan: false,
      },
    };

    setCorpses((prev) => [record, ...prev]);

    if (payload.fromOrderId) {
      setOrders((prev) =>
        prev.map((ord) =>
          ord.id === payload.fromOrderId
            ? { ...ord, status: 'diterima_di_bed', assignedBedId: payload.bedId }
            : ord
        )
      );
    }

    const bedLabel = `Bed ${String(payload.bedId).padStart(2, '0')}`;
    pushLog(`Menerima jenazah ${record.nama} (${record.asalRuangan}) dan ditempatkan di ${bedLabel}.`);
    notify(`${record.nama} berhasil ditempatkan di ${bedLabel}.`, 'success');
    return record;
  };

  const moveBed = (corpseId: string, targetBedId: number): boolean => {
    if (getBedOccupant(targetBedId)) {
      notify(`Bed ${String(targetBedId).padStart(2, '0')} sudah terisi.`, 'warning');
      return false;
    }
    const target = corpses.find((c) => c.id === corpseId);
    if (!target) return false;
    const oldBed = target.bedId ? `Bed ${String(target.bedId).padStart(2, '0')}` : '-';
    const newBed = `Bed ${String(targetBedId).padStart(2, '0')}`;

    setCorpses((prev) => prev.map((c) => (c.id === corpseId ? { ...c, bedId: targetBedId } : c)));
    pushLog(`Memindahkan jenazah ${target.nama} dari ${oldBed} ke ${newBed}.`);
    notify(`${target.nama} dipindahkan ke ${newBed}.`, 'success');
    return true;
  };

  const toggleProcedure = (corpseId: string, procId: ProcedureId) => {
    setCorpses((prev) =>
      prev.map((c) => {
        if (c.id !== corpseId) return c;
        const nextVal = !c.tindakan[procId];
        return {
          ...c,
          tindakan: {
            ...c.tindakan,
            [procId]: nextVal,
          },
        };
      })
    );
  };

  const updateDoctorAssessment = (corpseId: string, patch: Partial<DoctorAssessment>) => {
    const target = corpses.find((c) => c.id === corpseId);
    setCorpses((prev) =>
      prev.map((c) => {
        if (c.id !== corpseId) return c;
        const approved = patch.disetujui ?? c.dokter.disetujui;
        return {
          ...c,
          dokter: {
            ...c.dokter,
            ...patch,
            waktuPersetujuan: approved ? c.dokter.waktuPersetujuan || `${nowTimeWib()} WIB` : undefined,
          },
        };
      })
    );
    if (target) {
      pushLog(
        patch.disetujui
          ? `Menyetujui Surat Keterangan Kematian untuk ${target.nama}.`
          : `Memperbarui catatan medis / pemeriksaan luar untuk ${target.nama}.`
      );
      notify(
        patch.disetujui
          ? `Surat Keterangan Kematian ${target.nama} disetujui.`
          : `Data medis ${target.nama} berhasil disimpan.`,
        'success'
      );
    }
  };

  const updateAdminVerification = (corpseId: string, patch: Partial<AdminVerification>) => {
    const target = corpses.find((c) => c.id === corpseId);
    setCorpses((prev) =>
      prev.map((c) => (c.id === corpseId ? { ...c, admin: { ...c.admin, ...patch } } : c))
    );
    if (target) {
      pushLog(`Memperbarui verifikasi keluarga & jadwal ambulans untuk ${target.nama}.`);
      notify(`Data administrasi keluarga ${target.nama} diperbarui.`, 'success');
    }
  };

  const validatePayment = (corpseId: string, status: PaymentStatus, catatan?: string) => {
    const target = corpses.find((c) => c.id === corpseId);
    const validated = isPaymentValidated(status);
    setCorpses((prev) =>
      prev.map((c) => {
        if (c.id !== corpseId) return c;
        return {
          ...c,
          status: validated && c.status === 'di_kamar' ? 'siap_pulang' : c.status,
          kasir: {
            statusPembayaran: status,
            waktuValidasi: validated ? `${nowTimeWib()} WIB` : undefined,
            namaKasir: validated ? 'Petugas Kasir Aktif' : undefined,
            catatanBilling: catatan?.trim() || c.kasir.catatanBilling,
          },
        };
      })
    );
    if (target) {
      pushLog(`Validasi Kasir: ${target.nama} berstatus "${getPaymentStatusLabel(status)}".`);
      notify(
        validated
          ? `Validasi Kasir berhasil! Surat Jalan ${target.nama} kini dapat dicetak.`
          : `Status pembayaran ${target.nama} dikembalikan ke belum validasi.`,
        validated ? 'success' : 'warning'
      );
    }
  };

  const completeHandover = (corpseId: string, catatan?: string): boolean => {
    const target = corpses.find((c) => c.id === corpseId);
    if (!target) return false;
    if (!isPaymentValidated(target.kasir.statusPembayaran)) {
      notify('Serah terima & Surat Jalan terkunci! Menunggu validasi pembayaran dari Kasir.', 'warning');
      return false;
    }
    const bedLabel = target.bedId ? `Bed ${String(target.bedId).padStart(2, '0')}` : '-';
    setCorpses((prev) =>
      prev.map((c) =>
        c.id === corpseId
          ? {
              ...c,
              bedId: null,
              status: 'sudah_pulang',
              serahTerima: {
                sudahDiserahkan: true,
                waktuSerahTerima: `${nowTimeWib()} WIB`,
                petugasPenyerah: ROLES.find((r) => r.id === role)?.label || 'Petugas Kamar Jenazah',
                catatanSerahTerima: catatan?.trim() || 'Jenazah dan barang bawaan telah diterima keluarga dengan lengkap.',
              },
            }
          : c
      )
    );
    pushLog(`Serah terima pulang selesai untuk ${target.nama}. ${bedLabel} kini Kosong / Tersedia.`);
    notify(`Serah terima ${target.nama} selesai. ${bedLabel} kembali kosong.`, 'success');
    return true;
  };

  const supervisorEditCorpse: MorgueContextValue['supervisorEditCorpse'] = (corpseId, patch) => {
    const target = corpses.find((c) => c.id === corpseId);
    setCorpses((prev) => prev.map((c) => (c.id === corpseId ? { ...c, ...patch } : c)));
    if (target) {
      pushLog(`Kepala Instalasi mengoreksi data input untuk ${patch.nama ?? target.nama}.`);
      notify(`Koreksi data ${patch.nama ?? target.nama} berhasil disimpan.`, 'success');
    }
  };

  const createTransferOrder = (payload: CreateOrderPayload) => {
    const newOrder: TransferOrder = {
      id: `ORD-${Math.floor(102 + Math.random() * 890)}`,
      ...payload,
      waktuOrder: `${nowTimeWib()} WIB`,
      status: 'menunggu_jemput',
    };
    setOrders((prev) => [newOrder, ...prev]);
    pushLog(
      `Order pemindahan jenazah ${payload.namaPasien} dari ${payload.asalRuangan} (${payload.detailRuangan}).`,
      payload.pengirimPerawat || 'Perawat Ruangan',
      'perawat'
    );
    notify(`Order pemindahan ${payload.namaPasien} terkirim ke Kamar Jenazah.`, 'success');
  };

  const resetDemoData = () => {
    setCorpses(INITIAL_CORPSES);
    setOrders(INITIAL_ORDERS);
    setLogs(INITIAL_LOGS);
    localStorage.removeItem(STORAGE_KEY);
    notify('Data contoh (4 Bed Terisi, 6 Bed Kosong) telah dikembalikan ke awal.', 'info');
  };

  return (
    <MorgueContext.Provider
      value={{
        role,
        setRole,
        activeTab,
        setActiveTab,
        corpses,
        orders,
        logs,
        toast,
        notify,
        getBedOccupant,
        emptyBedIds,
        admitCorpse,
        moveBed,
        toggleProcedure,
        updateDoctorAssessment,
        updateAdminVerification,
        validatePayment,
        completeHandover,
        supervisorEditCorpse,
        createTransferOrder,
        resetDemoData,
      }}
    >
      {children}
    </MorgueContext.Provider>
  );
};

export function useMorgue() {
  const ctx = useContext(MorgueContext);
  if (!ctx) throw new Error('useMorgue harus digunakan di dalam MorgueProvider');
  return ctx;
}
