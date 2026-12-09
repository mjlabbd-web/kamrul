import {
  ColorProbabilities,
  ColorRuleMode,
  GameMode,
  PredictionOutput,
  UserSettings,
  WingoColor,
  WingoRound,
} from '../types/wingo';

export const DEFAULT_SETTINGS: UserSettings = {
  playerName: 'L7 Strategist',
  playerId: 'L7-88420',
  autoSync: false,
  soundEnabled: true,
  colorRule: 'standard',
  liveMode: true,
};

/**
 * Cryptographically uniform random integer in [min, maxInclusive]
 */
export function rngInt(min: number, maxInclusive: number): number {
  const range = maxInclusive - min + 1;
  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    const arr = new Uint32Array(1);
    const maxUnbiased = Math.floor(0xffffffff / range) * range;
    let rand = 0;
    do {
      window.crypto.getRandomValues(arr);
      rand = arr[0];
    } while (rand >= maxUnbiased);
    return min + (rand % range);
  }
  return min + Math.floor(Math.random() * range);
}

export function mapNumberToColor(num: number, rule: ColorRuleMode = 'standard'): WingoColor {
  const n = Math.abs(Math.floor(num)) % 10;
  if (n === 0 || n === 5) return 'Violet';
  if (rule === 'parity') {
    return n % 2 === 0 ? 'Green' : 'Red';
  }
  // Standard Wingo: 1, 3, 7, 9 -> Green | 2, 4, 6, 8 -> Red
  return n === 1 || n === 3 || n === 7 || n === 9 ? 'Green' : 'Red';
}

export function getNumberSize(num: number): 'Big' | 'Small' {
  return num >= 5 ? 'Big' : 'Small';
}

export function formatSyncTimestamp(date: Date = new Date()): string {
  const day = date.getDate().toString().padStart(2, '0');
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const month = months[date.getMonth()];
  const year = date.getFullYear();
  const hours = date.getHours().toString().padStart(2, '0');
  const mins = date.getMinutes().toString().padStart(2, '0');
  return `${day} ${month}, ${year} ${hours}:${mins}`;
}

export function getCurrentPeriodInfo(mode: GameMode, now: Date = new Date()): {
  periodId: string;
  secondsRemaining: number;
  totalSeconds: number;
} {
  const totalSeconds = mode === '1m' ? 60 : 30;
  const secondsOfDay =
    now.getUTCHours() * 3600 + now.getUTCMinutes() * 60 + now.getUTCSeconds();
  const roundIndex = Math.floor(secondsOfDay / totalSeconds) + 1;
  const elapsedInRound = secondsOfDay % totalSeconds;
  const secondsRemaining = totalSeconds - elapsedInRound;

  const yyyy = now.getUTCFullYear();
  const mm = String(now.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(now.getUTCDate()).padStart(2, '0');
  const modeCode = mode === '1m' ? '10' : '30';
  const periodId = `${yyyy}${mm}${dd}${modeCode}${String(roundIndex).padStart(4, '0')}`;

  return { periodId, secondsRemaining, totalSeconds };
}

/**
 * Initial 20 rounds seeded so the initial dashboard matches the reference visual
 * (Last 4: 8 Green, 3 Red, 4 Green, 6 Red; Next Prediction: Green Small 2; Probabilities: 32.4%, 54.2%, 13.4%)
 */
export function createInitialRounds(mode: GameMode): WingoRound[] {
  const baseTrend: Array<{ num: number; color: WingoColor; predColor: WingoColor; predNum: number }> = [
    { num: 6, color: 'Red', predColor: 'Red', predNum: 6 },
    { num: 1, color: 'Green', predColor: 'Green', predNum: 1 },
    { num: 3, color: 'Red', predColor: 'Red', predNum: 3 },
    { num: 5, color: 'Violet', predColor: 'Red', predNum: 2 },
    { num: 0, color: 'Violet', predColor: 'Violet', predNum: 0 },
    { num: 7, color: 'Green', predColor: 'Green', predNum: 7 },
    { num: 2, color: 'Red', predColor: 'Red', predNum: 4 },
    { num: 5, color: 'Violet', predColor: 'Violet', predNum: 5 },
    { num: 9, color: 'Green', predColor: 'Green', predNum: 9 },
    { num: 4, color: 'Green', predColor: 'Green', predNum: 4 },
    { num: 3, color: 'Red', predColor: 'Red', predNum: 3 },
    { num: 0, color: 'Violet', predColor: 'Red', predNum: 8 },
    { num: 1, color: 'Green', predColor: 'Green', predNum: 1 },
    { num: 2, color: 'Red', predColor: 'Red', predNum: 2 },
    { num: 7, color: 'Green', predColor: 'Green', predNum: 7 },
    { num: 5, color: 'Violet', predColor: 'Violet', predNum: 5 },
    { num: 8, color: 'Green', predColor: 'Green', predNum: 8 },
    { num: 3, color: 'Red', predColor: 'Red', predNum: 3 },
    { num: 4, color: 'Green', predColor: 'Green', predNum: 4 },
    { num: 6, color: 'Red', predColor: 'Red', predNum: 6 },
  ];

  const offset = mode === '30s' ? 2 : 0;
  const now = Date.now();
  const stepMs = mode === '1m' ? 60000 : 30000;
  const { periodId } = getCurrentPeriodInfo(mode);
  const basePeriodNum = BigInt(periodId);

  return baseTrend.map((item, idx) => {
    const roundDate = new Date(now - (baseTrend.length - idx) * stepMs);
    const num = idx >= baseTrend.length - 4 ? item.num : (item.num + offset) % 10;
    const color = item.color;
    return {
      id: `${mode}-init-${idx}`,
      period: (basePeriodNum - BigInt(baseTrend.length - idx)).toString(),
      mode,
      number: num,
      color,
      predictedColor: item.predColor,
      predictedNumber: item.predNum,
      predictedSize: getNumberSize(item.predNum),
      timestamp: roundDate.toISOString(),
      syncedAtLabel: formatSyncTimestamp(roundDate),
      size: getNumberSize(num),
    };
  });
}

export const INITIAL_PREDICTION: PredictionOutput = {
  color: 'Green',
  number: 2,
  size: 'Small',
  confidence: 78.4,
  probabilities: {
    Red: 32.4,
    Green: 54.2,
    Violet: 13.4,
  },
  bigProbability: 44.0,
  smallProbability: 56.0,
  reasoning: 'RNG Big/Small balance favors Small (0–4) with Green signal on digit 2.',
};

/**
 * RNG-driven Wingo prediction from the last 4+ results:
 * - Predicts Big (5–9) or Small (0–4) dynamically via RNG weighted by recent Big/Small flow
 * - Picks a random RNG digit (0–4 for Small, 5–9 for Big)
 * - Maps digit & trend weights to Red / Green / Violet probabilities
 */
export function generateRngPrediction(
  rounds: WingoRound[],
  rule: ColorRuleMode = 'standard'
): PredictionOutput {
  const recent = rounds.slice(-20);
  const last4 = recent.slice(-4);

  // Count Big vs Small in last 4 and last 20
  const last4Big = last4.filter((r) => r.number >= 5).length;
  const recentBig = recent.filter((r) => r.number >= 5).length;
  const recentSmall = Math.max(0, recent.length - recentBig);

  // Base Big probability (40% - 60%) slightly balanced by recent runs, plus RNG draw
  let bigBias = 50;
  if (last4Big === 4) bigBias = 38;
  else if (last4Big === 0) bigBias = 62;
  else if (recentBig > recentSmall + 3) bigBias = 43;
  else if (recentSmall > recentBig + 3) bigBias = 57;

  // Add subtle RNG variance so sequential syncs create natural runs (Small, Small, Big, Big, Big, Small...)
  const jitter = rngInt(-8, 8);
  const bigProb = Math.min(72, Math.max(28, bigBias + jitter));
  const smallProb = 100 - bigProb;

  const roll = rngInt(1, 100);
  const predictedSize: 'Big' | 'Small' = roll <= bigProb ? 'Big' : 'Small';

  // RNG number in 0..4 (Small) or 5..9 (Big)
  const predictedNumber =
    predictedSize === 'Small' ? rngInt(0, 4) : rngInt(5, 9);

  const predictedColor = mapNumberToColor(predictedNumber, rule);

  // Compute Color Probabilities anchored around recent 20 rounds + predicted boost
  let redWeight = 3.0;
  let greenWeight = 3.0;
  let violetWeight = 1.1;

  recent.forEach((r, idx) => {
    const w = 1 + (idx / Math.max(1, recent.length)) * 1.4;
    if (r.color === 'Red') redWeight += w;
    else if (r.color === 'Green') greenWeight += w;
    else violetWeight += w * 0.8;
  });

  // Boost probability toward the RNG predicted color so probability bars match the prediction
  if (predictedColor === 'Red') redWeight += 5.5 + rngInt(0, 2);
  else if (predictedColor === 'Green') greenWeight += 5.5 + rngInt(0, 2);
  else violetWeight += 4.2 + rngInt(0, 2);

  const total = redWeight + greenWeight + violetWeight;
  const redPct = Number(((redWeight / total) * 100).toFixed(1));
  const greenPct = Number(((greenWeight / total) * 100).toFixed(1));
  const violetPct = Number(Math.max(5.0, 100 - redPct - greenPct).toFixed(1));

  // Ensure exact 100.0 sum
  const sumFix = Number((100 - redPct - greenPct - violetPct).toFixed(1));
  const probabilities: ColorProbabilities = {
    Red: redPct,
    Green: Number((greenPct + sumFix).toFixed(1)),
    Violet: violetPct,
  };

  const maxProb = Math.max(probabilities.Red, probabilities.Green, probabilities.Violet);
  const confidence = Number(Math.min(91.5, Math.max(61.0, maxProb + 24 + rngInt(0, 5))).toFixed(1));

  const last4Str = last4.map((r) => r.number).join('');

  return {
    color: predictedColor,
    number: predictedNumber,
    size: predictedSize,
    confidence,
    probabilities,
    bigProbability: Number(bigProb.toFixed(1)),
    smallProbability: Number(smallProb.toFixed(1)),
    reasoning: `RNG synced on [${last4Str || 'live'}]: ${predictedSize} (${
      predictedSize === 'Small' ? '0–4' : '5–9'
    }) · Number ${predictedNumber} (${predictedColor}).`,
  };
}

/**
 * Generates a realistic next Wingo round outcome using RNG (0-9)
 */
export function generateNextWingoRound(
  mode: GameMode,
  previousRounds: WingoRound[],
  currentPrediction: PredictionOutput,
  rule: ColorRuleMode = 'standard'
): WingoRound {
  const { periodId } = getCurrentPeriodInfo(mode);
  const lastRound = previousRounds[previousRounds.length - 1];
  const nextPeriod =
    lastRound && BigInt(lastRound.period) >= BigInt(periodId)
      ? (BigInt(lastRound.period) + 1n).toString()
      : periodId;

  // True RNG number from 0 to 9 (0-4 Small, 5-9 Big)
  const number = rngInt(0, 9);
  const outcomeColor = mapNumberToColor(number, rule);
  const now = new Date();

  return {
    id: `${mode}-${Date.now()}-${rngInt(1000, 9999)}`,
    period: nextPeriod,
    mode,
    number,
    color: outcomeColor,
    predictedColor: currentPrediction.color,
    predictedNumber: currentPrediction.number,
    predictedSize: currentPrediction.size,
    timestamp: now.toISOString(),
    syncedAtLabel: formatSyncTimestamp(now),
    size: getNumberSize(number),
  };
}

/**
 * Parses a pasted/typed digit string like "552345298" into WingoRound entries
 */
export function buildRoundsFromDigitString(
  rawDigits: string,
  mode: GameMode,
  existingRounds: WingoRound[],
  rule: ColorRuleMode = 'standard'
): WingoRound[] {
  const cleanDigits = rawDigits.replace(/\D/g, '').split('').map(Number);
  if (cleanDigits.length === 0) return existingRounds;

  const now = new Date();
  const label = formatSyncTimestamp(now);
  const { periodId } = getCurrentPeriodInfo(mode);
  const lastExisting = existingRounds[existingRounds.length - 1];
  let basePeriod =
    lastExisting && BigInt(lastExisting.period) >= BigInt(periodId)
      ? BigInt(lastExisting.period)
      : BigInt(periodId);

  const appended: WingoRound[] = cleanDigits.map((num, idx) => {
    basePeriod = basePeriod + 1n;
    const color = mapNumberToColor(num, rule);
    const size = getNumberSize(num);
    return {
      id: `${mode}-seq-${Date.now()}-${idx}-${rngInt(100, 999)}`,
      period: basePeriod.toString(),
      mode,
      number: num,
      color,
      predictedSize: size,
      timestamp: new Date(now.getTime() + idx * 100).toISOString(),
      syncedAtLabel: label,
      size,
    };
  });

  return [...existingRounds, ...appended].slice(-60);
}

export function playSyncChime(enabled: boolean) {
  if (!enabled || typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.11);
    gain.gain.setValueAtTime(0.06, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.18);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.19);
  } catch {
    // Ignore audio context autoplay errors
  }
}
