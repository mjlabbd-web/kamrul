import { Bell, Check, LogOut, RotateCcw, ShieldCheck, Sliders, User } from 'lucide-react';
import { ColorRuleMode, UserSettings } from '../types/wingo';

interface AccountViewProps {
  settings: UserSettings;
  onUpdateSettings: (patch: Partial<UserSettings>) => void;
  totalPredictions: number;
  accuracyRate: number;
  onResetAll: () => void;
  onLogout: () => void;
}

export function AccountView({
  settings,
  onUpdateSettings,
  totalPredictions,
  accuracyRate,
  onResetAll,
  onLogout,
}: AccountViewProps) {
  return (
    <div className="space-y-3.5">
      {/* Profile Header Card */}
      <section className="flex items-center justify-between gap-3 rounded-2xl bg-[#110c2a]/90 border border-purple-500/25 p-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-purple-600 to-indigo-700 border border-purple-400/40 shadow-[0_0_20px_rgba(139,92,246,0.4)]">
            <User className="h-7 w-7 text-white" />
          </div>
          <div className="min-w-0">
            <input
              type="text"
              value={settings.playerName}
              onChange={(e) => onUpdateSettings({ playerName: e.target.value })}
              aria-label="Player name"
              className="w-full bg-transparent font-display text-lg font-bold text-white focus:outline-none border-b border-transparent focus:border-purple-400"
            />
            <div className="text-xs text-purple-300 font-mono-num">
              ID: {settings.playerId} <span aria-hidden="true">·</span> l7Prediction VIP
            </div>
          </div>
        </div>

        <div className="text-right shrink-0">
          <div className="text-[11px] text-slate-400">Session Accuracy</div>
          <div className="font-display text-xl font-extrabold text-emerald-400 tabular-nums">
            {accuracyRate}%
          </div>
        </div>
      </section>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-[#110c2a]/90 border border-purple-500/25 p-3.5">
          <div className="text-xs text-slate-300">Tracked Rounds</div>
          <div className="mt-1 font-display text-2xl font-extrabold text-white tabular-nums">
            {totalPredictions}
          </div>
        </div>
        <div className="rounded-2xl bg-[#110c2a]/90 border border-purple-500/25 p-3.5">
          <div className="text-xs text-slate-300">Active Rule Set</div>
          <div className="mt-1 font-display text-lg font-bold text-purple-300">
            {settings.colorRule === 'standard' ? 'Standard Wingo' : 'Even / Odd'}
          </div>
        </div>
      </div>

      {/* Preferences */}
      <section className="rounded-2xl bg-[#110c2a]/90 border border-purple-500/25 p-4 space-y-4">
        <div className="flex items-center gap-2">
          <Sliders className="h-4 w-4 text-purple-400" />
          <h2 className="font-display text-base font-bold text-white">
            Prediction Preferences
          </h2>
        </div>

        {/* Auto Sync */}
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="text-sm font-semibold text-white">Auto-Sync on Timer Zero</div>
            <div className="text-xs text-slate-400">
              Automatically run Analyze / Sync when each round ends
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.autoSync}
            onClick={() => onUpdateSettings({ autoSync: !settings.autoSync })}
            className={`relative h-7 w-12 rounded-full transition-colors cursor-pointer shrink-0 ${
              settings.autoSync ? 'bg-emerald-500' : 'bg-[#261e47]'
            }`}
          >
            <span
              className={`absolute top-1 left-1 h-5 w-5 rounded-full bg-white transition-transform ${
                settings.autoSync ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {/* Sound Chime */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Bell className="h-4 w-4 text-sky-400 shrink-0" />
            <div>
              <div className="text-sm font-semibold text-white">Sync Sound Alert</div>
              <div className="text-xs text-slate-400">
                Play subtle audio chime when new prediction is ready
              </div>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.soundEnabled}
            onClick={() => onUpdateSettings({ soundEnabled: !settings.soundEnabled })}
            className={`relative h-7 w-12 rounded-full transition-colors cursor-pointer shrink-0 ${
              settings.soundEnabled ? 'bg-emerald-500' : 'bg-[#261e47]'
            }`}
          >
            <span
              className={`absolute top-1 left-1 h-5 w-5 rounded-full bg-white transition-transform ${
                settings.soundEnabled ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {/* Color Mapping Rule */}
        <div className="space-y-2 pt-1 border-t border-purple-500/15">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
            <span>Wingo Color Mapping</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                { id: 'standard', label: 'Standard Wingo', desc: '1,3,7,9 Green · 2,4,6,8 Red' },
                { id: 'parity', label: 'Even / Odd', desc: 'Even Green · Odd Red' },
              ] as Array<{ id: ColorRuleMode; label: string; desc: string }>
            ).map((opt) => {
              const active = settings.colorRule === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onUpdateSettings({ colorRule: opt.id })}
                  className={`flex flex-col items-start rounded-xl border p-3 text-left transition-all cursor-pointer ${
                    active
                      ? 'bg-purple-600/20 border-purple-400 text-white'
                      : 'bg-[#09061b] border-purple-500/20 text-slate-300 hover:border-purple-400/40'
                  }`}
                >
                  <div className="flex w-full items-center justify-between">
                    <span className="text-xs font-bold">{opt.label}</span>
                    {active && <Check className="h-3.5 w-3.5 text-emerald-400" />}
                  </div>
                  <span className="mt-1 text-[11px] text-slate-400">{opt.desc}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={onResetAll}
          className="flex items-center justify-center gap-2 rounded-2xl bg-[#181033] border border-purple-500/30 py-3 px-4 text-sm font-semibold text-slate-200 hover:bg-purple-500/15 transition-colors cursor-pointer"
        >
          <RotateCcw className="h-4 w-4" />
          <span>Reset Prediction Data</span>
        </button>

        <button
          type="button"
          onClick={onLogout}
          className="flex items-center justify-center gap-2 rounded-2xl bg-rose-500/15 border border-rose-500/35 py-3 px-4 text-sm font-semibold text-rose-200 hover:bg-rose-500/25 transition-colors cursor-pointer"
        >
          <LogOut className="h-4 w-4" />
          <span>Lock / Log Out</span>
        </button>
      </div>
    </div>
  );
}
