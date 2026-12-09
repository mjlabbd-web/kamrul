import { useMemo } from 'react';
import { Activity, Flame, Layers, TrendingUp } from 'lucide-react';
import { ColorRuleMode, GameMode, PredictionOutput, WingoRound } from '../types/wingo';
import { mapNumberToColor } from '../utils/wingoEngine';

interface AnalysisViewProps {
  rounds: WingoRound[];
  mode: GameMode;
  prediction: PredictionOutput;
  colorRule: ColorRuleMode;
}

export function AnalysisView({
  rounds,
  mode,
  prediction,
  colorRule,
}: AnalysisViewProps) {
  const analytics = useMemo(() => {
    const recent = rounds.slice(-20);
    const bigCount = recent.filter((r) => r.number >= 5).length;
    const smallCount = recent.length - bigCount;
    const bigPct = recent.length > 0 ? Math.round((bigCount / recent.length) * 100) : 50;
    const smallPct = 100 - bigPct;

    // Digit 0-9 frequency
    const freq = Array.from({ length: 10 }, (_, digit) => {
      const count = recent.filter((r) => r.number === digit).length;
      return {
        digit,
        count,
        color: mapNumberToColor(digit, colorRule),
      };
    });

    const maxFreq = Math.max(1, ...freq.map((f) => f.count));

    // Current color streak
    let streakColor = recent[recent.length - 1]?.color ?? 'Green';
    let streakLen = 0;
    for (let i = recent.length - 1; i >= 0; i--) {
      if (recent[i].color === streakColor) streakLen++;
      else break;
    }

    // Odd vs Even count
    const evenCount = recent.filter((r) => r.number % 2 === 0).length;
    const oddCount = recent.length - evenCount;

    return {
      recentCount: recent.length,
      bigCount,
      smallCount,
      bigPct,
      smallPct,
      freq,
      maxFreq,
      streakColor,
      streakLen,
      evenCount,
      oddCount,
    };
  }, [rounds, colorRule]);

  return (
    <div className="space-y-3.5">
      {/* Signal Insight Card */}
      <section className="rounded-2xl bg-[#110c2a]/90 border border-purple-500/25 p-4">
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-2">
            <Activity className="h-5 w-5 text-purple-400" />
            <h2 className="font-display text-base font-bold text-white">
              Signal Engine ({mode === '1m' ? '1 Minute' : '30 Seconds'})
            </h2>
          </div>
          <span className="font-mono-num text-sm font-bold text-emerald-400">
            {prediction.confidence}% Confidence
          </span>
        </div>

        <p className="text-sm text-slate-300 leading-relaxed">{prediction.reasoning}</p>

        <div className="mt-3 grid grid-cols-3 gap-2.5 text-center">
          <div className="rounded-xl bg-[#09061b] border border-purple-500/20 p-2.5">
            <div className="text-[11px] text-slate-400">Target Size</div>
            <div className="mt-0.5 font-display text-base font-bold text-white">
              {prediction.size}
            </div>
          </div>
          <div className="rounded-xl bg-[#09061b] border border-purple-500/20 p-2.5">
            <div className="text-[11px] text-slate-400">Active Streak</div>
            <div className="mt-0.5 flex items-center justify-center gap-1 font-display text-base font-bold text-amber-300 tabular-nums">
              <Flame className="h-4 w-4 text-amber-400" />
              <span>
                {analytics.streakLen}x {analytics.streakColor}
              </span>
            </div>
          </div>
          <div className="rounded-xl bg-[#09061b] border border-purple-500/20 p-2.5">
            <div className="text-[11px] text-slate-400">Even / Odd</div>
            <div className="mt-0.5 font-display text-base font-bold text-sky-300 tabular-nums">
              {analytics.evenCount} / {analytics.oddCount}
            </div>
          </div>
        </div>
      </section>

      {/* Big / Small Distribution */}
      <section className="rounded-2xl bg-[#110c2a]/90 border border-purple-500/25 p-4">
        <div className="flex items-center gap-2 mb-3">
          <Layers className="h-5 w-5 text-sky-400" />
          <h2 className="font-display text-base font-bold text-white">
            Big (5–9) vs Small (0–4) · Last {analytics.recentCount} Rounds
          </h2>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className="text-amber-300 tabular-nums">
              Big: {analytics.bigCount} ({analytics.bigPct}%)
            </span>
            <span className="text-sky-300 tabular-nums">
              Small: {analytics.smallCount} ({analytics.smallPct}%)
            </span>
          </div>
          <div className="flex h-3 w-full overflow-hidden rounded-full bg-[#1e1640]">
            <div
              className="bg-gradient-to-r from-amber-500 to-orange-500 transition-all duration-500"
              style={{ width: `${analytics.bigPct}%` }}
            />
            <div
              className="bg-gradient-to-r from-sky-500 to-indigo-500 transition-all duration-500"
              style={{ width: `${analytics.smallPct}%` }}
            />
          </div>
        </div>
      </section>

      {/* Digit 0-9 Frequency Heatmap */}
      <section className="rounded-2xl bg-[#110c2a]/90 border border-purple-500/25 p-4">
        <div className="flex items-center gap-2 mb-3">
          <TrendingUp className="h-5 w-5 text-emerald-400" />
          <h2 className="font-display text-base font-bold text-white">
            Number Frequency (0–9)
          </h2>
        </div>

        <div className="grid grid-cols-5 gap-2.5">
          {analytics.freq.map((item) => {
            const barColor =
              item.color === 'Green'
                ? 'bg-emerald-500'
                : item.color === 'Red'
                  ? 'bg-rose-500'
                  : 'bg-purple-500';
            const borderColor =
              item.color === 'Green'
                ? 'border-emerald-500/40'
                : item.color === 'Red'
                  ? 'border-rose-500/40'
                  : 'border-purple-500/40';
            const heightPct = Math.round((item.count / analytics.maxFreq) * 100);

            return (
              <div
                key={item.digit}
                className={`flex flex-col items-center rounded-xl bg-[#09061b] border ${borderColor} p-2.5`}
              >
                <span className="font-display text-lg font-extrabold text-white tabular-nums">
                  {item.digit}
                </span>
                <div className="my-2 h-10 w-2.5 flex items-end overflow-hidden rounded-full bg-[#1f173f]">
                  <div
                    className={`w-full rounded-full transition-all duration-500 ${barColor}`}
                    style={{ height: `${Math.max(12, heightPct)}%` }}
                  />
                </div>
                <span className="text-[11px] font-semibold text-slate-300 tabular-nums">
                  {item.count}x
                </span>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
