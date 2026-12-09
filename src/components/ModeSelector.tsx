import { Check, Timer } from 'lucide-react';
import { GameMode } from '../types/wingo';

interface ModeSelectorProps {
  mode: GameMode;
  onSelectMode: (mode: GameMode) => void;
  secondsRemaining1m: number;
  secondsRemaining30s: number;
}

export function ModeSelector({
  mode,
  onSelectMode,
  secondsRemaining1m,
  secondsRemaining30s,
}: ModeSelectorProps) {
  const formatSec = (s: number) => `00:${String(s).padStart(2, '0')}`;

  return (
    <div className="grid grid-cols-2 gap-3">
      {/* 1 Minute Game Mode */}
      <button
        type="button"
        onClick={() => onSelectMode('1m')}
        className={`relative flex items-center gap-3 rounded-2xl p-3.5 sm:p-4 text-left transition-all cursor-pointer min-h-[76px] ${
          mode === '1m'
            ? 'bg-gradient-to-br from-[#073a2b]/95 via-[#072622]/95 to-[#0b1628]/95 border-[1.5px] border-[#10b981] shadow-[0_0_24px_rgba(16,185,129,0.3)]'
            : 'bg-[#120e2b]/90 border border-indigo-400/25 hover:border-indigo-400/50'
        }`}
      >
        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
            mode === '1m'
              ? 'text-[#22c55e] drop-shadow-[0_0_8px_rgba(34,197,94,0.65)]'
              : 'text-[#38bdf8] drop-shadow-[0_0_8px_rgba(56,189,248,0.45)]'
          }`}
        >
          <Timer className="h-9 w-9" strokeWidth={2.2} />
        </div>

        <div className="min-w-0 flex-1 pr-5">
          <div className="font-display text-[15px] sm:text-base font-bold text-white leading-tight whitespace-nowrap">
            1 Minute
          </div>
          <div className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-300/85">
            <span className="truncate">Game Mode</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-num text-[11px] text-emerald-300 font-semibold">
              {formatSec(secondsRemaining1m)}
            </span>
          </div>
        </div>

        <span
          className={`absolute top-2.5 right-2.5 flex h-5 w-5 items-center justify-center rounded-full transition-all ${
            mode === '1m'
              ? 'bg-[#22c55e] text-white shadow-[0_0_10px_rgba(34,197,94,0.75)]'
              : 'border-[1.5px] border-indigo-300/40 bg-transparent'
          }`}
        >
          {mode === '1m' && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
        </span>
      </button>

      {/* 30 Seconds Game Mode */}
      <button
        type="button"
        onClick={() => onSelectMode('30s')}
        className={`relative flex items-center gap-3 rounded-2xl p-3.5 sm:p-4 text-left transition-all cursor-pointer min-h-[76px] ${
          mode === '30s'
            ? 'bg-gradient-to-br from-[#073a2b]/95 via-[#072622]/95 to-[#0b1628]/95 border-[1.5px] border-[#10b981] shadow-[0_0_24px_rgba(16,185,129,0.3)]'
            : 'bg-[#120e2b]/90 border border-indigo-400/25 hover:border-indigo-400/50'
        }`}
      >
        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
            mode === '30s'
              ? 'text-[#22c55e] drop-shadow-[0_0_8px_rgba(34,197,94,0.65)]'
              : 'text-[#0ea5e9] drop-shadow-[0_0_8px_rgba(14,165,233,0.5)]'
          }`}
        >
          <Timer className="h-9 w-9" strokeWidth={2.2} />
        </div>

        <div className="min-w-0 flex-1 pr-5">
          <div className="font-display text-[15px] sm:text-base font-bold text-white leading-tight whitespace-nowrap">
            30 Seconds
          </div>
          <div className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-300/85">
            <span className="truncate">Game Mode</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-num text-[11px] text-sky-300 font-semibold">
              {formatSec(secondsRemaining30s)}
            </span>
          </div>
        </div>

        <span
          className={`absolute top-2.5 right-2.5 flex h-5 w-5 items-center justify-center rounded-full transition-all ${
            mode === '30s'
              ? 'bg-[#22c55e] text-white shadow-[0_0_10px_rgba(34,197,94,0.75)]'
              : 'border-[1.5px] border-indigo-300/40 bg-transparent'
          }`}
        >
          {mode === '30s' && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
        </span>
      </button>
    </div>
  );
}
