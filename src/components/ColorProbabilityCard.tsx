import { PieChart } from 'lucide-react';
import { ColorProbabilities } from '../types/wingo';

interface ColorProbabilityCardProps {
  probabilities: ColorProbabilities;
}

export function ColorProbabilityCard({ probabilities }: ColorProbabilityCardProps) {
  const items = [
    {
      label: 'Red',
      value: probabilities.Red,
      dotClass: 'bg-[#ef4444] shadow-[0_0_8px_rgba(239,68,68,0.8)]',
      barClass: 'bg-gradient-to-r from-[#dc2626] to-[#f87171] shadow-[0_0_10px_rgba(239,68,68,0.55)]',
    },
    {
      label: 'Green',
      value: probabilities.Green,
      dotClass: 'bg-[#22c55e] shadow-[0_0_8px_rgba(34,197,94,0.8)]',
      barClass: 'bg-gradient-to-r from-[#16a34a] to-[#4ade80] shadow-[0_0_10px_rgba(34,197,94,0.55)]',
    },
    {
      label: 'Violet',
      value: probabilities.Violet,
      dotClass: 'bg-[#a855f7] shadow-[0_0_8px_rgba(168,85,247,0.8)]',
      barClass: 'bg-gradient-to-r from-[#9333ea] to-[#c084fc] shadow-[0_0_10px_rgba(168,85,247,0.55)]',
    },
  ];

  return (
    <section className="rounded-2xl bg-[#110c2a]/90 border border-purple-500/25 p-4 shadow-[0_8px_28px_rgba(0,0,0,0.45)]">
      <div className="flex items-center gap-2 mb-3">
        <PieChart className="h-5 w-5 text-sky-400 shrink-0 drop-shadow-[0_0_8px_rgba(56,189,248,0.6)]" />
        <h2 className="font-display text-[15px] sm:text-base font-bold text-white">
          Color Probability
        </h2>
      </div>

      <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
        {items.map((item) => (
          <div
            key={item.label}
            className="flex flex-col justify-between rounded-xl bg-[#0b0820]/90 border border-purple-400/20 px-3 py-2.5 sm:px-4 sm:py-3"
          >
            <div className="flex items-center justify-center gap-1.5 text-xs sm:text-sm font-medium text-slate-200">
              <span className={`h-3 w-3 rounded-full shrink-0 ${item.dotClass}`} />
              <span>{item.label}</span>
            </div>

            <div className="my-1.5 text-center font-display text-lg sm:text-2xl font-extrabold text-white tabular-nums">
              {item.value.toFixed(1)}%
            </div>

            <div className="h-2 w-full overflow-hidden rounded-full bg-[#241b44]">
              <div
                className={`h-full rounded-full transition-all duration-500 ${item.barClass}`}
                style={{ width: `${Math.min(100, Math.max(6, item.value))}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
