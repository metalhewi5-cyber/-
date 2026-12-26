import type {OperationId, SessionRecord, TrainerSettings} from '../types';

const SETTINGS_KEY = 'mental_math_settings_v1';
const HISTORY_KEY = 'mental_math_history_v1';
const MAX_HISTORY_ITEMS = 100;

export const DEFAULT_SETTINGS: TrainerSettings = {
  levelId: '2',
  selectedOps: ['add', 'sub', 'mul', 'div'],
  modeId: '10',
  explainOnError: true,
  pauseBlitzOnExplain: true,
  showNumpad: false,
};

export function loadSettings(): TrainerSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<TrainerSettings>;
    const validOps: OperationId[] = ['add', 'sub', 'mul', 'div', 'sq', 'sqrt', 'pct'];
    const selectedOps = Array.isArray(parsed.selectedOps)
      ? parsed.selectedOps.filter((op): op is OperationId => validOps.includes(op))
      : DEFAULT_SETTINGS.selectedOps;

    return {
      levelId: typeof parsed.levelId === 'string' ? parsed.levelId : DEFAULT_SETTINGS.levelId,
      selectedOps: selectedOps.length > 0 ? selectedOps : DEFAULT_SETTINGS.selectedOps,
      modeId: typeof parsed.modeId === 'string' ? parsed.modeId : DEFAULT_SETTINGS.modeId,
      explainOnError:
        typeof parsed.explainOnError === 'boolean'
          ? parsed.explainOnError
          : DEFAULT_SETTINGS.explainOnError,
      pauseBlitzOnExplain:
        typeof parsed.pauseBlitzOnExplain === 'boolean'
          ? parsed.pauseBlitzOnExplain
          : DEFAULT_SETTINGS.pauseBlitzOnExplain,
      showNumpad:
        typeof parsed.showNumpad === 'boolean' ? parsed.showNumpad : DEFAULT_SETTINGS.showNumpad,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: TrainerSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function loadHistory(): SessionRecord[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed as SessionRecord[];
  } catch {
    return [];
  }
}

export function saveSessionToHistory(record: SessionRecord): SessionRecord[] {
  const existing = loadHistory();
  const next = [record, ...existing].slice(0, MAX_HISTORY_ITEMS);
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors cleanly
  }
  return next;
}

export function clearHistory(): void {
  try {
    localStorage.removeItem(HISTORY_KEY);
  } catch {
    // Ignore
  }
}

export interface AggregateStats {
  totalSessions: number;
  totalSolved: number;
  totalCorrect: number;
  overallAccuracy: number;
  bestStreak: number;
  avgTimeSec: number;
  bestBlitz: number;
}

export function computeAggregateStats(history: SessionRecord[]): AggregateStats {
  if (history.length === 0) {
    return {
      totalSessions: 0,
      totalSolved: 0,
      totalCorrect: 0,
      overallAccuracy: 0,
      bestStreak: 0,
      avgTimeSec: 0,
      bestBlitz: 0,
    };
  }

  let totalSolved = 0;
  let totalCorrect = 0;
  let totalTime = 0;
  let bestStreak = 0;
  let bestBlitz = 0;

  for (const s of history) {
    totalSolved += s.answered;
    totalCorrect += s.correct;
    totalTime += s.totalTimeSec;
    if (s.bestStreak > bestStreak) bestStreak = s.bestStreak;
    if (s.modeId === 'blitz60' && s.correct > bestBlitz) bestBlitz = s.correct;
  }

  return {
    totalSessions: history.length,
    totalSolved,
    totalCorrect,
    overallAccuracy: totalSolved > 0 ? Math.round((totalCorrect / totalSolved) * 100) : 0,
    bestStreak,
    avgTimeSec: totalSolved > 0 ? totalTime / totalSolved : 0,
    bestBlitz,
  };
}
