import { RefreshCw } from 'lucide-react';

interface AnalyzeSyncButtonProps {
  isSyncing: boolean;
  onSync: () => void;
}

export function AnalyzeSyncButton({ isSyncing, onSync }: AnalyzeSyncButtonProps) {
  return (
    <button
      type="button"
      onClick={onSync}
      disabled={isSyncing}
      className="group relative w-full flex items-center justify-center gap-3.5 rounded-2xl py-3.5 px-5 min-h-[64px] bg-gradient-to-r from-[#a855f7] via-[#7c3aed] to-[#6d28d9] border border-purple-300/35 shadow-[0_0_28px_rgba(139,92,246,0.45)] hover:shadow-[0_0_34px_rgba(168,85,247,0.65)] active:scale-[0.99] transition-all cursor-pointer disabled:opacity-80"
    >
      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15 shrink-0">
        <RefreshCw
          className={`h-6 w-6 text-white transition-transform duration-500 ${
            isSyncing ? 'animate-spin' : 'group-hover:rotate-90'
          }`}
          strokeWidth={2.5}
        />
      </div>

      <div className="flex flex-col items-start text-left">
        <span className="font-display text-[18px] sm:text-[19px] font-bold text-white leading-tight">
          {isSyncing ? 'Analyzing Pattern...' : 'Analyze / Sync'}
        </span>
        <span className="text-[12px] sm:text-[13px] font-medium text-purple-100/90 leading-tight mt-0.5">
          Get Latest 4 Results from l7Prediction
        </span>
      </div>
    </button>
  );
}
