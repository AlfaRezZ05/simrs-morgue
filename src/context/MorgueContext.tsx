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
  RoomDefinition,
  SatusehatRecordMeta,
  SatusehatStatusInfo,
  SatusehatTransactionItem,
  TransferOrder,
} from '../types/morgue';
import {
  BED_SLOTS,
  CHILLER_SLOTS,
  DEFAULT_CHILLER_PRICE,
  DEFAULT_PROCEDURE_PRICES,
  INITIAL_CORPSES,
  INITIAL_LOGS,
  INITIAL_ORDERS,
  INITIAL_ROOMS,
  PROCEDURE_CATALOG,
  ROLES,
  formatSlotLabel,
  getPaymentStatusLabel,
  getSlotKind,
  isPaymentValidated,
} from '../data/seedData';
import { verifyRoleCredentials } from '../data/authAccounts';
import {
  fetchSatusehatStatus,
  fetchSatusehatTransactions,
  lookupPatientIhsByNik,
  syncAdmissionToSatusehat,
  syncDeathCertificateToSatusehat,
  syncHandoverToSatusehat,
  syncLocationTransferToSatusehat,
  syncProcedureToSatusehat,
} from '../services/satusehatService';

const STORAGE_KEY = 'simrs_famindrea_kmj_state_v2';
const AUTH_SESSION_KEY = 'simrs_famindrea_kmj_session_v2';

interface StoredState {
  corpses: CorpseRecord[];
  orders: TransferOrder[];
  logs: ActivityLog[];
  procedurePrices?: Record<ProcedureId, number>;
  chillerPrice?: number;
  rooms?: RoomDefinition[];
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
  selectedDocCorpseId: string | null;
  setSelectedDocCorpseId: (corpseId: string | null) => void;
  openDokumenForCorpse: (corpseId: string) => void;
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
  rooms: RoomDefinition[];
  activeRoomId: string;
  setActiveRoomId: (roomId: string) => void;
  addRoom: () => void;
  addBedToRoom: (roomId: string) => void;
  addChillerToRoom: (roomId: string) => void;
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
  procedurePrices: Record<ProcedureId, number>;
  chillerPrice: number;
  updateProcedurePrices: (nextPrices: Record<ProcedureId, number>, nextChillerPrice: number) => void;
  resetPricesToDefault: () => void;
  satusehatStatus: SatusehatStatusInfo | null;
  satusehatTransactions: SatusehatTransactionItem[];
  refreshSatusehat: () => Promise<void>;
  lookupPatientIhs: (
    nik: string,
    nama?: string
  ) => Promise<{ ok: boolean; ihsNumber?: string; error?: string }>;
  resyncCorpseSatusehat: (corpseId: string) => Promise<void>;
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
        // Hydrate default SATUSEHAT metadata on existing saved seed records if absent
        const seedById = new Map(INITIAL_CORPSES.map((item) => [item.id, item.satusehat]));
        const hydratedCorpses = parsed.corpses.map((c) =>
          c.satusehat ? c : { ...c, satusehat: seedById.get(c.id) ?? { syncStatus: 'pending' as const } }
        );
        const dischargedIds = new Set(
          hydratedCorpses.filter((c) => c.status === 'sudah_pulang').map((c) => c.id)
        );
        const dischargedNoRms = new Set(
          hydratedCorpses
            .filter((c) => c.status === 'sudah_pulang' && c.noRm)
            .map((c) => c.noRm.toLowerCase())
        );
        const activeOrders = parsed.orders.filter((ord) => {
          if (ord.assignedCorpseId && dischargedIds.has(ord.assignedCorpseId)) return false;
          if (ord.noRm && dischargedNoRms.has(ord.noRm.toLowerCase())) return false;
          return true;
        });
        return {
          ...parsed,
          corpses: hydratedCorpses,
          orders: activeOrders,
        };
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
  const [selectedDocCorpseId, setSelectedDocCorpseId] = useState<string | null>(null);
  const [corpses, setCorpses] = useState<CorpseRecord[]>(initial.corpses);
  const [orders, setOrders] = useState<TransferOrder[]>(initial.orders);
  const [logs, setLogs] = useState<ActivityLog[]>(initial.logs);
  const [procedurePrices, setProcedurePrices] = useState<Record<ProcedureId, number>>(
    initial.procedurePrices ?? DEFAULT_PROCEDURE_PRICES
  );
  const [chillerPrice, setChillerPrice] = useState<number>(
    initial.chillerPrice ?? DEFAULT_CHILLER_PRICE
  );
  const [rooms, setRooms] = useState<RoomDefinition[]>(
    initial.rooms && initial.rooms.length > 0 ? initial.rooms : INITIAL_ROOMS
  );
  const [activeRoomId, setActiveRoomId] = useState<string>(
    (initial.rooms && initial.rooms[0]?.id) || INITIAL_ROOMS[0].id
  );
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [satusehatStatus, setSatusehatStatus] = useState<SatusehatStatusInfo | null>(null);
  const [satusehatTransactions, setSatusehatTransactions] = useState<SatusehatTransactionItem[]>([]);

  const refreshSatusehat = async () => {
    try {
      const [status, txRes] = await Promise.all([
        fetchSatusehatStatus(),
        fetchSatusehatTransactions(),
      ]);
      setSatusehatStatus(status);
      setSatusehatTransactions(txRes.transactions);
    } catch {
      // Keep UI resilient even if proxy endpoint is temporarily unavailable
    }
  };

  useEffect(() => {
    void refreshSatusehat();
  }, []);

  useEffect(() => {
    const handleStorageSync = (event: StorageEvent) => {
      if (event.key !== STORAGE_KEY) return;
      const next = loadInitialState();
      setCorpses(next.corpses);
      setOrders(next.orders);
      setLogs(next.logs);
    };

    window.addEventListener('storage', handleStorageSync);
    return () => window.removeEventListener('storage', handleStorageSync);
  }, []);

  const recordSatusehatTx = (tx?: SatusehatTransactionItem) => {
    if (!tx) return;
    setSatusehatTransactions((prev) => [tx, ...prev].slice(0, 60));
    setSatusehatStatus((prev) =>
      prev ? { ...prev, transactionCount: prev.transactionCount + 1 } : prev
    );
  };

  const patchCorpseSatusehat = (corpseId: string, patch: Partial<SatusehatRecordMeta>) => {
    setCorpses((prev) =>
      prev.map((c) =>
        c.id === corpseId
          ? {
              ...c,
              satusehat: {
                syncStatus: 'pending',
                ...c.satusehat,
                ...patch,
              },
            }
          : c
      )
    );
  };

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ corpses, orders, logs, procedurePrices, chillerPrice, rooms })
      );
    } catch {
      // ignore
    }
  }, [corpses, orders, logs, procedurePrices, chillerPrice, rooms]);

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

  const openDokumenForCorpse = (corpseId: string) => {
    setSelectedDocCorpseId(corpseId);
    setActiveTab('dokumen');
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
    () =>
      rooms
        .flatMap((r) => r.bedSlots)
        .filter((id) => !occupiedSlotsSet.has(id)),
    [rooms, occupiedSlotsSet]
  );

  const emptyChillerSlots = useMemo(
    () =>
      rooms
        .flatMap((r) => r.chillerSlots.map((c) => c.id))
        .filter((id) => !occupiedSlotsSet.has(id)),
    [rooms, occupiedSlotsSet]
  );

  const addRoom = () => {
    const nextNum = rooms.length + 1;
    const newId = `room-${nextNum}`;
    const newRoom: RoomDefinition = {
      id: newId,
      name: `Ruang Tambahan ${String(nextNum).padStart(2, '0')}`,
      bedSlots: [],
      chillerSlots: [],
    };
    setRooms((prev) => [...prev, newRoom]);
    setActiveRoomId(newId);
    pushLog(`Menambahkan ruangan baru: ${newRoom.name} (Pemulasaraan & Pos Petugas siap).`);
    notify(`${newRoom.name} ditambahkan (0 Bed, 0 Chiller).`, 'success');
  };

  const addBedToRoom = (roomId: string) => {
    const targetRoom = rooms.find((r) => r.id === roomId);
    if (!targetRoom) return;
    const nextNum = targetRoom.bedSlots.length + 1;
    const prefix = roomId === 'room-1' ? '' : `R${roomId.replace('room-', '')}-`;
    let newSlotId = `${prefix}B${String(nextNum).padStart(2, '0')}`;
    let counter = nextNum;
    while (targetRoom.bedSlots.includes(newSlotId)) {
      counter += 1;
      newSlotId = `${prefix}B${String(counter).padStart(2, '0')}`;
    }
    setRooms((prev) =>
      prev.map((r) =>
        r.id === roomId ? { ...r, bedSlots: [...r.bedSlots, newSlotId] } : r
      )
    );
    pushLog(`Menambahkan ${formatSlotLabel(newSlotId)} ke ${targetRoom.name}.`);
    notify(`${formatSlotLabel(newSlotId)} ditambahkan ke ${targetRoom.name}.`, 'success');
  };

  const addChillerToRoom = (roomId: string) => {
    const targetRoom = rooms.find((r) => r.id === roomId);
    if (!targetRoom) return;
    const nextNum = targetRoom.chillerSlots.length + 1;
    const prefix = roomId === 'room-1' ? '' : `R${roomId.replace('room-', '')}-`;
    let newId = `${prefix}CH${String(nextNum).padStart(2, '0')}`;
    let counter = nextNum;
    while (targetRoom.chillerSlots.some((c) => c.id === newId)) {
      counter += 1;
      newId = `${prefix}CH${String(counter).padStart(2, '0')}`;
    }
    const newChiller = {
      id: newId,
      label: `Chiller ${String(counter).padStart(2, '0')}`,
      temp: '2°C',
    };
    setRooms((prev) =>
      prev.map((r) =>
        r.id === roomId ? { ...r, chillerSlots: [...r.chillerSlots, newChiller] } : r
      )
    );
    pushLog(`Menambahkan ${formatSlotLabel(newId)} ke ${targetRoom.name}.`);
    notify(`${formatSlotLabel(newId)} ditambahkan ke ${targetRoom.name}.`, 'success');
  };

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
      satusehat: {
        syncStatus: 'syncing',
        encounterStatus: 'in-progress',
        lastEvent: 'Mengirim Patient IHS & Encounter ke SATUSEHAT...',
      },
    };

    setCorpses((prev) => [record, ...prev]);

    if (payload.fromOrderId) {
      setOrders((prev) =>
        prev.map((ord) =>
          ord.id === payload.fromOrderId
            ? {
                ...ord,
                status: 'diterima_di_bed',
                assignedSlotId: payload.slotId,
                assignedCorpseId: record.id,
              }
            : ord
        )
      );
    }

    const label = formatSlotLabel(payload.slotId);
    pushLog(`Menerima jenazah ${record.nama} (${record.asalRuangan}) dan ditempatkan di ${label}.`);
    notify(`${record.nama} berhasil ditempatkan di ${label}.`, 'success');

    // Sync admission (Patient IHS + FHIR Encounter) to SATUSEHAT asynchronously
    void syncAdmissionToSatusehat(record)
      .then((res) => {
        recordSatusehatTx(res.transaction);
        patchCorpseSatusehat(record.id, {
          ihsNumber: res.ihsNumber,
          encounterId: res.encounterId,
          locationId: res.locationId,
          encounterStatus: 'in-progress',
          syncStatus: res.ok ? 'synced' : 'error',
          lastSyncedAt: res.syncedAt,
          lastEvent: res.transaction.summary,
          lastError: res.ok ? undefined : res.transaction.errorMessage,
        });
        pushLog(
          `[SATUSEHAT] ${res.transaction.summary} (HTTP ${res.transaction.httpStatus}).`,
          'Bridge SATUSEHAT FHIR',
          role
        );
      })
      .catch((err: unknown) => {
        const msg = err instanceof Error ? err.message : 'Gagal terhubung ke SATUSEHAT';
        patchCorpseSatusehat(record.id, { syncStatus: 'error', lastError: msg });
      });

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

    // Sync updated Location on FHIR Encounter to SATUSEHAT
    patchCorpseSatusehat(corpseId, { syncStatus: 'syncing' });
    void syncLocationTransferToSatusehat(target, targetSlotId)
      .then((res) => {
        recordSatusehatTx(res.transaction);
        patchCorpseSatusehat(corpseId, {
          ihsNumber: res.ihsNumber,
          encounterId: res.encounterId,
          locationId: res.locationId,
          syncStatus: res.ok ? 'synced' : 'error',
          lastSyncedAt: res.syncedAt,
          lastEvent: res.transaction.summary,
          lastError: res.ok ? undefined : res.transaction.errorMessage,
        });
        pushLog(
          `[SATUSEHAT] ${res.transaction.summary} untuk ${target.nama} (HTTP ${res.transaction.httpStatus}).`,
          'Bridge SATUSEHAT FHIR',
          role
        );
      })
      .catch((err: unknown) => {
        const msg = err instanceof Error ? err.message : 'Gagal update lokasi SATUSEHAT';
        patchCorpseSatusehat(corpseId, { syncStatus: 'error', lastError: msg });
      });

    return true;
  };

  const toggleProcedure = (corpseId: string, procId: ProcedureId) => {
    const target = corpses.find((c) => c.id === corpseId);
    const nextChecked = target ? !target.tindakan[procId] : true;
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

    if (target) {
      const actor = currentUser?.displayName || 'Petugas Kamar Jenazah';
      const procLabel = PROCEDURE_CATALOG.find((p) => p.id === procId)?.label ?? procId;
      void syncProcedureToSatusehat(target, procId, nextChecked, actor)
        .then((res) => {
          recordSatusehatTx(res.transaction);
          patchCorpseSatusehat(corpseId, {
            procedureIds: {
              ...(target.satusehat?.procedureIds ?? {}),
              [procId]: res.procedureId,
            },
            syncStatus: res.ok ? 'synced' : 'error',
            lastSyncedAt: res.syncedAt,
            lastEvent: `${nextChecked ? 'Tindakan' : 'Batal tindakan'} ${procLabel} tersinkron`,
            lastError: res.ok ? undefined : res.transaction.errorMessage,
          });
          pushLog(
            `[SATUSEHAT] Procedure "${procLabel}" untuk ${target.nama} terkirim (HTTP ${res.transaction.httpStatus}).`,
            'Bridge SATUSEHAT FHIR',
            role
          );
        })
        .catch(() => {
          // Non-blocking background sync
        });
    }
  };

  const updateDoctorAssessment = (corpseId: string, patch: Partial<DoctorAssessment>) => {
    const target = corpses.find((c) => c.id === corpseId);
    const approved = patch.disetujui ?? target?.dokter.disetujui ?? false;
    const waktuPersetujuan = approved
      ? target?.dokter.waktuPersetujuan || `${nowTimeWib()} WIB`
      : undefined;

    setCorpses((prev) =>
      prev.map((c) => {
        if (c.id !== corpseId) return c;
        return {
          ...c,
          dokter: {
            ...c.dokter,
            ...patch,
            waktuPersetujuan,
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

      // Sync Condition (ICD-10) + Observation (Visum) + Composition (SKK) to SATUSEHAT
      const updatedRecord: CorpseRecord = {
        ...target,
        dokter: {
          ...target.dokter,
          ...patch,
          waktuPersetujuan,
        },
      };
      patchCorpseSatusehat(corpseId, { syncStatus: 'syncing' });
      void syncDeathCertificateToSatusehat(updatedRecord)
        .then((res) => {
          recordSatusehatTx(res.transaction);
          patchCorpseSatusehat(corpseId, {
            ihsNumber: res.ihsNumber,
            encounterId: res.encounterId,
            conditionId: res.conditionId,
            observationId: res.observationId,
            compositionId: res.compositionId,
            icd10Code: res.icd10Code,
            icd10Display: res.icd10Display,
            syncStatus: res.ok ? 'synced' : 'error',
            lastSyncedAt: res.syncedAt,
            lastEvent: res.transaction.summary,
            lastError: res.ok ? undefined : res.transaction.errorMessage,
          });
          pushLog(
            `[SATUSEHAT] ${res.transaction.summary} (${target.nama}, HTTP ${res.transaction.httpStatus}).`,
            'Bridge SATUSEHAT FHIR',
            'dokter'
          );
        })
        .catch((err: unknown) => {
          const msg = err instanceof Error ? err.message : 'Gagal kirim SKK ke SATUSEHAT';
          patchCorpseSatusehat(corpseId, { syncStatus: 'error', lastError: msg });
        });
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
    setOrders((prev) =>
      prev.filter((ord) => {
        if (ord.assignedCorpseId && ord.assignedCorpseId === corpseId) return false;
        if (ord.noRm && target.noRm && ord.noRm.toLowerCase() === target.noRm.toLowerCase()) {
          return false;
        }
        if (
          ord.status === 'diterima_di_bed' &&
          target.slotId &&
          ord.assignedSlotId === target.slotId &&
          ord.namaPasien.toLowerCase() === target.nama.toLowerCase()
        ) {
          return false;
        }
        return true;
      })
    );
    pushLog(`Serah terima pulang selesai untuk ${target.nama}. ${slotLabel} kini Kosong / Tersedia.`);
    notify(`Serah terima ${target.nama} selesai. ${slotLabel} kembali kosong.`, 'success');

    // Sync final Encounter (status=finished, dischargeDisposition=exp) to SATUSEHAT
    patchCorpseSatusehat(corpseId, { syncStatus: 'syncing' });
    void syncHandoverToSatusehat(target, target.slotId)
      .then((res) => {
        recordSatusehatTx(res.transaction);
        patchCorpseSatusehat(corpseId, {
          ihsNumber: res.ihsNumber,
          encounterId: res.encounterId,
          encounterStatus: 'finished',
          syncStatus: res.ok ? 'synced' : 'error',
          lastSyncedAt: res.dischargedAt,
          lastEvent: res.transaction.summary,
          lastError: res.ok ? undefined : res.transaction.errorMessage,
        });
        pushLog(
          `[SATUSEHAT] ${res.transaction.summary} untuk ${target.nama} (HTTP ${res.transaction.httpStatus}).`,
          'Bridge SATUSEHAT FHIR',
          role
        );
      })
      .catch((err: unknown) => {
        const msg = err instanceof Error ? err.message : 'Gagal finalisasi Encounter SATUSEHAT';
        patchCorpseSatusehat(corpseId, { syncStatus: 'error', lastError: msg });
      });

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

  const lookupPatientIhs: MorgueContextValue['lookupPatientIhs'] = async (nik, nama) => {
    try {
      const res = await lookupPatientIhsByNik(nik, nama);
      recordSatusehatTx(res.transaction);
      if (res.ok) {
        pushLog(
          `[SATUSEHAT] Pencarian Patient IHS dari NIK ${res.nik} berhasil -> ${res.ihsNumber}.`,
          'Bridge SATUSEHAT FHIR',
          role
        );
        return { ok: true, ihsNumber: res.ihsNumber };
      }
      return { ok: false, error: res.transaction.errorMessage || 'NIK tidak ditemukan' };
    } catch (err: unknown) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Gagal menghubungi layanan SATUSEHAT',
      };
    }
  };

  const resyncCorpseSatusehat = async (corpseId: string) => {
    const target = corpses.find((c) => c.id === corpseId);
    if (!target) return;
    patchCorpseSatusehat(corpseId, { syncStatus: 'syncing' });
    try {
      const admRes = await syncAdmissionToSatusehat(target);
      recordSatusehatTx(admRes.transaction);

      let meta: Partial<SatusehatRecordMeta> = {
        ihsNumber: admRes.ihsNumber,
        encounterId: admRes.encounterId,
        locationId: admRes.locationId,
        encounterStatus: target.status === 'sudah_pulang' ? 'finished' : 'in-progress',
        syncStatus: admRes.ok ? 'synced' : 'error',
        lastSyncedAt: admRes.syncedAt,
        lastEvent: admRes.transaction.summary,
      };

      const enriched: CorpseRecord = {
        ...target,
        satusehat: { ...target.satusehat, ...meta, syncStatus: 'syncing' },
      };

      if (target.dokter.disetujui || target.dokter.penyebabKematian) {
        const skkRes = await syncDeathCertificateToSatusehat(enriched);
        recordSatusehatTx(skkRes.transaction);
        meta = {
          ...meta,
          conditionId: skkRes.conditionId,
          observationId: skkRes.observationId,
          compositionId: skkRes.compositionId,
          icd10Code: skkRes.icd10Code,
          icd10Display: skkRes.icd10Display,
          lastSyncedAt: skkRes.syncedAt,
          lastEvent: skkRes.transaction.summary,
          syncStatus: admRes.ok && skkRes.ok ? 'synced' : 'error',
        };
      }

      if (target.status === 'sudah_pulang') {
        const handRes = await syncHandoverToSatusehat(enriched, target.slotId);
        recordSatusehatTx(handRes.transaction);
        meta = {
          ...meta,
          encounterStatus: 'finished',
          lastSyncedAt: handRes.dischargedAt,
          lastEvent: handRes.transaction.summary,
        };
      }

      patchCorpseSatusehat(corpseId, meta);
      pushLog(
        `[SATUSEHAT] Sinkronisasi ulang FHIR R4 untuk ${target.nama} berhasil (IHS ${meta.ihsNumber}).`,
        'Bridge SATUSEHAT FHIR',
        role
      );
      notify(`Data ${target.nama} berhasil disinkronkan ke SATUSEHAT (${meta.ihsNumber}).`, 'success');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Gagal sinkronisasi SATUSEHAT';
      patchCorpseSatusehat(corpseId, { syncStatus: 'error', lastError: msg });
      notify(`Sinkronisasi SATUSEHAT gagal: ${msg}`, 'warning');
    }
  };

  const updateProcedurePrices = (
    nextPrices: Record<ProcedureId, number>,
    nextChillerPrice: number
  ) => {
    setProcedurePrices(nextPrices);
    setChillerPrice(nextChillerPrice);
    pushLog('Memperbarui tarif layanan pemulasaraan & fasilitas Chiller.');
    notify('Tarif layanan berhasil diperbarui. Total tagihan otomatis menyesuaikan.', 'success');
  };

  const resetPricesToDefault = () => {
    setProcedurePrices(DEFAULT_PROCEDURE_PRICES);
    setChillerPrice(DEFAULT_CHILLER_PRICE);
    pushLog('Mengembalikan tarif layanan pemulasaraan & Chiller ke tarif standar RS.');
    notify('Tarif layanan dikembalikan ke standar default.', 'info');
  };

  const resetDemoData = () => {
    setCorpses(INITIAL_CORPSES);
    setOrders(INITIAL_ORDERS);
    setLogs(INITIAL_LOGS);
    setProcedurePrices(DEFAULT_PROCEDURE_PRICES);
    setChillerPrice(DEFAULT_CHILLER_PRICE);
    setRooms(INITIAL_ROOMS);
    setActiveRoomId(INITIAL_ROOMS[0].id);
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
        selectedDocCorpseId,
        setSelectedDocCorpseId,
        openDokumenForCorpse,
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
        rooms,
        activeRoomId,
        setActiveRoomId,
        addRoom,
        addBedToRoom,
        addChillerToRoom,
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
        procedurePrices,
        chillerPrice,
        updateProcedurePrices,
        resetPricesToDefault,
        satusehatStatus,
        satusehatTransactions,
        refreshSatusehat,
        lookupPatientIhs,
        resyncCorpseSatusehat,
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
