import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AccountView } from './components/AccountView';
import { AdminPage } from './components/AdminPage';
import { AnalysisView } from './components/AnalysisView';
import { AnalyzeSyncButton } from './components/AnalyzeSyncButton';
import { AuthPage } from './components/AuthPage';
import { BottomNav } from './components/BottomNav';
import { ColorProbabilityCard } from './components/ColorProbabilityCard';
import { CosmicBackground } from './components/CosmicBackground';
import { EditResultsModal } from './components/EditResultsModal';
import { Header } from './components/Header';
import { ModeSelector } from './components/ModeSelector';
import { OwnerBanner } from './components/OwnerBanner';
import { PredictionTrendChart } from './components/PredictionTrendChart';
import { ResultsAndPrediction } from './components/ResultsAndPrediction';
import { SettingsModal } from './components/SettingsModal';
import { TopSegmentedTabs } from './components/TopSegmentedTabs';
import {
  AuthUser,
  GameMode,
  MainTab,
  PredictionOutput,
  UserSettings,
  WingoColor,
  WingoRound,
} from './types/wingo';
import {
  buildRoundsFromDigitString,
  createInitialRounds,
  DEFAULT_SETTINGS,
  formatSyncTimestamp,
  generateNextWingoRound,
  generateRngPrediction,
  getCurrentPeriodInfo,
  getNumberSize,
  INITIAL_PREDICTION,
  playSyncChime,
} from './utils/wingoEngine';

const STORAGE_KEYS = {
  ROUNDS_1M: 'l7prediction_rounds_1m_v1',
  ROUNDS_30S: 'l7prediction_rounds_30s_v1',
  SETTINGS: 'l7prediction_settings_v1',
};

function loadStored<T>(key: string, fallback: () => T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback();
    return JSON.parse(raw) as T;
  } catch {
    return fallback();
  }
}

function isAdminPath(pathname: string): boolean {
  const clean = pathname.replace(/\/+$/, '');
  return clean === '/admin' || clean.endsWith('/admin');
}

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName.toLowerCase();
  return tag === 'input' || tag === 'textarea';
}

export default function App() {
  const [pathname, setPathname] = useState<string>(() => window.location.pathname);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [bannedBanner, setBannedBanner] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<MainTab>('home');
  const [mode, setMode] = useState<GameMode>('1m');
  const [settings, setSettings] = useState<UserSettings>(() =>
    loadStored(STORAGE_KEYS.SETTINGS, () => DEFAULT_SETTINGS)
  );
  const [rounds1m, setRounds1m] = useState<WingoRound[]>(() =>
    loadStored(STORAGE_KEYS.ROUNDS_1M, () => createInitialRounds('1m'))
  );
  const [rounds30s, setRounds30s] = useState<WingoRound[]>(() =>
    loadStored(STORAGE_KEYS.ROUNDS_30S, () => createInitialRounds('30s'))
  );

  const [predictionsByMode, setPredictionsByMode] = useState<Record<GameMode, PredictionOutput>>({
    '1m': INITIAL_PREDICTION,
    '30s': INITIAL_PREDICTION,
  });

  const [sequenceByMode, setSequenceByMode] = useState<Record<GameMode, Array<'Big' | 'Small'>>>({
    '1m': ['Small', 'Small', 'Big', 'Big', 'Big', 'Small', 'Big', 'Small'],
    '30s': ['Big', 'Small', 'Small', 'Big', 'Big', 'Small', 'Small', 'Big'],
  });

  const [isSyncing, setIsSyncing] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);

  const [timers, setTimers] = useState(() => ({
    m1: getCurrentPeriodInfo('1m').secondsRemaining,
    m30: getCurrentPeriodInfo('30s').secondsRemaining,
  }));

  // Listen to browser navigation (e.g. /admin)
  useEffect(() => {
    const onPop = () => setPathname(window.location.pathname);
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigateTo = useCallback((nextPath: string) => {
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
      setPathname(nextPath);
    }
  }, []);

  // Anti-copy / anti-select / anti-contextmenu protection across the website
  useEffect(() => {
    const handleCopyOrCut = (e: ClipboardEvent) => {
      if (isEditableElement(e.target)) return;
      e.preventDefault();
    };

    const handleContextMenu = (e: MouseEvent) => {
      if (isEditableElement(e.target)) return;
      e.preventDefault();
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (isEditableElement(e.target)) return;
      if ((e.ctrlKey || e.metaKey) && ['c', 'x', 'a', 'u', 's'].includes(e.key.toLowerCase())) {
        e.preventDefault();
      }
    };

    document.addEventListener('copy', handleCopyOrCut);
    document.addEventListener('cut', handleCopyOrCut);
    document.addEventListener('contextmenu', handleContextMenu);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('copy', handleCopyOrCut);
      document.removeEventListener('cut', handleCopyOrCut);
      document.removeEventListener('contextmenu', handleContextMenu);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const activeRounds = mode === '1m' ? rounds1m : rounds30s;
  const last4Rounds = useMemo(() => activeRounds.slice(-4), [activeRounds]);
  const prediction = predictionsByMode[mode];
  const recentSequence = sequenceByMode[mode];

  const syncedAtLabel = useMemo(() => {
    const latest = activeRounds[activeRounds.length - 1];
    return latest?.syncedAtLabel ?? formatSyncTimestamp(new Date());
  }, [activeRounds]);

  // Persist non-sensitive UI preferences & prediction rounds locally
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
    } catch {
      // Ignore storage quota errors
    }
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.ROUNDS_1M, JSON.stringify(rounds1m.slice(-60)));
    } catch {
      // Ignore storage quota errors
    }
  }, [rounds1m]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.ROUNDS_30S, JSON.stringify(rounds30s.slice(-60)));
    } catch {
      // Ignore storage quota errors
    }
  }, [rounds30s]);

  const recordUserActivity = useCallback(
    async (action: string, detail: string, incrementSync = true) => {
      if (!authToken) return;
      try {
        const res = await fetch('/api/activity', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({ action, detail, incrementSync }),
        });
        if (res.status === 403) {
          setAuthToken(null);
          setAuthUser(null);
          setBannedBanner('Your account has been banned by the administrator.');
          return;
        }
        if (res.ok) {
          const data = (await res.json()) as { user?: AuthUser };
          if (data.user) setAuthUser(data.user);
        }
      } catch {
        // Ignore transient network errors during activity logging
      }
    },
    [authToken]
  );

  // Periodically check account ban status while authenticated
  useEffect(() => {
    if (!authToken || isAdminPath(pathname)) return;
    const timer = window.setInterval(async () => {
      try {
        const res = await fetch('/api/auth/me', {
          headers: { Authorization: `Bearer ${authToken}` },
        });
        if (res.status === 403) {
          setAuthToken(null);
          setAuthUser(null);
          setBannedBanner('Your account has been banned by the administrator.');
        }
      } catch {
        // Ignore transient errors
      }
    }, 15000);
    return () => window.clearInterval(timer);
  }, [authToken, pathname]);

  const handleUpdateSettings = useCallback((patch: Partial<UserSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const activeRoundsRef = useRef(activeRounds);
  activeRoundsRef.current = activeRounds;

  const handleAnalyzeSync = useCallback(() => {
    if (isSyncing) return;
    setIsSyncing(true);

    window.setTimeout(() => {
      const prev = activeRoundsRef.current;
      const currentPred = predictionsByMode[mode];
      const nextRound = generateNextWingoRound(mode, prev, currentPred, settings.colorRule);
      const updatedRounds = [...prev, nextRound].slice(-60);
      const nextPredOutput = generateRngPrediction(updatedRounds, settings.colorRule);

      if (mode === '1m') setRounds1m(updatedRounds);
      else setRounds30s(updatedRounds);

      setPredictionsByMode((p) => ({ ...p, [mode]: nextPredOutput }));
      setSequenceByMode((p) => ({
        ...p,
        [mode]: [...p[mode], nextPredOutput.size].slice(-18),
      }));

      playSyncChime(settings.soundEnabled);
      setIsSyncing(false);

      void recordUserActivity(
        'Prediction Sync',
        `${mode === '1m' ? '1 Min' : '30 Sec'} · Predicted ${nextPredOutput.color} ${nextPredOutput.size} (${nextPredOutput.number})`
      );
    }, 380);
  }, [
    isSyncing,
    mode,
    predictionsByMode,
    recordUserActivity,
    settings.colorRule,
    settings.soundEnabled,
  ]);

  // Live countdown ticker & optional auto-sync
  const prevSecRef = useRef<{ m1: number; m30: number }>({
    m1: timers.m1,
    m30: timers.m30,
  });

  useEffect(() => {
    if (!settings.liveMode || !authToken || isAdminPath(pathname)) return;
    const interval = window.setInterval(() => {
      const nextM1 = getCurrentPeriodInfo('1m').secondsRemaining;
      const nextM30 = getCurrentPeriodInfo('30s').secondsRemaining;
      setTimers({ m1: nextM1, m30: nextM30 });

      const wrapped1m = prevSecRef.current.m1 === 1 && nextM1 === 60;
      const wrapped30s = prevSecRef.current.m30 === 1 && nextM30 === 30;
      prevSecRef.current = { m1: nextM1, m30: nextM30 };

      if (settings.autoSync && ((mode === '1m' && wrapped1m) || (mode === '30s' && wrapped30s))) {
        handleAnalyzeSync();
      }
    }, 1000);

    return () => window.clearInterval(interval);
  }, [settings.liveMode, settings.autoSync, mode, authToken, pathname, handleAnalyzeSync]);

  const handleSaveLast4 = (digits: Array<{ number: number; color: WingoColor }>) => {
    const now = new Date();
    const label = formatSyncTimestamp(now);
    const prev = activeRoundsRef.current;
    const head = prev.slice(0, Math.max(0, prev.length - 4));
    const tail = prev.slice(-4);

    const updatedTail: WingoRound[] = digits.map((item, idx) => {
      const existing = tail[idx];
      return {
        id: existing?.id ?? `${mode}-edit-${Date.now()}-${idx}`,
        period: existing?.period ?? getCurrentPeriodInfo(mode).periodId,
        mode,
        number: item.number,
        color: item.color,
        predictedColor: existing?.predictedColor,
        predictedNumber: existing?.predictedNumber,
        predictedSize: existing?.predictedSize,
        timestamp: now.toISOString(),
        syncedAtLabel: label,
        size: getNumberSize(item.number),
      };
    });

    const updated = [...head, ...updatedTail];
    const nextPred = generateRngPrediction(updated, settings.colorRule);

    if (mode === '1m') setRounds1m(updated);
    else setRounds30s(updated);

    setPredictionsByMode((p) => ({ ...p, [mode]: nextPred }));
    setSequenceByMode((p) => ({
      ...p,
      [mode]: [...p[mode], nextPred.size].slice(-18),
    }));

    playSyncChime(settings.soundEnabled);
    setShowEditModal(false);

    void recordUserActivity(
      'Input 4 Numbers',
      `Entered [${digits.map((d) => d.number).join('')}] → ${nextPred.size} ${nextPred.number}`
    );
  };

  const handleSaveSequence = (rawDigits: string) => {
    const prev = activeRoundsRef.current;
    const updated = buildRoundsFromDigitString(rawDigits, mode, prev, settings.colorRule);
    const nextPred = generateRngPrediction(updated, settings.colorRule);

    if (mode === '1m') setRounds1m(updated);
    else setRounds30s(updated);

    setPredictionsByMode((p) => ({ ...p, [mode]: nextPred }));
    setSequenceByMode((p) => ({
      ...p,
      [mode]: [...p[mode], nextPred.size].slice(-18),
    }));

    playSyncChime(settings.soundEnabled);
    setShowEditModal(false);

    const clean = rawDigits.replace(/\D/g, '').slice(-12);
    void recordUserActivity(
      'Sequence Input',
      `Sequence [${clean}] → ${nextPred.size} ${nextPred.number}`
    );
  };

  const handleResetAll = () => {
    setRounds1m(createInitialRounds('1m'));
    setRounds30s(createInitialRounds('30s'));
    setPredictionsByMode({
      '1m': INITIAL_PREDICTION,
      '30s': INITIAL_PREDICTION,
    });
    setSequenceByMode({
      '1m': ['Small', 'Small', 'Big', 'Big', 'Big', 'Small', 'Big', 'Small'],
      '30s': ['Big', 'Small', 'Small', 'Big', 'Big', 'Small', 'Small', 'Big'],
    });
    setSettings(DEFAULT_SETTINGS);
  };

  const sessionStats = useMemo(() => {
    const all = [...rounds1m, ...rounds30s].filter((r) => r.predictedColor);
    const hits = all.filter((r) => r.predictedColor === r.color).length;
    const rate = all.length > 0 ? Math.round((hits / all.length) * 100) : 0;
    return { total: rounds1m.length + rounds30s.length, rate };
  }, [rounds1m, rounds30s]);

  // 1. /admin Route
  if (isAdminPath(pathname)) {
    return (
      <div className="relative min-h-screen text-white">
        <CosmicBackground />
        <AdminPage onBackToApp={() => navigateTo('/')} />
      </div>
    );
  }

  // 2. Login / Registration Gate
  if (!authToken || !authUser) {
    return (
      <div className="relative min-h-screen text-white">
        <CosmicBackground />
        {bannedBanner && (
          <div className="relative z-20 mx-auto max-w-md px-4 pt-4">
            <div className="rounded-xl bg-rose-500/20 border border-rose-500/50 px-4 py-3 text-xs font-semibold text-rose-200 text-center">
              {bannedBanner}
            </div>
          </div>
        )}
        <AuthPage
          onAuthenticated={(token, user) => {
            setBannedBanner(null);
            setAuthToken(token);
            setAuthUser(user);
          }}
        />
      </div>
    );
  }

  // 3. Main Authenticated l7Prediction Dashboard (without History)
  return (
    <div className="relative min-h-screen text-white">
      <CosmicBackground />

      <div className="relative z-10 mx-auto max-w-xl lg:max-w-3xl px-3.5 sm:px-6 pt-2 pb-24 space-y-3.5">
        <Header
          liveMode={settings.liveMode}
          onToggleLive={() => handleUpdateSettings({ liveMode: !settings.liveMode })}
          onOpenSettings={() => setShowSettingsModal(true)}
        />

        <OwnerBanner />

        <TopSegmentedTabs activeTab={activeTab} onSelectTab={setActiveTab} />

        {activeTab === 'home' && (
          <main className="space-y-3.5">
            <ModeSelector
              mode={mode}
              onSelectMode={setMode}
              secondsRemaining1m={timers.m1}
              secondsRemaining30s={timers.m30}
            />

            <AnalyzeSyncButton isSyncing={isSyncing} onSync={handleAnalyzeSync} />

            <ResultsAndPrediction
              last4Rounds={last4Rounds}
              prediction={prediction}
              syncedAtLabel={syncedAtLabel}
              recentSequence={recentSequence}
              onEditLast4={() => setShowEditModal(true)}
            />

            <ColorProbabilityCard probabilities={prediction.probabilities} />

            <PredictionTrendChart rounds={activeRounds} />
          </main>
        )}

        {activeTab === 'analysis' && (
          <main className="space-y-3.5">
            <ModeSelector
              mode={mode}
              onSelectMode={setMode}
              secondsRemaining1m={timers.m1}
              secondsRemaining30s={timers.m30}
            />
            <AnalysisView
              rounds={activeRounds}
              mode={mode}
              prediction={prediction}
              colorRule={settings.colorRule}
            />
          </main>
        )}

        {activeTab === 'account' && (
          <main>
            <AccountView
              authUser={authUser}
              settings={settings}
              onUpdateSettings={handleUpdateSettings}
              totalPredictions={sessionStats.total}
              accuracyRate={sessionStats.rate}
              onResetAll={handleResetAll}
              onLogout={() => {
                setAuthToken(null);
                setAuthUser(null);
              }}
            />
          </main>
        )}
      </div>

      <BottomNav activeTab={activeTab} onSelectTab={setActiveTab} />

      {showEditModal && (
        <EditResultsModal
          last4Rounds={last4Rounds}
          colorRule={settings.colorRule}
          onSaveDigits={handleSaveLast4}
          onSaveSequence={handleSaveSequence}
          onClose={() => setShowEditModal(false)}
        />
      )}

      {showSettingsModal && (
        <SettingsModal
          settings={settings}
          onUpdateSettings={handleUpdateSettings}
          onClose={() => setShowSettingsModal(false)}
        />
      )}
    </div>
  );
}
