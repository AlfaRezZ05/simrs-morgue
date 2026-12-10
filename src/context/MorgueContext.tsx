import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  ActivityLog,
  AdminVerification,
  AuthUser,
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
  BED_SLOTS,
  CHILLER_SLOTS,
  INITIAL_CORPSES,
  INITIAL_LOGS,
  INITIAL_ORDERS,
  ROLES,
  formatSlotLabel,
  getPaymentStatusLabel,
  getSlotKind,
  isPaymentValidated,
} from '../data/seedData';
import { verifyRoleCredentials } from '../data/authAccounts';

const STORAGE_KEY = 'simrs_famindrea_kmj_state_v2';
const AUTH_SESSION_KEY = 'simrs_famindrea_kmj_session_v2';

interface StoredState {
  corpses: CorpseRecord[];
  orders: TransferOrder[];
  logs: ActivityLog[];
}

export interface AdmitCorpsePayload {
  slotId: string;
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
  currentUser: AuthUser | null;
  role: RoleId;
  activeTab: NavTab;
  setActiveTab: (tab: NavTab) => void;
  login: (
    selectedRole: RoleId,
    username: string,
    password: string
  ) => Promise<{ ok: true } | { ok: false; error: string }>;
  logout: () => void;
  corpses: CorpseRecord[];
  orders: TransferOrder[];
  logs: ActivityLog[];
  toast: ToastMessage | null;
  notify: (text: string, tone?: ToastMessage['tone']) => void;
  getSlotOccupant: (slotId: string) => CorpseRecord | undefined;
  emptyBedSlots: string[];
  emptyChillerSlots: string[];
  allEmptySlots: string[];
  admitCorpse: (payload: AdmitCorpsePayload) => CorpseRecord | null;
  moveSlot: (corpseId: string, targetSlotId: string) => boolean;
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

function loadSessionUser(): AuthUser | null {
  try {
    const raw = sessionStorage.getItem(AUTH_SESSION_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AuthUser;
      if (parsed?.username && parsed?.role) return parsed;
    }
  } catch {
    // ignore
  }
  return null;
}

export const MorgueProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const initial = useMemo(() => loadInitialState(), []);
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(() => loadSessionUser());
  const role: RoleId = currentUser?.role ?? 'petugas';
  const [activeTab, setActiveTabState] = useState<NavTab>('dashboard');
  const [corpses, setCorpses] = useState<CorpseRecord[]>(initial.corpses);
  const [orders, setOrders] = useState<TransferOrder[]>(initial.orders);
  const [logs, setLogs] = useState<ActivityLog[]>(initial.logs);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ corpses, orders, logs }));
    } catch {
      // ignore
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
    const entry: ActivityLog = {
      id: `LOG-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      waktu: `${nowTimeWib()} WIB`,
      role: currentRole,
      actor: actorOverride ?? currentUser?.displayName ?? 'Petugas',
      pesan,
    };
    setLogs((prev) => [entry, ...prev].slice(0, 50));
  };

  const setActiveTab = (tab: NavTab) => {
    const roleMeta = ROLES.find((r) => r.id === role);
    if (roleMeta && !roleMeta.allowedTabs.includes(tab)) {
      notify(`Menu ini tidak tersedia untuk role ${roleMeta.label}.`, 'warning');
      return;
    }
    setActiveTabState(tab);
  };

  const login: MorgueContextValue['login'] = async (selectedRole, username, password) => {
    const res = await verifyRoleCredentials(selectedRole, username, password);
    if (!res.ok) return res;

    setCurrentUser(res.user);
    setActiveTabState('dashboard');
    try {
      sessionStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(res.user));
    } catch {
      // ignore
    }
    pushLog(
      `Login ke sistem SIMRS Kamar Jenazah sebagai ${ROLES.find((r) => r.id === res.user.role)?.label}.`,
      res.user.displayName,
      res.user.role
    );
    notify(`Selamat datang, ${res.user.displayName}`, 'success');
    return { ok: true };
  };

  const logout = () => {
    if (currentUser) {
      pushLog(`Keluar dari sesi (${currentUser.username}).`, currentUser.displayName, currentUser.role);
    }
    setCurrentUser(null);
    setActiveTabState('dashboard');
    try {
      sessionStorage.removeItem(AUTH_SESSION_KEY);
    } catch {
      // ignore
    }
  };

  const getSlotOccupant = (slotId: string) =>
    corpses.find((c) => c.slotId === slotId && c.status !== 'sudah_pulang');

  const occupiedSlotsSet = useMemo(
    () =>
      new Set(
        corpses
          .filter((c) => c.slotId !== null && c.status !== 'sudah_pulang')
          .map((c) => c.slotId as string)
      ),
    [corpses]
  );

  const emptyBedSlots = useMemo(
    () => BED_SLOTS.filter((id) => !occupiedSlotsSet.has(id)),
    [occupiedSlotsSet]
  );

  const emptyChillerSlots = useMemo(
    () => CHILLER_SLOTS.map((c) => c.id).filter((id) => !occupiedSlotsSet.has(id)),
    [occupiedSlotsSet]
  );

  const allEmptySlots = useMemo(
    () => [...emptyBedSlots, ...emptyChillerSlots],
    [emptyBedSlots, emptyChillerSlots]
  );

  const admitCorpse = (payload: AdmitCorpsePayload): CorpseRecord | null => {
    if (getSlotOccupant(payload.slotId)) {
      notify(`${formatSlotLabel(payload.slotId)} sudah terisi. Pilih lokasi lain.`, 'warning');
      return null;
    }
    const seq = String(Math.floor(210 + Math.random() * 780));
    const kind = getSlotKind(payload.slotId);
    const record: CorpseRecord = {
      id: `JNZ-${Date.now().toString().slice(-4)}`,
      slotId: payload.slotId,
      storageKind: kind,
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
        ? payload.catatanInfeksius?.trim() ||
          'Wajib protokol APD lengkap & pengemasan khusus penyakit menular.'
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
        nomorSuratKematian: `SKK/FM/2026/XII/0${seq}`,
      },
      admin: {
        namaKeluarga: '',
        hubunganKeluarga: '',
        noKtpKeluarga: '',
        noHpKeluarga: '',
        ktpKkTerverifikasi: false,
        jadwalAmbulans: 'Belum dijadwalkan',
        tujuanPemakaman: '',
        nomorSuratJalan: `SJ/FM-KMJ/2026/XII/0${seq}`,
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
            ? { ...ord, status: 'diterima_di_bed', assignedSlotId: payload.slotId }
            : ord
        )
      );
    }

    const label = formatSlotLabel(payload.slotId);
    pushLog(`Menerima jenazah ${record.nama} (${record.asalRuangan}) dan ditempatkan di ${label}.`);
    notify(`${record.nama} berhasil ditempatkan di ${label}.`, 'success');
    return record;
  };

  const moveSlot = (corpseId: string, targetSlotId: string): boolean => {
    if (getSlotOccupant(targetSlotId)) {
      notify(`${formatSlotLabel(targetSlotId)} sudah terisi.`, 'warning');
      return false;
    }
    const target = corpses.find((c) => c.id === corpseId);
    if (!target) return false;
    const oldLabel = formatSlotLabel(target.slotId);
    const newLabel = formatSlotLabel(targetSlotId);
    const nextKind = getSlotKind(targetSlotId);

    setCorpses((prev) =>
      prev.map((c) =>
        c.id === corpseId ? { ...c, slotId: targetSlotId, storageKind: nextKind } : c
      )
    );
    pushLog(`Memindahkan jenazah ${target.nama} dari ${oldLabel} ke ${newLabel}.`);
    notify(`${target.nama} dipindahkan ke ${newLabel}.`, 'success');
    return true;
  };

  const toggleProcedure = (corpseId: string, procId: ProcedureId) => {
    setCorpses((prev) =>
      prev.map((c) => {
        if (c.id !== corpseId) return c;
        return {
          ...c,
          tindakan: {
            ...c.tindakan,
            [procId]: !c.tindakan[procId],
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
            waktuPersetujuan: approved
              ? c.dokter.waktuPersetujuan || `${nowTimeWib()} WIB`
              : undefined,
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
            namaKasir: validated ? currentUser?.displayName || 'Kasir Aktif' : undefined,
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
      notify(
        'Serah terima & Surat Jalan terkunci! Menunggu validasi pembayaran dari Kasir.',
        'warning'
      );
      return false;
    }
    const slotLabel = formatSlotLabel(target.slotId);
    setCorpses((prev) =>
      prev.map((c) =>
        c.id === corpseId
          ? {
              ...c,
              slotId: null,
              status: 'sudah_pulang',
              serahTerima: {
                sudahDiserahkan: true,
                waktuSerahTerima: `${nowTimeWib()} WIB`,
                petugasPenyerah: currentUser?.displayName || 'Petugas Kamar Jenazah',
                catatanSerahTerima:
                  catatan?.trim() ||
                  'Jenazah dan barang bawaan telah diterima keluarga dengan lengkap.',
              },
            }
          : c
      )
    );
    pushLog(`Serah terima pulang selesai untuk ${target.nama}. ${slotLabel} kini Kosong / Tersedia.`);
    notify(`Serah terima ${target.nama} selesai. ${slotLabel} kembali kosong.`, 'success');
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
      payload.pengirimPerawat || currentUser?.displayName || 'Perawat Ruangan',
      'perawat'
    );
    notify(`Order pemindahan ${payload.namaPasien} terkirim ke Kamar Jenazah.`, 'success');
  };

  const resetDemoData = () => {
    setCorpses(INITIAL_CORPSES);
    setOrders(INITIAL_ORDERS);
    setLogs(INITIAL_LOGS);
    localStorage.removeItem(STORAGE_KEY);
    notify('Data contoh (4 Bed + 1 Chiller Terisi, sisanya Kosong) dikembalikan ke awal.', 'info');
  };

  return (
    <MorgueContext.Provider
      value={{
        currentUser,
        role,
        activeTab,
        setActiveTab,
        login,
        logout,
        corpses,
        orders,
        logs,
        toast,
        notify,
        getSlotOccupant,
        emptyBedSlots,
        emptyChillerSlots,
        allEmptySlots,
        admitCorpse,
        moveSlot,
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
