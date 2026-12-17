import React, { useEffect, useState } from 'react';
import { AlertCircle, Eye, EyeOff, Lock } from 'lucide-react';
import { WhiteChrysanthemum } from './WhiteChrysanthemum';
import latarRS from '../../assets/latarRS.jpeg';
import { ROLES } from '../data/seedData';
import { HOSPITAL_INFO, ROLE_ACCOUNTS } from '../data/authAccounts';
import { RoleId } from '../types/morgue';
import { useMorgue } from '../context/MorgueContext';
import { HospitalLogo } from './HospitalLogo';

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_SECONDS = 30;

export const LoginPage: React.FC = () => {
  const { login } = useMorgue();

  const [selectedRole, setSelectedRole] = useState<RoleId | null>(null);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [lockSecondsLeft, setLockSecondsLeft] = useState(0);
  const [showDemoList, setShowDemoList] = useState(false);

  const activeRoleMeta = selectedRole ? ROLES.find((r) => r.id === selectedRole) ?? null : null;
  const activeAccount = selectedRole ? ROLE_ACCOUNTS[selectedRole] : null;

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
    const acc = ROLE_ACCOUNTS[roleId];
    setSelectedRole(roleId);
    setUsername(acc.username);
    setPassword(acc.passwordPlainForDemoHint);
    setErrorMsg(null);
  };

  const handleQuickFill = (roleId: RoleId) => {
    const acc = ROLE_ACCOUNTS[roleId];
    setSelectedRole(roleId);
    setUsername(acc.username);
    setPassword(acc.passwordPlainForDemoHint);
    setErrorMsg(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (lockSecondsLeft > 0 || submitting) return;
    if (!selectedRole) {
      setErrorMsg('Silakan pilih role terlebih dahulu.');
      return;
    }
    setErrorMsg(null);
    setSubmitting(true);

    await new Promise((r) => setTimeout(r, 180));
    const result = await login(selectedRole, username, password);
    setSubmitting(false);

    if (!result.ok) {
      const nextFails = failedAttempts + 1;
      setFailedAttempts(nextFails);
      if (nextFails >= MAX_FAILED_ATTEMPTS) {
        setLockSecondsLeft(LOCKOUT_SECONDS);
        setErrorMsg(
          `Percobaan gagal mencapai batas. Login dikunci sementara selama ${LOCKOUT_SECONDS} detik.`
        );
      } else {
        setErrorMsg(`${result.error} (${MAX_FAILED_ATTEMPTS - nextFails} percobaan tersisa)`);
      }
    }
  };

  return (
    <div
      className="min-h-screen w-full relative flex flex-col justify-between bg-cover bg-center bg-no-repeat"
      style={{ backgroundImage: `url(${latarRS})` }}
    >
      {/* Subtle Slate Overlay for Clean Contrast */}
      <div className="absolute inset-0 bg-slate-950/65 backdrop-blur-[2px]" aria-hidden="true" />

      {/* Header */}
      <header className="relative z-10 w-full px-6 sm:px-10 py-5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <HospitalLogo className="w-11 h-11 shrink-0 drop-shadow-sm" />
          <div>
            <p className="text-sm sm:text-base font-bold text-white leading-tight">
              {HOSPITAL_INFO.shortName}
            </p>
            <p className="text-xs text-slate-300">SIMRS · Instalasi Kamar Jenazah</p>
          </div>
        </div>
      </header>

      {/* Center Login Panel (Role Selection + Credentials Only) */}
      <main className="relative z-10 flex-1 flex items-center justify-center px-4 py-6">
        <div className="animate-modal-pop w-full max-w-md rounded-xl bg-white/95 backdrop-blur-md border border-slate-200 shadow-2xl p-6 sm:p-8 space-y-6">
          <div className="space-y-1">
            <h1 className="text-xl font-bold text-slate-900">Masuk ke SIMRS</h1>
            <p className="text-xs text-slate-500">
              Pilih peran petugas, lalu masukkan username dan password.
            </p>
          </div>

          {/* 6-Role Selector */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700">Pilih Role</span>
              <span className="text-[11px] text-slate-500">
                {activeRoleMeta ? activeRoleMeta.label : 'Belum dipilih'}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {ROLES.map((r) => {
                const active = r.id === selectedRole;
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => handleSelectRole(r.id)}
                    className={`px-2.5 py-2 rounded-lg text-xs font-medium border transition text-center cursor-pointer ${
                      active
                        ? 'bg-[#2A3B63] text-[#EAF7ED] border-[#2A3B63] shadow-sm font-semibold'
                        : 'bg-[#EAF7ED] text-[#2A3B63] border-[#B8D4E8] hover:border-[#7B75C9] hover:bg-[#E0FAFF]'
                    }`}
                  >
                    {r.shortLabel}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Username & Password Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="login-username" className="block text-xs font-semibold text-slate-800">
                Username
              </label>
              <input
                id="login-username"
                type="text"
                required
                autoComplete="username"
                disabled={lockSecondsLeft > 0}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder={activeAccount ? activeAccount.username : 'Pilih role terlebih dahulu'}
                className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#7B75C9] focus:ring-2 focus:ring-[#80A4D4]/25 disabled:bg-slate-100 transition"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="login-password" className="block text-xs font-semibold text-slate-800">
                Password
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPass ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  disabled={lockSecondsLeft > 0}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-3.5 pr-10 py-2.5 rounded-lg bg-white border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#7B75C9] focus:ring-2 focus:ring-[#80A4D4]/25 disabled:bg-slate-100 transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-800 cursor-pointer"
                  aria-label={showPass ? 'Sembunyikan password' : 'Lihat password'}
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {errorMsg && (
              <div className="rounded-lg bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-red-800 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <span>
                  {errorMsg}
                  {lockSecondsLeft > 0 && (
                    <strong className="ml-1">({lockSecondsLeft} detik)</strong>
                  )}
                </span>
              </div>
            )}

            <button
              type="submit"
              disabled={lockSecondsLeft > 0 || submitting}
              className="w-full py-2.5 rounded-lg bg-[#7B75C9] text-white text-sm font-semibold hover:bg-[#2A3B63] disabled:opacity-50 transition flex items-center justify-center gap-2 cursor-pointer"
            >
              <Lock className="w-4 h-4 text-[#9FE2EE]" />
              {lockSecondsLeft > 0
                ? `Terkunci (${lockSecondsLeft}d)`
                : submitting
                  ? 'Memeriksa...'
                  : 'Masuk'}
            </button>
          </form>

          {/* Discreet Demo Credentials */}
          <div className="pt-3 border-t border-slate-200 space-y-2.5">
            <div className="flex items-center justify-center text-xs">
              <button
                type="button"
                onClick={() => setShowDemoList((v) => !v)}
                className="text-slate-500 hover:text-slate-900 font-medium cursor-pointer"
              >
                {showDemoList ? 'Tutup daftar akun uji' : 'Daftar akun uji (6 role)'}
              </button>
            </div>

            {showDemoList && (
              <div className="animate-view-enter rounded-lg bg-slate-50 border border-slate-200 divide-y divide-slate-200 text-xs overflow-hidden">
                {ROLES.map((r) => {
                  const acc = ROLE_ACCOUNTS[r.id];
                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => handleQuickFill(r.id)}
                      className="w-full px-3 py-2 flex items-center justify-between hover:bg-slate-100 transition text-left cursor-pointer"
                    >
                      <span className="font-medium text-slate-900">{r.shortLabel}</span>
                      <span className="font-mono text-[11px] text-slate-500">
                        {acc.username} · {acc.passwordPlainForDemoHint}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 w-full px-6 sm:px-10 py-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
        <span className="font-medium text-white">{HOSPITAL_INFO.fullName}</span>
        <span>{HOSPITAL_INFO.address}</span>
      </footer>
    </div>
  );
};
