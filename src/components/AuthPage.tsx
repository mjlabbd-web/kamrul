import { FormEvent, useEffect, useState } from 'react';
import { Lock, LogIn, ShieldCheck } from 'lucide-react';
import { BRAND_IMAGE_SRC } from './Header';
import { OwnerBanner } from './OwnerBanner';

interface AuthPageProps {
  onAuthenticated: (token: string) => void;
}

export function AuthPage({ onAuthenticated }: AuthPageProps) {
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    fetch('/api/auth/status')
      .then((res) => res.json())
      .then((data: { configured?: boolean }) => {
        if (!active) return;
        setConfigured(data.configured ?? true);
      })
      .catch(() => {
        if (!active) return;
        setConfigured(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (password.length < 4) {
      setError('Password must be at least 4 characters.');
      return;
    }

    const isSetup = configured === false;
    if (isSetup && password !== confirmPassword) {
      setError('Password and Confirm Password do not match.');
      return;
    }

    setLoading(true);
    try {
      const endpoint = isSetup ? '/api/auth/setup' : '/api/auth/login';
      const payload = isSetup ? { password, confirmPassword } : { password };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        setError(data.error ?? 'Incorrect password.');
        return;
      }

      setPassword('');
      setConfirmPassword('');
      onAuthenticated(data.token);
    } catch {
      setError('Network error. Please check connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative z-10 mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-6 space-y-4">
      {/* Brand Lockup */}
      <div className="flex flex-col items-center text-center">
        <div className="h-18 w-18 rounded-full overflow-hidden ring-2 ring-amber-400/85 shadow-[0_0_24px_rgba(251,191,36,0.5)] bg-[#09061b] mb-2.5">
          <img
            src={BRAND_IMAGE_SRC}
            alt="l7Prediction Logo"
            draggable={false}
            className="h-full w-full object-cover object-[50%_26%] scale-[1.95]"
          />
        </div>
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-white">
          l7<span className="text-amber-300">Prediction</span>
        </h1>
        <p className="text-xs font-semibold text-purple-300 mt-0.5">
          Color Trading Prediction Tool
        </p>
      </div>

      {/* Owner Banner */}
      <OwnerBanner />

      {/* Fixed Password Login Card */}
      <div className="rounded-2xl bg-[#110c2a]/95 border border-purple-500/30 p-5 shadow-[0_12px_36px_rgba(0,0,0,0.55)]">
        <div className="flex items-center gap-2 mb-3">
          {configured === false ? (
            <ShieldCheck className="h-5 w-5 text-amber-400 shrink-0" />
          ) : (
            <Lock className="h-5 w-5 text-purple-400 shrink-0" />
          )}
          <div>
            <h2 className="font-display text-base font-bold text-white">
              {configured === false ? 'Set Fixed Login Password' : 'VIP Access Login'}
            </h2>
            <p className="text-xs text-slate-300">
              {configured === false
                ? 'First-time setup: set the fixed password required to unlock l7Prediction.'
                : 'Enter the fixed access password to continue.'}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label
              htmlFor="login-password"
              className="block text-xs font-semibold text-slate-300 mb-1"
            >
              Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-purple-300" />
              <input
                id="login-password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter access password"
                className="w-full rounded-xl bg-[#09061b] border border-purple-500/30 py-2.5 pl-9 pr-3 text-sm text-white placeholder:text-slate-500 focus:border-purple-400 focus:outline-none"
              />
            </div>
          </div>

          {configured === false && (
            <div>
              <label
                htmlFor="login-confirm-password"
                className="block text-xs font-semibold text-slate-300 mb-1"
              >
                Confirm Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-purple-300" />
                <input
                  id="login-confirm-password"
                  type="password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm access password"
                  className="w-full rounded-xl bg-[#09061b] border border-purple-500/30 py-2.5 pl-9 pr-3 text-sm text-white placeholder:text-slate-500 focus:border-purple-400 focus:outline-none"
                />
              </div>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="rounded-xl bg-rose-500/15 border border-rose-500/40 px-3 py-2 text-xs font-medium text-rose-200"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading || configured === null}
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#9333ea] via-[#7c3aed] to-[#6d28d9] py-3 px-4 text-sm font-bold text-white shadow-[0_0_22px_rgba(139,92,246,0.45)] hover:shadow-[0_0_28px_rgba(168,85,247,0.65)] transition-all cursor-pointer disabled:opacity-70"
          >
            <LogIn className="h-4 w-4" />
            <span>
              {loading
                ? 'Verifying...'
                : configured === false
                  ? 'Save Password & Unlock'
                  : 'Login'}
            </span>
          </button>
        </form>
      </div>
    </div>
  );
}
