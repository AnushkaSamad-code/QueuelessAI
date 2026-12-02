import React, { useState } from 'react';
import { AlertTriangle, Lock, ShieldCheck, X } from 'lucide-react';
import { STAFF_ROLES } from '../data/mockLabState';
import { useBodyScrollLock } from '../hooks/useBodyScrollLock';

export default function StaffLoginModal({
  isOpen,
  backendOnline = false,
  onClose,
  onLogin,
}) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  useBodyScrollLock(isOpen);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!backendOnline) {
      setError('Start FastAPI server to sign in (http://localhost:8000).');
      return;
    }
    const normalized = email.trim().toLowerCase();
    const matched =
      STAFF_ROLES.find((r) => r.email.toLowerCase() === normalized) ||
      (normalized === 'tech@queueless.ai'
        ? STAFF_ROLES.find((r) => r.email === 'tech-a@queueless.ai')
        : null);

    if (!matched) {
      setError('Use a demo staff email or click a one-click role below.');
      return;
    }
    setError('');
    onLogin(matched);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#172B4D]/40 backdrop-blur-[2px] p-4 overflow-y-auto overscroll-contain"
      role="dialog"
      aria-modal="true"
      aria-labelledby="staff-login-title"
    >
      <div className="w-full max-w-md max-h-[90vh] overflow-y-auto overscroll-contain bg-white rounded-2xl border border-[#E2E8F0] shadow-xl p-5 md:p-6 space-y-5 my-auto">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#EAE4F8] text-[#172B4D] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2
                id="staff-login-title"
                className="text-lg font-semibold tracking-tight text-[#172B4D]"
              >
                Staff Portal Sign In
              </h2>
              <p className="text-xs text-slate-500">
                Role-scoped access backed by FastAPI + SQLite
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close login modal"
            className="p-1.5 rounded-lg text-slate-400 hover:text-[#172B4D] hover:bg-[#F0EDF8] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {!backendOnline && (
          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-2.5 text-amber-900">
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <div className="text-xs space-y-1">
              <div className="font-semibold">
                Start FastAPI server to sign in
              </div>
              <div className="font-mono-tabular text-[11px] text-amber-800">
                uvicorn backend.api.main:app --reload --port 8000
              </div>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="staff-email"
              className="block text-xs font-semibold text-[#172B4D]"
            >
              Staff Email
            </label>
            <input
              id="staff-email"
              type="email"
              disabled={!backendOnline}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="reception@queueless.ai"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm text-[#172B4D] placeholder:text-slate-400 disabled:bg-slate-50 disabled:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#172B4D]/20 focus:border-[#172B4D]"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="staff-password"
              className="block text-xs font-semibold text-[#172B4D]"
            >
              Password
            </label>
            <input
              id="staff-password"
              type="password"
              disabled={!backendOnline}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm text-[#172B4D] placeholder:text-slate-400 disabled:bg-slate-50 disabled:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#172B4D]/20 focus:border-[#172B4D]"
            />
          </div>

          {error && (
            <p className="text-xs text-rose-600 font-medium">{error}</p>
          )}

          <button
            type="submit"
            disabled={!backendOnline}
            className={`w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
              backendOnline
                ? 'bg-[#172B4D] text-white hover:bg-[#1E3A63] cursor-pointer'
                : 'bg-slate-200 text-slate-400 cursor-not-allowed'
            }`}
          >
            <Lock className="w-4 h-4" />
            <span>Sign In</span>
          </button>
        </form>

        <div className="pt-4 border-t border-[#E2E8F0] space-y-2.5">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            One-Click Demo Access
          </div>
          <div className="space-y-2">
            {STAFF_ROLES.map((item) => (
              <button
                key={item.email}
                type="button"
                disabled={!backendOnline}
                onClick={() => onLogin(item)}
                className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border text-left transition-colors ${
                  backendOnline
                    ? 'border-[#E2E8F0] hover:bg-[#F0EDF8] hover:border-[#172B4D]/20 cursor-pointer'
                    : 'border-slate-200 bg-slate-50 opacity-60 cursor-not-allowed'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-[#172B4D]">
                    {item.label}
                  </div>
                  <div className="text-xs text-slate-500 truncate">
                    {item.description}
                  </div>
                </div>
                <span className="text-[11px] font-mono-tabular px-2 py-1 rounded-lg bg-[#EAE4F8] text-[#172B4D] font-semibold shrink-0">
                  {item.email.split('@')[0]}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
