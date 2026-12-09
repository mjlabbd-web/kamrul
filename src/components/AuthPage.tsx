import { FormEvent, useState } from 'react';
import { Lock, LogIn, User, UserPlus } from 'lucide-react';
import { AuthUser } from '../types/wingo';
import { BRAND_IMAGE_SRC } from './Header';
import { OwnerBanner } from './OwnerBanner';

interface AuthPageProps {
  onAuthenticated: (token: string, user: AuthUser) => void;
}

export function AuthPage({ onAuthenticated }: AuthPageProps) {
  const [mode, setMode] = useState<'register' | 'login'>('register');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedName = name.trim();
    if (trimmedName.length < 2) {
      setError('Please enter your name (at least 2 characters).');
      return;
    }
    if (password.length < 4) {
      setError('Password must be at least 4 characters.');
      return;
    }
    if (mode === 'register' && password !== confirmPassword) {
      setError('Password and Confirm Password do not match.');
      return;
    }

    setLoading(true);
    try {
      const endpoint = mode === 'register' ? '/api/auth/register' : '/api/auth/login';
      const body =
        mode === 'register'
          ? { name: trimmedName, password, confirmPassword }
          : { name: trimmedName, password };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const data = (await res.json()) as {
        token?: string;
        user?: AuthUser;
        error?: string;
      };

      if (!res.ok || !data.token || !data.user) {
        setError(data.error ?? 'Authentication failed. Please try again.');
        return;
      }

      onAuthenticated(data.token, data.user);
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

      {/* Auth Card */}
      <div className="rounded-2xl bg-[#110c2a]/95 border border-purple-500/30 p-5 shadow-[0_12px_36px_rgba(0,0,0,0.55)]">
        {/* Segmented Mode Switch */}
        <div className="grid grid-cols-2 gap-1 rounded-xl bg-[#09061b] border border-purple-500/20 p-1 mb-4">
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError(null);
            }}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-2.5 text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
              mode === 'register'
                ? 'bg-gradient-to-r from-[#8b5cf6] to-[#6d28d9] text-white shadow-[0_0_14px_rgba(139,92,246,0.5)]'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <UserPlus className="h-4 w-4" />
            <span>Register</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError(null);
            }}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-2.5 text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
              mode === 'login'
                ? 'bg-gradient-to-r from-[#8b5cf6] to-[#6d28d9] text-white shadow-[0_0_14px_rgba(139,92,246,0.5)]'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <LogIn className="h-4 w-4" />
            <span>Login</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label htmlFor="auth-name" className="block text-xs font-semibold text-slate-300 mb-1">
              Name
            </label>
            <div className="relative">
              <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-purple-300" />
              <input
                id="auth-name"
                type="text"
                autoComplete="username"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter your name"
                className="w-full rounded-xl bg-[#09061b] border border-purple-500/30 py-2.5 pl-9 pr-3 text-sm text-white placeholder:text-slate-500 focus:border-purple-400 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="auth-password"
              className="block text-xs font-semibold text-slate-300 mb-1"
            >
              Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-purple-300" />
              <input
                id="auth-password"
                type="password"
                autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full rounded-xl bg-[#09061b] border border-purple-500/30 py-2.5 pl-9 pr-3 text-sm text-white placeholder:text-slate-500 focus:border-purple-400 focus:outline-none"
              />
            </div>
          </div>

          {mode === 'register' && (
            <div>
              <label
                htmlFor="auth-confirm-password"
                className="block text-xs font-semibold text-slate-300 mb-1"
              >
                Confirm Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-purple-300" />
                <input
                  id="auth-confirm-password"
                  type="password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm password"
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
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#9333ea] via-[#7c3aed] to-[#6d28d9] py-3 px-4 text-sm font-bold text-white shadow-[0_0_22px_rgba(139,92,246,0.45)] hover:shadow-[0_0_28px_rgba(168,85,247,0.65)] transition-all cursor-pointer disabled:opacity-70"
          >
            {mode === 'register' ? (
              <>
                <UserPlus className="h-4 w-4" />
                <span>{loading ? 'Creating Account...' : 'Create Account & Login'}</span>
              </>
            ) : (
              <>
                <LogIn className="h-4 w-4" />
                <span>{loading ? 'Signing In...' : 'Login to l7Prediction'}</span>
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
