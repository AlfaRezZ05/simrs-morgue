import { AuthUser, RoleId } from '../types/morgue';

const AUTH_SALT = 'RSU-FAMINDREA-SIMRS-KMJ-2026::';
const SESSION_KEY = 'simrs_famindrea_session_v2';
const LOCKOUT_KEY = 'simrs_famindrea_lockout_v2';
const MAX_ATTEMPTS = 5;
const LOCKOUT_DURATION_MS = 30_000;

export interface DemoAccountRecord {
  username: string;
  role: RoleId;
  displayName: string;
  nip: string;
  unit: string;
  /** Plain password kept only for demo-hint verification hashing at runtime */
  demoPassword: string;
}

export const ACCOUNTS: DemoAccountRecord[] = [
  {
    username: 'petugas',
    role: 'petugas',
    displayName: 'Andrea Pratama, A.Md.Kep',
    nip: 'NIP. 19940312 202001 1 004',
    unit: 'Instalasi Kamar Jenazah',
    demoPassword: 'kmj2026!',
  },
  {
    username: 'dokter',
    role: 'dokter',
    displayName: 'dr. Aditya Pratama, Sp.PD-KIC',
    nip: 'NIP. 19850819 201204 1 002',
    unit: 'SMF Penyakit Dalam / Forensik',
    demoPassword: 'dokter2026!',
  },
  {
    username: 'admin',
    role: 'admin',
    displayName: 'Mirna Safitri, S.Adm',
    nip: 'NIP. 19950621 202102 2 007',
    unit: 'Administrasi Kamar Jenazah',
    demoPassword: 'admin2026!',
  },
  {
    username: 'kepala',
    role: 'kepala',
    displayName: 'Indra Kusuma, S.KM., M.Kes',
    nip: 'NIP. 19810410 200903 1 001',
    unit: 'Kepala Instalasi Pemulasaraan Jenazah',
    demoPassword: 'kepala2026!',
  },
  {
    username: 'perawat',
    role: 'perawat',
    displayName: 'Ns. Faila Lestari, S.Kep',
    nip: 'NIP. 19961105 202201 2 011',
    unit: 'Perawat Ruangan (IGD / ICU / Rawat Inap)',
    demoPassword: 'perawat2026!',
  },
  {
    username: 'kasir',
    role: 'kasir',
    displayName: 'Farel Nugroho, S.E',
    nip: 'NIP. 19950914 202106 1 009',
    unit: 'Instalasi Kasir & Billing RS',
    demoPassword: 'kasir2026!',
  },
];

async function sha256Hex(input: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const buf = new TextEncoder().encode(input);
    const digest = await crypto.subtle.digest('SHA-256', buf);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Deterministic fallback hash if SubtleCrypto is unavailable on non-HTTPS LAN
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

interface LockoutState {
  failedAttempts: number;
  lockedUntil: number;
}

export function getLockoutState(): LockoutState {
  try {
    const raw = localStorage.getItem(LOCKOUT_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as LockoutState;
      if (parsed.lockedUntil && Date.now() >= parsed.lockedUntil) {
        localStorage.removeItem(LOCKOUT_KEY);
        return { failedAttempts: 0, lockedUntil: 0 };
      }
      return parsed;
    }
  } catch {
    // ignore
  }
  return { failedAttempts: 0, lockedUntil: 0 };
}

function recordFailedAttempt(): LockoutState {
  const cur = getLockoutState();
  const nextAttempts = cur.failedAttempts + 1;
  const next: LockoutState = {
    failedAttempts: nextAttempts,
    lockedUntil: nextAttempts >= MAX_ATTEMPTS ? Date.now() + LOCKOUT_DURATION_MS : 0,
  };
  try {
    localStorage.setItem(LOCKOUT_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

function clearLockout() {
  try {
    localStorage.removeItem(LOCKOUT_KEY);
  } catch {
    // ignore
  }
}

export interface AuthResult {
  ok: boolean;
  user?: AuthUser;
  error?: string;
  remainingAttempts?: number;
  lockedSeconds?: number;
}

export async function authenticateUser(
  selectedRole: RoleId,
  username: string,
  password: string
): Promise<AuthResult> {
  const lock = getLockoutState();
  if (lock.lockedUntil > Date.now()) {
    const secs = Math.ceil((lock.lockedUntil - Date.now()) / 1000);
    return {
      ok: false,
      lockedSeconds: secs,
      error: `Terlalu banyak percobaan gagal. Coba kembali dalam ${secs} detik.`,
    };
  }

  const cleanUser = username.trim().toLowerCase();
  if (!cleanUser || !password) {
    return { ok: false, error: 'Username dan password wajib diisi.' };
  }

  const account = ACCOUNTS.find((a) => a.username === cleanUser);
  if (!account) {
    const nextLock = recordFailedAttempt();
    const rem = Math.max(0, MAX_ATTEMPTS - nextLock.failedAttempts);
    return {
      ok: false,
      remainingAttempts: rem,
      lockedSeconds: nextLock.lockedUntil ? Math.ceil((nextLock.lockedUntil - Date.now()) / 1000) : 0,
      error:
        rem > 0
          ? `Username atau password tidak valid. Sisa percobaan: ${rem}x.`
          : 'Akun dikunci sementara 30 detik demi keamanan.',
    };
  }

  if (account.role !== selectedRole) {
    const nextLock = recordFailedAttempt();
    const rem = Math.max(0, MAX_ATTEMPTS - nextLock.failedAttempts);
    return {
      ok: false,
      remainingAttempts: rem,
      error: `Akun "${account.username}" tidak terdaftar pada role yang dipilih. Pilih role yang sesuai.`,
    };
  }

  const inputHash = await sha256Hex(`${AUTH_SALT}${account.username}:${password}`);
  const expectedHash = await sha256Hex(`${AUTH_SALT}${account.username}:${account.demoPassword}`);

  if (inputHash !== expectedHash) {
    const nextLock = recordFailedAttempt();
    const rem = Math.max(0, MAX_ATTEMPTS - nextLock.failedAttempts);
    return {
      ok: false,
      remainingAttempts: rem,
      lockedSeconds: nextLock.lockedUntil ? Math.ceil((nextLock.lockedUntil - Date.now()) / 1000) : 0,
      error:
        rem > 0
          ? `Password salah untuk akun ${account.username}. Sisa percobaan: ${rem}x.`
          : 'Terlalu banyak percobaan gagal. Login dikunci sementara 30 detik.',
    };
  }

  clearLockout();
  const d = new Date();
  const loginAt = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')} WIB`;
  const user: AuthUser = {
    username: account.username,
    role: account.role,
    displayName: account.displayName,
    nip: account.nip,
    unit: account.unit,
    loginAt,
  };
  saveSession(user);
  return { ok: true, user };
}

export function saveSession(user: AuthUser) {
  try {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(user));
  } catch {
    // ignore
  }
}

export function loadSession(): AuthUser | null {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthUser;
    if (parsed && parsed.username && parsed.role) return parsed;
  } catch {
    // ignore
  }
  return null;
}

export function clearSession() {
  try {
    sessionStorage.removeItem(SESSION_KEY);
  } catch {
    // ignore
  }
}
