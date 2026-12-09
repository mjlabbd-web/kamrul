import { useMemo, useState } from 'react';
import { Check, X } from 'lucide-react';
import { ColorRuleMode, WingoColor, WingoRound } from '../types/wingo';
import { getNumberSize, mapNumberToColor } from '../utils/wingoEngine';

interface EditResultsModalProps {
  last4Rounds: WingoRound[];
  colorRule: ColorRuleMode;
  onSaveDigits: (digits: Array<{ number: number; color: WingoColor }>) => void;
  onSaveSequence: (rawDigits: string) => void;
  onClose: () => void;
}

export function EditResultsModal({
  last4Rounds,
  colorRule,
  onSaveDigits,
  onSaveSequence,
  onClose,
}: EditResultsModalProps) {
  const [digits, setDigits] = useState<Array<{ number: number; color: WingoColor }>>(() =>
    last4Rounds.map((r) => ({ number: r.number, color: r.color }))
  );
  const [activeSlot, setActiveSlot] = useState(0);
  const [sequenceInput, setSequenceInput] = useState('');

  const parsedSequence = useMemo(() => {
    return sequenceInput
      .replace(/\D/g, '')
      .split('')
      .map((d) => Number(d));
  }, [sequenceInput]);

  const handlePickDigit = (num: number) => {
    setSequenceInput('');
    const color = mapNumberToColor(num, colorRule);
    const updated = digits.map((d, i) => (i === activeSlot ? { number: num, color } : d));
    setDigits(updated);
    if (activeSlot < 3) {
      setActiveSlot(activeSlot + 1);
    }
  };

  const handleSequenceChange = (val: string) => {
    setSequenceInput(val);
    const clean = val.replace(/\D/g, '').split('').map(Number);
    if (clean.length >= 4) {
      const last4 = clean.slice(-4).map((num) => ({
        number: num,
        color: mapNumberToColor(num, colorRule),
      }));
      setDigits(last4);
    }
  };

  const handleSubmit = () => {
    if (parsedSequence.length >= 4) {
      onSaveSequence(sequenceInput);
    } else {
      onSaveDigits(digits);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="w-full max-w-md rounded-2xl bg-[#130e2e] border border-purple-400/35 p-5 shadow-[0_0_40px_rgba(124,58,237,0.4)]">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-display text-lg font-bold text-white">
            Enter Wingo Number Results
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/5 text-slate-300 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Quick Sequence Input (e.g. 552345298) */}
        <div className="mb-4">
          <label
            htmlFor="sequence-input"
            className="block text-xs font-semibold text-purple-200 mb-1.5"
          >
            Paste or type numbers (e.g. 552345298)
          </label>
          <input
            id="sequence-input"
            type="text"
            inputMode="numeric"
            value={sequenceInput}
            onChange={(e) => handleSequenceChange(e.target.value)}
            placeholder="e.g. 552345298"
            className="w-full rounded-xl bg-[#09061b] border border-purple-500/35 px-3.5 py-2.5 font-mono-num text-sm text-white placeholder:text-slate-500 focus:border-purple-400 focus:outline-none"
          />
          {parsedSequence.length > 0 && (
            <div className="mt-1.5 text-[11px] text-slate-300 flex flex-wrap gap-x-2 gap-y-1">
              {parsedSequence.slice(-9).map((n, idx) => (
                <span
                  key={`${n}-${idx}`}
                  className={n >= 5 ? 'text-amber-300 font-semibold' : 'text-sky-300 font-semibold'}
                >
                  {n} ({getNumberSize(n)})
                </span>
              ))}
            </div>
          )}
        </div>

        <p className="text-xs text-slate-300 mb-2.5">
          Or tap a slot below and choose digits (0–4 Small · 5–9 Big):
        </p>

        {/* 4 Slots */}
        <div className="grid grid-cols-4 gap-2.5 mb-3.5">
          {digits.map((slot, idx) => {
            const bg =
              slot.color === 'Green'
                ? 'bg-emerald-600 border-emerald-400'
                : slot.color === 'Red'
                  ? 'bg-rose-600 border-rose-400'
                  : 'bg-purple-600 border-purple-400';
            return (
              <button
                key={idx}
                type="button"
                onClick={() => setActiveSlot(idx)}
                className={`flex flex-col h-15 items-center justify-center rounded-xl border-2 text-white transition-all cursor-pointer ${bg} ${
                  activeSlot === idx ? 'ring-2 ring-white ring-offset-2 ring-offset-[#130e2e]' : 'opacity-85'
                }`}
              >
                <span className="font-display text-2xl font-extrabold leading-none tabular-nums">
                  {slot.number}
                </span>
                <span className="mt-0.5 text-[10px] font-semibold text-white/90 leading-none">
                  {getNumberSize(slot.number)}
                </span>
              </button>
            );
          })}
        </div>

        {/* Keypad 0-9 */}
        <div className="grid grid-cols-5 gap-2 mb-5">
          {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => {
            const c = mapNumberToColor(num, colorRule);
            const ring =
              c === 'Green'
                ? 'border-emerald-500/45 hover:bg-emerald-500/20'
                : c === 'Red'
                  ? 'border-rose-500/45 hover:bg-rose-500/20'
                  : 'border-purple-500/45 hover:bg-purple-500/20';
            return (
              <button
                key={num}
                type="button"
                onClick={() => handlePickDigit(num)}
                className={`flex flex-col items-center justify-center h-12 rounded-xl bg-[#09061b] border text-white transition-colors cursor-pointer ${ring}`}
              >
                <span className="font-display text-base font-bold leading-none tabular-nums">
                  {num}
                </span>
                <span className="mt-0.5 text-[9px] text-slate-400 leading-none">
                  {num >= 5 ? 'Big' : 'Small'}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-xl border border-purple-400/25 py-2.5 text-sm font-semibold text-slate-300 hover:text-white cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            className="flex-1 flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#9333ea] to-[#6d28d9] py-2.5 text-sm font-bold text-white shadow-[0_0_16px_rgba(139,92,246,0.5)] cursor-pointer"
          >
            <Check className="h-4 w-4" />
            <span>RNG Predict</span>
          </button>
        </div>
      </div>
    </div>
  );
}
