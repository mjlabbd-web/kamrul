import { Settings, X } from 'lucide-react';
import { UserSettings } from '../types/wingo';

interface SettingsModalProps {
  settings: UserSettings;
  onUpdateSettings: (patch: Partial<UserSettings>) => void;
  onClose: () => void;
}

export function SettingsModal({
  settings,
  onUpdateSettings,
  onClose,
}: SettingsModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="w-full max-w-md rounded-2xl bg-[#130e2e] border border-purple-400/35 p-5 shadow-[0_0_40px_rgba(124,58,237,0.4)]">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Settings className="h-5 w-5 text-purple-300" />
            <h3 className="font-display text-lg font-bold text-white">
              l7Prediction Settings
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/5 text-slate-300 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-sm font-semibold text-white">Auto-Sync Rounds</div>
              <div className="text-xs text-slate-400">
                Trigger Analyze / Sync automatically when timer hits 00:00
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

          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-sm font-semibold text-white">Sound Feedback</div>
              <div className="text-xs text-slate-400">
                Subtle chime after syncing prediction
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

          <div className="pt-2 border-t border-purple-500/20">
            <div className="text-xs font-semibold text-slate-300 mb-2">
              Wingo Color Rule
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onUpdateSettings({ colorRule: 'standard' })}
                className={`rounded-xl border py-2 px-3 text-xs font-semibold cursor-pointer ${
                  settings.colorRule === 'standard'
                    ? 'bg-purple-600 border-purple-400 text-white'
                    : 'bg-[#09061b] border-purple-500/20 text-slate-300'
                }`}
              >
                Standard (1,3,7,9 Green)
              </button>
              <button
                type="button"
                onClick={() => onUpdateSettings({ colorRule: 'parity' })}
                className={`rounded-xl border py-2 px-3 text-xs font-semibold cursor-pointer ${
                  settings.colorRule === 'parity'
                    ? 'bg-purple-600 border-purple-400 text-white'
                    : 'bg-[#09061b] border-purple-500/20 text-slate-300'
                }`}
              >
                Even / Odd Parity
              </button>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-5 w-full rounded-xl bg-gradient-to-r from-[#9333ea] to-[#6d28d9] py-2.5 text-sm font-bold text-white cursor-pointer"
        >
          Done
        </button>
      </div>
    </div>
  );
}
