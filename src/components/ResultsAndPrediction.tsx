import { Check, Info, Lightbulb, PencilLine, Trophy } from 'lucide-react';
import { PredictionOutput, WingoColor, WingoRound } from '../types/wingo';

interface ResultsAndPredictionProps {
  last4Rounds: WingoRound[];
  prediction: PredictionOutput;
  syncedAtLabel: string;
  recentSequence: Array<'Big' | 'Small'>;
  onEditLast4: () => void;
}

const TILE_STYLES: Record<WingoColor, string> = {
  Green:
    'bg-gradient-to-b from-[#059669] to-[#047857] border-[#10b981]/80 shadow-[0_0_16px_rgba(16,185,129,0.35)]',
  Red: 'bg-gradient-to-b from-[#dc2626] to-[#991b1b] border-[#ef4444]/80 shadow-[0_0_16px_rgba(239,68,68,0.35)]',
  Violet:
    'bg-gradient-to-b from-[#9333ea] to-[#6b21a8] border-[#a855f7]/80 shadow-[0_0_16px_rgba(168,85,247,0.38)]',
};

const PREDICTION_BANNER_STYLES: Record<
  WingoColor,
  { bg: string; dot: string; textNum: string }
> = {
  Green: {
    bg: 'bg-gradient-to-r from-[#10b981] to-[#059669] border-[#34d399]/70 shadow-[0_0_26px_rgba(16,185,129,0.55)]',
    dot: 'bg-[#4ade80] shadow-[0_0_12px_#4ade80]',
    textNum: 'text-[#22c55e] drop-shadow-[0_0_10px_rgba(34,197,94,0.6)]',
  },
  Red: {
    bg: 'bg-gradient-to-r from-[#ef4444] to-[#dc2626] border-[#f87171]/70 shadow-[0_0_26px_rgba(239,68,68,0.55)]',
    dot: 'bg-[#fca5a5] shadow-[0_0_12px_#f87171]',
    textNum: 'text-[#ef4444] drop-shadow-[0_0_10px_rgba(239,68,68,0.6)]',
  },
  Violet: {
    bg: 'bg-gradient-to-r from-[#a855f7] to-[#7c3aed] border-[#c084fc]/70 shadow-[0_0_26px_rgba(168,85,247,0.55)]',
    dot: 'bg-[#e9d5ff] shadow-[0_0_12px_#c084fc]',
    textNum: 'text-[#c084fc] drop-shadow-[0_0_10px_rgba(168,85,247,0.6)]',
  },
};

export function ResultsAndPrediction({
  last4Rounds,
  prediction,
  syncedAtLabel,
  recentSequence,
  onEditLast4,
}: ResultsAndPredictionProps) {
  const banner = PREDICTION_BANNER_STYLES[prediction.color];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      {/* Left Card: Last 4 Results */}
      <section className="flex flex-col justify-between rounded-2xl bg-[#110c2a]/90 border border-purple-500/25 p-4 shadow-[0_8px_28px_rgba(0,0,0,0.45)]">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Trophy className="h-5 w-5 text-amber-400 shrink-0 drop-shadow-[0_0_8px_rgba(251,191,36,0.55)]" />
            <h2 className="font-display text-[15px] font-bold text-white truncate">
              Last 4 Results
            </h2>
          </div>

          <button
            type="button"
            onClick={onEditLast4}
            title="Enter 4 numbers or paste sequence"
            className="flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-purple-200 hover:text-white bg-purple-500/15 hover:bg-purple-500/30 transition-colors cursor-pointer shrink-0"
          >
            <PencilLine className="h-3.5 w-3.5" />
            <span>Input 4</span>
          </button>
        </div>

        {/* 4 Result Number Tiles */}
        <div className="my-3.5 grid grid-cols-4 gap-2">
          {last4Rounds.map((round) => (
            <button
              key={round.id}
              type="button"
              onClick={onEditLast4}
              title={`Period ${round.period} · ${round.color} · ${round.size} — Click to enter numbers`}
              className={`flex flex-col h-16 sm:h-[68px] items-center justify-center rounded-xl border text-white transition-transform hover:scale-[1.03] active:scale-95 cursor-pointer ${TILE_STYLES[round.color]}`}
            >
              <span className="font-display text-2xl sm:text-[26px] font-extrabold leading-none tabular-nums">
                {round.number}
              </span>
              <span className="mt-1 text-[10px] font-semibold text-white/85 leading-none">
                {round.size}
              </span>
            </button>
          ))}
        </div>

        {/* Synced Timestamp */}
        <div className="flex items-center justify-center gap-1.5 text-[12px] text-slate-300/90">
          <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#22c55e] text-[#051b11] shrink-0">
            <Check className="h-2.5 w-2.5" strokeWidth={3.5} />
          </span>
          <span className="truncate font-medium tabular-nums">
            Synced <span aria-hidden="true">•</span> {syncedAtLabel}
          </span>
        </div>
      </section>

      {/* Right Card: Next Result Prediction */}
      <section className="flex flex-col justify-between rounded-2xl bg-[#110c2a]/90 border border-purple-500/25 p-4 shadow-[0_8px_28px_rgba(0,0,0,0.45)]">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Lightbulb className="h-5 w-5 text-yellow-300 shrink-0 drop-shadow-[0_0_8px_rgba(253,224,71,0.7)]" />
            <h2 className="font-display text-[15px] font-bold text-white truncate">
              Next Result Prediction
            </h2>
          </div>
          <span className="text-[11px] font-semibold text-purple-300 shrink-0">
            RNG
          </span>
        </div>

        {/* Glowing Prediction Banner: Color + Big/Small */}
        <div
          className={`my-2.5 flex items-center justify-center gap-2.5 rounded-xl border py-2.5 px-4 ${banner.bg}`}
        >
          <span className={`h-4 w-4 rounded-full shrink-0 ${banner.dot}`} />
          <span className="font-display text-xl sm:text-2xl font-extrabold tracking-tight text-white">
            {prediction.color}
          </span>
          <span aria-hidden="true" className="text-white/75 font-bold">
            ·
          </span>
          <span className="font-display text-xl sm:text-2xl font-extrabold tracking-tight text-white">
            {prediction.size}
          </span>
        </div>

        {/* Predicted RNG Number + Big/Small Range */}
        <div className="flex items-center justify-center gap-2.5 mb-2">
          <div className="flex items-center gap-1.5">
            <span className="font-display text-[16px] font-bold text-white">Number:</span>
            <span
              className={`font-display text-[26px] font-extrabold leading-none tabular-nums ${banner.textNum}`}
            >
              {prediction.number}
            </span>
          </div>
          <span aria-hidden="true" className="text-slate-500">
            ·
          </span>
          <span
            className={`font-display text-sm font-bold ${
              prediction.size === 'Big' ? 'text-amber-300' : 'text-sky-300'
            }`}
          >
            {prediction.size === 'Big' ? 'Big (5–9)' : 'Small (0–4)'}
          </span>
        </div>

        {/* Live RNG Big/Small Sync Sequence */}
        {recentSequence.length > 0 && (
          <div className="mb-2 flex items-center justify-center gap-1.5 overflow-hidden text-[11px] font-semibold">
            {recentSequence.slice(-8).map((item, idx) => (
              <span
                key={`${item}-${idx}`}
                className={
                  item === 'Big'
                    ? 'text-amber-300'
                    : 'text-sky-300'
                }
              >
                {item === 'Big' ? 'Big' : 'Small'}
                {idx < Math.min(8, recentSequence.length) - 1 && (
                  <span className="text-slate-500 ml-1.5">·</span>
                )}
              </span>
            ))}
          </div>
        )}

        {/* Disclaimer Note */}
        <div className="flex items-center justify-center gap-1.5 border-t border-purple-400/15 pt-2 text-[11px] text-slate-300/80">
          <Info className="h-3.5 w-3.5 text-sky-400 shrink-0" />
          <span>This is a prediction, not a guarantee.</span>
        </div>
      </section>
    </div>
  );
}
