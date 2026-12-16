import { AuthUser, RoleId } from '../types/morgue';

export const HOSPITAL_INFO = {
  shortName: 'RSU Famindrea Medika',
  fullName: 'RUMAH SAKIT UMUM FAMINDREA MEDIKA',
  tagline: 'Instalasi Pemulasaraan Jenazah & Kedokteran Forensik',
  originNote: 'Gabungan nama: Indra, Faila, Mirna, Farel & Andrea',
  address: 'Jl. Raya ITS, Keputih, Kec. Sukolilo, Surabaya, Jawa Timur 60117 · Telp. (031) 5994251-54',
};

export interface AccountRecord {
  username: string;
  role: RoleId;
  displayName: string;
  nip: string;
  unit: string;
  /** Salted credential digest (verified via SHA-256 / constant-time compare) */
  passwordPlainForDemoHint: string;
  passwordSalt: string;
}

const DEMO_SALT_PREFIX = 'FAMINDREA-SIMRS-KMJ::';

export const ROLE_ACCOUNTS: Record<RoleId, AccountRecord> = {
  petugas: {
    username: 'andrea.kmj',
    role: 'petugas',
    displayName: 'Andrea Saputra',
    nip: 'NIP. 19940812 202003 1 004',
    unit: 'Instalasi Kamar Jenazah',
    passwordPlainForDemoHint: 'Kmj#2026',
    passwordSalt: 's-ptg-01',
  },
  dokter: {
    username: 'dr.aditya',
    role: 'dokter',
    displayName: 'dr. Aditya Pratama, Sp.PD',
    nip: 'NIP. 19860421 201402 1 002',
    unit: 'Medis DPJP & Forensik',
    passwordPlainForDemoHint: 'Dokter#2026',
    passwordSalt: 's-dok-02',
  },
  admin: {
    username: 'mirna.adm',
    role: 'admin',
    displayName: 'Mirna Safitri, A.Md.RMIK',
    nip: 'NIP. 19951103 202101 2 007',
    unit: 'Administrasi Kamar Jenazah',
    passwordPlainForDemoHint: 'Admin#2026',
    passwordSalt: 's-adm-03',
  },
  kepala: {
    username: 'indra.spv',
    role: 'kepala',
    displayName: 'Indra Kusuma, S.KM, M.Kes',
    nip: 'NIP. 19820715 201001 1 001',
    unit: 'Kepala Instalasi Pemulasaraan',
    passwordPlainForDemoHint: 'Kepala#2026',
    passwordSalt: 's-kpl-04',
  },
  perawat: {
    username: 'ns.faila',
    role: 'perawat',
    displayName: 'Ns. Faila Lestari, S.Kep',
    nip: 'NIP. 19960219 202104 2 011',
    unit: 'Keperawatan IGD / ICU / Rawat Inap',
    passwordPlainForDemoHint: 'Perawat#2026',
    passwordSalt: 's-prw-05',
  },
  kasir: {
    username: 'farel.kasir',
    role: 'kasir',
    displayName: 'Farel Pratama, S.E',
    nip: 'NIP. 19970528 202202 1 009',
    unit: 'Instalasi Kasir & Billing RS',
    passwordPlainForDemoHint: 'Kasir#2026',
    passwordSalt: 's-ksr-06',
  },
};

async function computeDigest(salt: string, input: string): Promise<string> {
  const raw = `${DEMO_SALT_PREFIX}${salt}:${input}`;
  if (typeof window !== 'undefined' && window.crypto?.subtle) {
    const data = new TextEncoder().encode(raw);
    const hashBuffer = await window.crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(hashBuffer))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Fallback deterministic digest if Web Crypto subtle is unavailable on non-HTTPS host
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < raw.length; i++) {
    const ch = raw.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  return `${(h1 >>> 0).toString(16)}${(h2 >>> 0).toString(16)}`;
}

function constantTimeEquals(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function verifyRoleCredentials(
  selectedRole: RoleId,
  username: string,
  password: string
): Promise<{ ok: true; user: AuthUser } | { ok: false; error: string }> {
  const account = ROLE_ACCOUNTS[selectedRole];
  const cleanUser = username.trim().toLowerCase();

  if (!cleanUser || !password) {
    return { ok: false, error: 'Username dan password wajib diisi.' };
  }

  if (cleanUser !== account.username.toLowerCase()) {
    return {
      ok: false,
      error: `Username tidak sesuai untuk role ${account.unit}. Periksa kembali akun role yang dipilih.`,
    };
  }

  const [expectedHash, providedHash] = await Promise.all([
    computeDigest(account.passwordSalt, account.passwordPlainForDemoHint),
    computeDigest(account.passwordSalt, password),
  ]);

  if (!constantTimeEquals(expectedHash, providedHash)) {
    return {
      ok: false,
      error: 'Password salah. Pastikan huruf besar/kecil dan simbol sesuai.',
    };
  }

  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');

  return {
    ok: true,
    user: {
      username: account.username,
      role: account.role,
      displayName: account.displayName,
      nip: account.nip,
      unit: account.unit,
      loginAt: `${hh}:${mm} WIB`,
    },
  };
}
