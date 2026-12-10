import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  BedDouble,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Shield,
  ShieldCheck,
  Stethoscope,
  UserCheck,
  Users,
  Wallet,
} from 'lucide-react';
import { ROLES } from '../data/seedData';
import { HOSPITAL_INFO, ROLE_ACCOUNTS } from '../data/authAccounts';
import { RoleId } from '../types/morgue';
import { useMorgue } from '../context/MorgueContext';

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_SECONDS = 30;

const ROLE_ICONS: Record<RoleId, React.ReactNode> = {
  petugas: <BedDouble className="w-4 h-4" />,
  dokter: <Stethoscope className="w-4 h-4" />,
  admin: <UserCheck className="w-4 h-4" />,
  kepala: <Shield className="w-4 h-4" />,
  perawat: <Users className="w-4 h-4" />,
  kasir: <Wallet className="w-4 h-4" />,
};

export const LoginPage: React.FC = () => {
  const { login } = useMorgue();

  const [selectedRole, setSelectedRole] = useState<RoleId>('petugas');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [lockSecondsLeft, setLockSecondsLeft] = useState(0);
  const [showDemoHint, setShowDemoHint] = useState(false);

  const activeRoleMeta = ROLES.find((r) => r.id === selectedRole) ?? ROLES[0];
  const activeAccount = ROLE_ACCOUNTS[selectedRole];

  useEffect(() => {
    if (lockSecondsLeft <= 0) return;
    const timer = window.setInterval(() => {
      setLockSecondsLeft((prev) => {
        if (prev <= 1) {
          setFailedAttempts(0);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [lockSecondsLeft]);

  const handleSelectRole = (roleId: RoleId) => {
    setSelectedRole(roleId);
    setErrorMsg(null);
    setUsername('');
    setPassword('');
  };

  const handleFillDemoAccount = () => {
    setUsername(activeAccount.username);
    setPassword(activeAccount.passwordPlainForDemoHint);
    setErrorMsg(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (lockSecondsLeft > 0 || submitting) return;
    setErrorMsg(null);
    setSubmitting(true);

    // Slight intentional delay to discourage automated brute force
    await new Promise((r) => setTimeout(r, 220));
    const result = await login(selectedRole, username, password);
    setSubmitting(false);

    if (!result.ok) {
      const nextFails = failedAttempts + 1;
      setFailedAttempts(nextFails);
      if (nextFails >= MAX_FAILED_ATTEMPTS) {
        setLockSecondsLeft(LOCKOUT_SECONDS);
        setErrorMsg(
          `Terlalu banyak percobaan gagal (${MAX_FAILED_ATTEMPTS}x). Akses login dikunci sementara selama ${LOCKOUT_SECONDS} detik.`
        );
      } else {
        setErrorMsg(
          `${result.error} (Sisa percobaan: ${MAX_FAILED_ATTEMPTS - nextFails}x)`
        );
      }
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F2FF] flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-5xl rounded-3xl bg-white border border-[#A5A5DF] shadow-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        {/* Left Branding & Security Info Panel */}
        <div
          className="lg:col-span-5 bg-[#17172B] text-white p-7 sm:p-9 flex flex-col justify-between gap-8 relative overflow-hidden"
          style={{
            backgroundImage:
              'radial-gradient(circle at 18% 12%, rgba(101,101,168,0.42), transparent 55%), radial-gradient(circle at 85% 92%, rgba(165,165,223,0.2), transparent 50%)',
          }}
        >
          <div className="space-y-6 relative z-10">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-[#34346A] border border-[#6565A8] flex items-center justify-center shadow-lg shrink-0">
                <BedDouble className="w-6 h-6 text-[#D7D5FF]" />
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-widest text-[#A5A5DF]">
                  SIMRS Terpadu
                </p>
                <h1 className="text-lg font-bold leading-tight text-white">
                  {HOSPITAL_INFO.shortName}
                </h1>
              </div>
            </div>

            <div className="space-y-2.5">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#34346A] border border-[#6565A8] text-[11px] font-semibold text-[#D7D5FF]">
                <ShieldCheck className="w-3.5 h-3.5" />
                Modul Kamar Jenazah & Pendingin Chiller
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold leading-snug">
                Sistem Manajemen Instalasi Pemulasaraan Jenazah
              </h2>
              <p className="text-xs sm:text-sm text-[#D7D5FF]/90 leading-relaxed">
                Masuk sesuai peran tugas Anda untuk mengakses dashboard khusus, peta visual 10 Bed
                &amp; 4 Chiller pendingin, validasi kasir, dan dokumen resmi rumah sakit.
              </p>
            </div>

            {/* Security Feature Highlights */}
            <div className="space-y-2.5 pt-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#A5A5DF]">
                Keamanan &amp; Kontrol Akses
              </p>
              {[
                'Verifikasi kredensial terenkripsi SHA-256 & isolasi hak akses 6 role',
                'Proteksi anti brute-force otomatis (kunci 30 detik setelah 5x salah sandi)',
                'Audit log aktivitas & gerbang validasi pembayaran Kasir pada Surat Jalan',
              ].map((item) => (
                <div key={item} className="flex items-start gap-2.5 text-xs text-[#D7D5FF]">
                  <CheckCircle2 className="w-4 h-4 text-[#A5A5DF] shrink-0 mt-0.5" />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="relative z-10 pt-5 border-t border-white/10 space-y-1 text-[11px] text-[#A5A5DF]">
            <p className="font-semibold text-[#D7D5FF]">{HOSPITAL_INFO.fullName}</p>
            <p>{HOSPITAL_INFO.originNote}</p>
            <p className="opacity-80">{HOSPITAL_INFO.address}</p>
          </div>
        </div>

        {/* Right Login Form & Role Selector */}
        <div className="lg:col-span-7 p-6 sm:p-9 flex flex-col justify-between gap-6">
          <div className="space-y-6">
            <div>
              <h3 className="text-xl font-bold text-[#17172B]">Masuk ke Aplikasi SIMRS</h3>
              <p className="text-xs text-[#6565A8] mt-1">
                Pilih role petugas terlebih dahulu, lalu masukkan username dan password akun Anda.
              </p>
            </div>

            {/* Step 1: 6-Role Selector Grid */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-[#34346A] block">
                1. Pilih Role Petugas (6 Peran)
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {ROLES.map((r) => {
                  const active = r.id === selectedRole;
                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => handleSelectRole(r.id)}
                      className={`text-left p-3 rounded-2xl border-2 transition cursor-pointer flex flex-col gap-1.5 ${
                        active
                          ? 'bg-[#34346A] text-white border-[#34346A] shadow-md'
                          : 'bg-[#FAF9FF] text-[#17172B] border-[#D7D5FF] hover:border-[#6565A8] hover:bg-[#F5F2FF]'
                      }`}
                    >
                      <div
                        className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                          active ? 'bg-white/15 text-[#D7D5FF]' : 'bg-[#D7D5FF] text-[#34346A]'
                        }`}
                      >
                        {ROLE_ICONS[r.id]}
                      </div>
                      <div>
                        <p className="text-xs font-bold leading-tight">{r.shortLabel}</p>
                        <p
                          className={`text-[10px] mt-0.5 truncate ${
                            active ? 'text-[#D7D5FF]' : 'text-[#6565A8]'
                          }`}
                        >
                          {ROLE_ACCOUNTS[r.id].displayName.split(',')[0]}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Selected Role Description Box */}
              <div className="rounded-2xl bg-[#F5F2FF] border border-[#D7D5FF] px-3.5 py-2.5 text-xs text-[#34346A]">
                <span className="font-bold">{activeRoleMeta.label}:</span>{' '}
                <span className="text-[#17172B]">{activeRoleMeta.description}</span>
              </div>
            </div>

            {/* Step 2: Username & Password Credentials */}
            <form onSubmit={handleSubmit} className="space-y-4">
              <label className="text-xs font-bold text-[#34346A] block -mb-2">
                2. Verifikasi Akun ({activeRoleMeta.shortLabel})
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
                <label className="space-y-1.5">
                  <span className="font-semibold text-[#17172B]">Username</span>
                  <div className="relative">
                    <input
                      type="text"
                      required
                      autoComplete="username"
                      disabled={lockSecondsLeft > 0}
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder={`Mis. ${activeAccount.username}`}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#A5A5DF] text-[#17172B] focus:outline-none focus:border-[#34346A] focus:ring-2 focus:ring-[#D7D5FF] disabled:bg-slate-100"
                    />
                  </div>
                </label>

                <label className="space-y-1.5">
                  <span className="font-semibold text-[#17172B]">Password</span>
                  <div className="relative">
                    <input
                      type={showPass ? 'text' : 'password'}
                      required
                      autoComplete="current-password"
                      disabled={lockSecondsLeft > 0}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Masukkan kata sandi"
                      className="w-full pl-3.5 pr-10 py-2.5 rounded-xl bg-white border border-[#A5A5DF] text-[#17172B] focus:outline-none focus:border-[#34346A] focus:ring-2 focus:ring-[#D7D5FF] disabled:bg-slate-100"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPass((v) => !v)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6565A8] hover:text-[#17172B] p-1 cursor-pointer"
                      aria-label={showPass ? 'Sembunyikan password' : 'Lihat password'}
                    >
                      {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </label>
              </div>

              {errorMsg && (
                <div className="rounded-xl bg-rose-50 border border-rose-300 px-3.5 py-2.5 text-xs text-rose-800 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <span>
                    {errorMsg}
                    {lockSecondsLeft > 0 && (
                      <strong className="ml-1">({lockSecondsLeft} detik tersisa)</strong>
                    )}
                  </span>
                </div>
              )}

              <button
                type="submit"
                disabled={lockSecondsLeft > 0 || submitting}
                className="w-full py-3 rounded-full bg-[#34346A] text-white text-sm font-semibold hover:bg-[#6565A8] disabled:opacity-50 transition shadow-md flex items-center justify-center gap-2 cursor-pointer"
              >
                <Lock className="w-4 h-4" />
                {lockSecondsLeft > 0
                  ? `Login Terkunci (${lockSecondsLeft}d)`
                  : submitting
                    ? 'Memverifikasi Kredensial...'
                    : `Masuk sebagai ${activeRoleMeta.label}`}
              </button>
            </form>
          </div>

          {/* Demo Credentials Helper Drawer */}
          <div className="pt-4 border-t border-[#D7D5FF] space-y-2.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setShowDemoHint((v) => !v)}
                className="inline-flex items-center gap-1.5 font-semibold text-[#6565A8] hover:text-[#34346A] cursor-pointer"
              >
                <KeyRound className="w-3.5 h-3.5" />
                {showDemoHint ? 'Sembunyikan Info Akun Demo' : 'Lihat Akun Demo Pengujian'}
              </button>

              <button
                type="button"
                disabled={lockSecondsLeft > 0}
                onClick={handleFillDemoAccount}
                className="px-3.5 py-1.5 rounded-full bg-[#D7D5FF] text-[#17172B] font-semibold hover:bg-[#A5A5DF] disabled:opacity-40 transition cursor-pointer"
              >
                Isi Otomatis Akun {activeRoleMeta.shortLabel}
              </button>
            </div>

            {showDemoHint && (
              <div className="rounded-2xl bg-[#FAF9FF] border border-[#D7D5FF] p-3 grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                {ROLES.map((r) => {
                  const acc = ROLE_ACCOUNTS[r.id];
                  return (
                    <div
                      key={r.id}
                      className={`p-2 rounded-xl border ${
                        r.id === selectedRole
                          ? 'bg-[#D7D5FF]/50 border-[#6565A8]'
                          : 'bg-white border-[#D7D5FF]'
                      }`}
                    >
                      <p className="font-bold text-[#17172B]">{r.shortLabel}</p>
                      <p className="text-[#34346A] font-mono">
                        {acc.username} / {acc.passwordPlainForDemoHint}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
