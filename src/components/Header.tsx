import { Settings } from 'lucide-react';

export const BRAND_IMAGE_SRC = '/assets/aistudio/IMG_20261209_153547_688_04e8d36c.jpg';

interface HeaderProps {
  liveMode: boolean;
  onToggleLive: () => void;
  onOpenSettings: () => void;
}

export function Header({ liveMode, onToggleLive, onOpenSettings }: HeaderProps) {
  return (
    <header className="flex items-center justify-between gap-3 px-1 pt-2 pb-2.5">
      {/* Left: Circular Emblem Logo + Brand + Divider + Title */}
      <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="relative h-11 w-11 sm:h-12 sm:w-12 rounded-full overflow-hidden ring-2 ring-amber-400/80 shadow-[0_0_16px_rgba(251,191,36,0.45)] bg-[#09061b] shrink-0">
            <img
              src={BRAND_IMAGE_SRC}
              alt="l7Prediction Logo"
              draggable={false}
              className="h-full w-full object-cover object-[50%_26%] scale-[1.95]"
            />
          </div>

          <div className="flex flex-col leading-none">
            <span className="font-display text-[17px] sm:text-[19px] font-extrabold tracking-tight text-white whitespace-nowrap">
              l7<span className="text-amber-300">Prediction</span>
            </span>
            <span className="mt-0.5 text-[10px] font-semibold tracking-wide text-amber-300/85 whitespace-nowrap">
              VIP WINGO
            </span>
          </div>
        </div>

        <div className="h-9 w-[1px] bg-white/20 shrink-0" aria-hidden="true" />

        <div className="flex flex-col leading-tight min-w-0">
          <h1 className="font-display text-[15px] sm:text-[17px] font-bold text-white tracking-tight truncate">
            Color Trading
          </h1>
          <span className="font-display text-[13px] sm:text-[15px] font-bold text-[#a855f7] tracking-tight truncate">
            Prediction Tool
          </span>
        </div>
      </div>

      {/* Right: Live indicator + Settings button */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onToggleLive}
          title={liveMode ? 'Live countdown active — click to pause' : 'Paused — click to resume'}
          className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 min-h-[36px] text-xs font-semibold border transition-all cursor-pointer whitespace-nowrap shrink-0 ${
            liveMode
              ? 'bg-[#072a20]/90 border-[#16a34a]/60 text-emerald-300 shadow-[0_0_14px_rgba(34,197,94,0.25)]'
              : 'bg-[#1a1535]/90 border-purple-400/30 text-slate-300'
          }`}
        >
          <span
            className={`h-2 w-2 rounded-full shrink-0 ${
              liveMode ? 'bg-[#22c55e] shadow-[0_0_8px_#22c55e]' : 'bg-slate-400'
            }`}
          />
          <span>{liveMode ? 'Live' : 'Paused'}</span>
        </button>

        <button
          type="button"
          onClick={onOpenSettings}
          aria-label="Open settings"
          className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#161232]/85 border border-purple-400/25 text-slate-200 hover:text-white hover:border-purple-400/55 hover:bg-[#1e1844] transition-all cursor-pointer shrink-0"
        >
          <Settings className="h-5 w-5" />
        </button>
      </div>
    </header>
  );
}
