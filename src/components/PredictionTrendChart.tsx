import { useState } from 'react';
import { TrendingUp } from 'lucide-react';
import { WingoColor, WingoRound } from '../types/wingo';

interface PredictionTrendChartProps {
  rounds: WingoRound[];
}

const COLOR_HEX: Record<WingoColor, string> = {
  Red: '#ef4444',
  Green: '#22c55e',
  Violet: '#a855f7',
};

// Map each color/number to vertical height in chart matching the wave look in screenshot
function getPointY(round: WingoRound): number {
  if (round.color === 'Green') {
    // Upper band (16 - 42)
    return 18 + ((9 - round.number) % 4) * 7;
  }
  if (round.color === 'Red') {
    // Middle band (45 - 70)
    return 48 + (round.number % 4) * 6;
  }
  // Violet in lower band (74 - 90)
  return 76 + (round.number === 0 ? 10 : 2);
}

export function PredictionTrendChart({ rounds }: PredictionTrendChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const displayRounds = rounds.slice(-14);

  const width = 460;
  const height = 112;
  const padLeft = 18;
  const padRight = 18;
  const plotW = width - padLeft - padRight;

  const points = displayRounds.map((round, i) => {
    const x =
      displayRounds.length <= 1
        ? padLeft + plotW / 2
        : padLeft + (i / (displayRounds.length - 1)) * plotW;
    const y = getPointY(round);
    return { x, y, round };
  });

  const hovered = hoveredIdx !== null ? points[hoveredIdx] : null;

  return (
    <section className="rounded-2xl bg-[#110c2a]/90 border border-purple-500/25 p-4 shadow-[0_8px_28px_rgba(0,0,0,0.45)]">
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2 min-w-0">
          <TrendingUp className="h-5 w-5 text-white shrink-0" strokeWidth={2.4} />
          <h2 className="font-display text-[15px] sm:text-base font-bold text-white truncate">
            Prediction Trend (Last 20 Rounds)
          </h2>
        </div>

        {hovered && (
          <div className="text-[11px] font-medium text-purple-200 tabular-nums shrink-0">
            #{hovered.round.period.slice(-4)} ·{' '}
            <span
              className="font-bold"
              style={{ color: COLOR_HEX[hovered.round.color] }}
            >
              {hovered.round.color} {hovered.round.number}
            </span>
          </div>
        )}
      </div>

      <div className="flex items-center gap-2 sm:gap-4 rounded-xl bg-[#09061b]/85 border border-purple-500/15 p-2.5 sm:p-3">
        <div className="relative flex-1 min-w-0">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="w-full h-28 sm:h-32 overflow-visible"
            role="img"
            aria-label="Prediction trend chart for recent rounds"
          >
            {/* Horizontal grid lines */}
            {[20, 46, 72, 96].map((gy) => (
              <line
                key={gy}
                x1={0}
                y1={gy}
                x2={width}
                y2={gy}
                stroke="rgba(139, 92, 246, 0.16)"
                strokeWidth="1"
              />
            ))}

            {/* Vertical grid lines */}
            {points.map((pt, idx) => (
              <line
                key={`v-${pt.round.id}`}
                x1={pt.x}
                y1={6}
                x2={pt.x}
                y2={height - 6}
                stroke={
                  hoveredIdx === idx
                    ? 'rgba(192, 132, 252, 0.45)'
                    : 'rgba(139, 92, 246, 0.13)'
                }
                strokeWidth="1"
              />
            ))}

            {/* Colored segments between points */}
            {points.slice(0, -1).map((pt, idx) => {
              const next = points[idx + 1];
              const segColor = COLOR_HEX[next.round.color];
              return (
                <line
                  key={`seg-${pt.round.id}`}
                  x1={pt.x}
                  y1={pt.y}
                  x2={next.x}
                  y2={next.y}
                  stroke={segColor}
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  opacity="0.92"
                />
              );
            })}

            {/* Data point circles */}
            {points.map((pt, idx) => {
              const c = COLOR_HEX[pt.round.color];
              const isHovered = hoveredIdx === idx;
              return (
                <g
                  key={`pt-${pt.round.id}`}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  onClick={() => setHoveredIdx(idx === hoveredIdx ? null : idx)}
                  className="cursor-pointer"
                >
                  <circle cx={pt.x} cy={pt.y} r={isHovered ? 12 : 9} fill={c} fillOpacity={0.22} />
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={isHovered ? 6.5 : 5.2}
                    fill={c}
                    stroke="#09061b"
                    strokeWidth="1.2"
                  />
                </g>
              );
            })}
          </svg>
        </div>

        {/* Right-hand legend matching screenshot */}
        <div className="flex flex-col justify-center gap-2.5 pr-1 shrink-0">
          {(['Red', 'Green', 'Violet'] as WingoColor[]).map((c) => (
            <div key={c} className="flex items-center gap-2 text-xs font-medium text-slate-200">
              <span
                className="h-3.5 w-3.5 rounded-full shrink-0"
                style={{
                  backgroundColor: COLOR_HEX[c],
                  boxShadow: `0 0 8px ${COLOR_HEX[c]}`,
                }}
              />
              <span>{c}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
