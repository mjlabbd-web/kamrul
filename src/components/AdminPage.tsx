import { FormEvent, useCallback, useEffect, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  Ban,
  CheckCircle2,
  Lock,
  RefreshCw,
  Shield,
  Users,
} from 'lucide-react';
import { AdminOverview } from '../types/wingo';
import { BRAND_IMAGE_SRC } from './Header';

interface AdminPageProps {
  onBackToApp: () => void;
}

export function AdminPage({ onBackToApp }: AdminPageProps) {
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [statusMode, setStatusMode] = useState<'loading' | 'env' | 'claimed' | 'unclaimed'>('loading');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [loadingOverview, setLoadingOverview] = useState(false);
  const [togglingUserId, setTogglingUserId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/admin/status')
      .then((res) => res.json())
      .then((data: { mode?: 'env' | 'claimed' | 'unclaimed' }) => {
        if (!active) return;
        setStatusMode(data.mode ?? 'claimed');
      })
      .catch(() => {
        if (!active) return;
        setStatusMode('claimed');
      });
    return () => {
      active = false;
    };
  }, []);

  const fetchOverview = useCallback(async (token: string) => {
    setLoadingOverview(true);
    try {
      const res = await fetch('/api/admin/overview', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) {
        setAdminToken(null);
        setOverview(null);
        return;
      }
      if (!res.ok) return;
      const data = (await res.json()) as AdminOverview;
      setOverview(data);
    } finally {
      setLoadingOverview(false);
    }
  }, []);

  useEffect(() => {
    if (adminToken) {
      fetchOverview(adminToken);
    }
  }, [adminToken, fetchOverview]);

  const handleAdminAuth = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);

    if (password.length < 4) {
      setAuthError('Password must be at least 4 characters.');
      return;
    }
    if (statusMode === 'unclaimed' && password !== confirmPassword) {
      setAuthError('Password and Confirm Password do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const endpoint = statusMode === 'unclaimed' ? '/api/admin/claim' : '/api/admin/login';
      const payload =
        statusMode === 'unclaimed' ? { password, confirmPassword } : { password };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        setAuthError(data.error ?? 'Failed to unlock admin panel.');
        return;
      }

      setPassword('');
      setConfirmPassword('');
      setStatusMode(statusMode === 'unclaimed' ? 'claimed' : statusMode);
      setAdminToken(data.token);
    } catch {
      setAuthError('Network error while contacting server.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleBan = async (userId: string, nextBanned: boolean) => {
    if (!adminToken || togglingUserId) return;
    setTogglingUserId(userId);
    try {
      const res = await fetch(`/api/admin/users/${encodeURIComponent(userId)}/ban`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ banned: nextBanned }),
      });
      if (res.ok) {
        await fetchOverview(adminToken);
      }
    } finally {
      setTogglingUserId(null);
    }
  };

  const formatTime = (iso: string) => {
    try {
      return new Date(iso).toLocaleString([], {
        month: 'short',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return iso;
    }
  };

  if (!adminToken) {
    return (
      <div className="relative z-10 mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-8">
        <div className="rounded-2xl bg-[#110c2a]/95 border border-purple-500/35 p-6 shadow-[0_12px_40px_rgba(0,0,0,0.6)]">
          <div className="flex flex-col items-center text-center mb-5">
            <div className="h-16 w-16 rounded-full overflow-hidden ring-2 ring-amber-400/80 shadow-[0_0_20px_rgba(251,191,36,0.45)] mb-3">
              <img
                src={BRAND_IMAGE_SRC}
                alt="l7Prediction Admin"
                draggable={false}
                className="h-full w-full object-cover object-[50%_26%] scale-[1.95]"
              />
            </div>
            <div className="flex items-center gap-2">
              <Shield className="h-5 w-5 text-amber-400" />
              <h1 className="font-display text-xl font-extrabold text-white">
                l7Prediction Admin Panel
              </h1>
            </div>
            <p className="mt-1 text-xs text-slate-300">
              {statusMode === 'unclaimed'
                ? 'First-time setup: create your Admin password to secure /admin.'
                : 'Enter Admin password to access user controls.'}
            </p>
          </div>

          <form onSubmit={handleAdminAuth} className="space-y-3.5">
            <div>
              <label
                htmlFor="admin-pass"
                className="block text-xs font-semibold text-slate-300 mb-1"
              >
                Admin Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-purple-300" />
                <input
                  id="admin-pass"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter admin password"
                  className="w-full rounded-xl bg-[#09061b] border border-purple-500/30 py-2.5 pl-9 pr-3 text-sm text-white placeholder:text-slate-500 focus:border-purple-400 focus:outline-none"
                />
              </div>
            </div>

            {statusMode === 'unclaimed' && (
              <div>
                <label
                  htmlFor="admin-confirm-pass"
                  className="block text-xs font-semibold text-slate-300 mb-1"
                >
                  Confirm Admin Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-purple-300" />
                  <input
                    id="admin-confirm-pass"
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Confirm admin password"
                    className="w-full rounded-xl bg-[#09061b] border border-purple-500/30 py-2.5 pl-9 pr-3 text-sm text-white placeholder:text-slate-500 focus:border-purple-400 focus:outline-none"
                  />
                </div>
              </div>
            )}

            {authError && (
              <div
                role="alert"
                className="rounded-xl bg-rose-500/15 border border-rose-500/40 px-3 py-2 text-xs font-medium text-rose-200"
              >
                {authError}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || statusMode === 'loading'}
              className="w-full rounded-xl bg-gradient-to-r from-[#9333ea] to-[#6d28d9] py-3 text-sm font-bold text-white shadow-[0_0_20px_rgba(139,92,246,0.45)] cursor-pointer disabled:opacity-70"
            >
              {submitting
                ? 'Verifying...'
                : statusMode === 'unclaimed'
                  ? 'Set Admin Password & Enter'
                  : 'Unlock Admin Panel'}
            </button>
          </form>

          <button
            type="button"
            onClick={onBackToApp}
            className="mt-4 w-full flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-white cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to l7Prediction</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="relative z-10 mx-auto max-w-3xl px-4 py-6 space-y-4">
      {/* Admin Header */}
      <header className="flex items-center justify-between gap-3 rounded-2xl bg-[#110c2a]/95 border border-purple-500/30 p-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="h-11 w-11 rounded-full overflow-hidden ring-2 ring-amber-400/80 shrink-0">
            <img
              src={BRAND_IMAGE_SRC}
              alt="l7Prediction Logo"
              draggable={false}
              className="h-full w-full object-cover object-[50%_26%] scale-[1.95]"
            />
          </div>
          <div className="min-w-0">
            <h1 className="font-display text-lg font-extrabold text-white truncate">
              l7Prediction Admin Control
            </h1>
            <p className="text-xs text-purple-300">
              Total Accounts · User Ban · User Activity
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => adminToken && fetchOverview(adminToken)}
            disabled={loadingOverview}
            aria-label="Refresh admin data"
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1b1440] border border-purple-400/30 text-slate-200 hover:text-white cursor-pointer"
          >
            <RefreshCw className={`h-4 w-4 ${loadingOverview ? 'animate-spin' : ''}`} />
          </button>
          <button
            type="button"
            onClick={onBackToApp}
            className="flex items-center gap-1.5 rounded-xl bg-[#1b1440] border border-purple-400/30 px-3 py-2 text-xs font-semibold text-white hover:bg-purple-600/30 cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>App</span>
          </button>
        </div>
      </header>

      {/* Control 1: Total Registered Accounts */}
      <section className="grid grid-cols-3 gap-3">
        <div className="rounded-2xl bg-[#110c2a]/90 border border-purple-500/25 p-4 text-center">
          <div className="flex items-center justify-center gap-1.5 text-xs text-slate-300">
            <Users className="h-4 w-4 text-purple-400" />
            <span>Total Accounts</span>
          </div>
          <div className="mt-1.5 font-display text-2xl sm:text-3xl font-extrabold text-white tabular-nums">
            {overview?.totalUsers ?? 0}
          </div>
        </div>

        <div className="rounded-2xl bg-[#110c2a]/90 border border-purple-500/25 p-4 text-center">
          <div className="flex items-center justify-center gap-1.5 text-xs text-slate-300">
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            <span>Active Users</span>
          </div>
          <div className="mt-1.5 font-display text-2xl sm:text-3xl font-extrabold text-emerald-400 tabular-nums">
            {overview?.activeUsers ?? 0}
          </div>
        </div>

        <div className="rounded-2xl bg-[#110c2a]/90 border border-purple-500/25 p-4 text-center">
          <div className="flex items-center justify-center gap-1.5 text-xs text-slate-300">
            <Ban className="h-4 w-4 text-rose-400" />
            <span>Banned Users</span>
          </div>
          <div className="mt-1.5 font-display text-2xl sm:text-3xl font-extrabold text-rose-400 tabular-nums">
            {overview?.bannedUsers ?? 0}
          </div>
        </div>
      </section>

      {/* Control 2: User Ban / Unban */}
      <section className="rounded-2xl bg-[#110c2a]/90 border border-purple-500/25 overflow-hidden">
        <div className="flex items-center justify-between border-b border-purple-500/20 px-4 py-3">
          <div className="flex items-center gap-2">
            <Ban className="h-4 w-4 text-rose-400" />
            <h2 className="font-display text-base font-bold text-white">
              Registered Users & Ban Control
            </h2>
          </div>
          <span className="text-xs text-slate-400 tabular-nums">
            {overview?.users.length ?? 0} accounts
          </span>
        </div>

        {!overview || overview.users.length === 0 ? (
          <div className="py-8 text-center text-sm text-slate-400">
            No user accounts registered yet.
          </div>
        ) : (
          <div className="divide-y divide-purple-500/15 max-h-[300px] overflow-y-auto">
            {overview.users.map((u) => (
              <div
                key={u.id}
                className="flex items-center justify-between gap-3 px-4 py-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-display text-sm font-bold text-white truncate">
                      {u.username}
                    </span>
                    <span
                      className={`text-[11px] font-semibold ${
                        u.banned ? 'text-rose-400' : 'text-emerald-400'
                      }`}
                    >
                      {u.banned ? 'Banned' : 'Active'}
                    </span>
                  </div>
                  <div className="mt-0.5 text-xs text-slate-400 tabular-nums">
                    Syncs: {u.totalSyncs} <span aria-hidden="true">·</span> Last active:{' '}
                    {formatTime(u.lastActiveAt)}
                  </div>
                </div>

                <button
                  type="button"
                  disabled={togglingUserId === u.id}
                  onClick={() => handleToggleBan(u.id, !u.banned)}
                  className={`rounded-xl px-3.5 py-2 text-xs font-bold transition-all cursor-pointer shrink-0 ${
                    u.banned
                      ? 'bg-emerald-600/25 border border-emerald-500/50 text-emerald-300 hover:bg-emerald-600/40'
                      : 'bg-rose-600/25 border border-rose-500/50 text-rose-200 hover:bg-rose-600/45'
                  }`}
                >
                  {togglingUserId === u.id
                    ? 'Saving...'
                    : u.banned
                      ? 'Unban User'
                      : 'Ban User'}
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Control 3: User Activity */}
      <section className="rounded-2xl bg-[#110c2a]/90 border border-purple-500/25 overflow-hidden">
        <div className="flex items-center gap-2 border-b border-purple-500/20 px-4 py-3">
          <Activity className="h-4 w-4 text-sky-400" />
          <h2 className="font-display text-base font-bold text-white">User Activity</h2>
        </div>

        {!overview || overview.activities.length === 0 ? (
          <div className="py-8 text-center text-sm text-slate-400">
            No user activity recorded yet.
          </div>
        ) : (
          <div className="divide-y divide-purple-500/15 max-h-[320px] overflow-y-auto">
            {overview.activities.map((act) => (
              <div
                key={act.id}
                className="flex items-center justify-between gap-3 px-4 py-2.5 text-xs"
              >
                <div className="min-w-0">
                  <div className="font-semibold text-white truncate">
                    {act.username}{' '}
                    <span className="text-purple-300 font-medium">· {act.action}</span>
                  </div>
                  <div className="text-slate-400 truncate">{act.detail}</div>
                </div>
                <span className="text-[11px] text-slate-400 tabular-nums shrink-0">
                  {formatTime(act.timestamp)}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
