import { useCallback, useEffect, useMemo, useState } from 'react';
import { ALL_CARDS, buildNotificationPreview, getCardByCode } from '../data';
import type {
  ActiveNotificationItem,
  ElementProgress,
  ExamRecord,
  HistoryEntry,
  NotificationSettings,
  SectionId,
  StudyMode,
} from '../types/study';

const STORAGE_KEY = 'obshchestvo30_ege2027_state_v1';

interface PersistedState {
  progress: Record<string, ElementProgress>;
  favorites: string[];
  history: HistoryEntry[];
  examRecords: ExamRecord[];
  /** Non-repeating cycle queues */
  studySeenQueue: string[];
  notificationSeenQueue: string[];
  notificationSettings: NotificationSettings;
  nextNotificationAt: number;
  theme: 'light' | 'dark';
}

const DEFAULT_SETTINGS: NotificationSettings = {
  enabled: true,
  intervalMinutes: 30,
  startHour: 8,
  endHour: 22,
  activeSections: [1, 2, 3, 4, 5],
  activeKinds: ['concept', 'theory', 'example', 'legal_fact', 'economic_law', 'comparison', 'selfcheck'],
};

function createEmptyProgress(code: string): ElementProgress {
  return {
    code,
    views: 0,
    knownCount: 0,
    reviewCount: 0,
    quizCorrect: 0,
    quizWrong: 0,
    lastStudiedAt: null,
  };
}

function loadState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      const intervalMs = (parsed.notificationSettings?.intervalMinutes ?? 30) * 60 * 1000;
      return {
        progress: parsed.progress ?? {},
        favorites: parsed.favorites ?? [],
        history: parsed.history ?? [],
        examRecords: parsed.examRecords ?? [],
        studySeenQueue: parsed.studySeenQueue ?? [],
        notificationSeenQueue: parsed.notificationSeenQueue ?? [],
        notificationSettings: { ...DEFAULT_SETTINGS, ...(parsed.notificationSettings ?? {}) },
        nextNotificationAt:
          parsed.nextNotificationAt && parsed.nextNotificationAt > Date.now()
            ? parsed.nextNotificationAt
            : Date.now() + intervalMs,
        theme: parsed.theme === 'dark' ? 'dark' : 'light',
      };
    }
  } catch {
    // Fallback to clean state if storage is unavailable
  }

  return {
    progress: {},
    favorites: [],
    history: [],
    examRecords: [],
    studySeenQueue: [],
    notificationSeenQueue: [],
    notificationSettings: DEFAULT_SETTINGS,
    nextNotificationAt: Date.now() + 30 * 60 * 1000,
    theme: 'light',
  };
}

export function computeMasteryPercent(p?: ElementProgress): number {
  if (!p) return 0;
  const totalQuiz = p.quizCorrect + p.quizWrong;
  const totalSelf = p.knownCount + p.reviewCount;
  if (totalQuiz === 0 && totalSelf === 0) {
    return p.views > 0 ? 15 : 0;
  }
  const quizScore = totalQuiz > 0 ? (p.quizCorrect / totalQuiz) * 65 : 0;
  const selfScore = totalSelf > 0 ? (p.knownCount / totalSelf) * 35 : p.views > 0 ? 15 : 0;
  const weight = (totalQuiz > 0 ? 65 : 0) + (totalSelf > 0 ? 35 : p.views > 0 ? 15 : 0);
  if (weight === 0) return 0;
  const normalized = Math.round(((quizScore + selfScore) / weight) * 100);
  // Require at least 1 correct quiz or 2 self-confirmations for 100%
  if (normalized === 100 && p.quizCorrect === 0 && p.knownCount < 2) {
    return 75;
  }
  return Math.max(0, Math.min(100, normalized));
}

export function isWeakElement(p?: ElementProgress): boolean {
  if (!p) return false;
  if (p.quizWrong > 0 && p.quizWrong >= p.quizCorrect) return true;
  if (p.reviewCount > p.knownCount) return true;
  const mastery = computeMasteryPercent(p);
  return (p.quizWrong > 0 || p.reviewCount > 0) && mastery < 65;
}

export function useStudyStore() {
  const [state, setState] = useState<PersistedState>(() => loadState());
  const [activeNotification, setActiveNotification] = useState<ActiveNotificationItem | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [browserPermission, setBrowserPermission] = useState<NotificationPermission>(() => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      return window.Notification.permission;
    }
    return 'default';
  });

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (state.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.theme]);

  // Persist to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors
    }
  }, [state]);

  const triggerStudyNotification = useCallback((ignoreQuietHours = false) => {
    setState((prev) => {
      const currentHour = new Date().getHours();
      const { startHour, endHour, activeSections, activeKinds, intervalMinutes } = prev.notificationSettings;
      const inWindow =
        startHour <= endHour
          ? currentHour >= startHour && currentHour < endHour
          : currentHour >= startHour || currentHour < endHour;

      const nextTs = Date.now() + intervalMinutes * 60 * 1000;

      if (!ignoreQuietHours && !inWindow) {
        return { ...prev, nextNotificationAt: nextTs };
      }

      const eligibleCards = ALL_CARDS.filter((c) => activeSections.includes(c.sectionId));
      const pool = eligibleCards.length > 0 ? eligibleCards : ALL_CARDS;
      let unseen = pool.filter((c) => !prev.notificationSeenQueue.includes(c.code));
      let nextQueue = [...prev.notificationSeenQueue];

      // Reset cycle ONLY after every available card has been shown
      if (unseen.length === 0) {
        unseen = pool;
        nextQueue = [];
      }

      const chosen = unseen[Math.floor(Math.random() * unseen.length)];
      nextQueue.push(chosen.code);

      const preview = buildNotificationPreview(chosen, activeKinds);
      const item: ActiveNotificationItem = {
        id: `${Date.now()}-${chosen.code}`,
        code: chosen.code,
        kind: preview.kind,
        title: preview.title,
        body: preview.body,
        createdAt: new Date().toISOString(),
      };

      setActiveNotification(item);

      // Fire native Browser/PWA Notification if permitted
      if (typeof window !== 'undefined' && 'Notification' in window && window.Notification.permission === 'granted') {
        try {
          const notif = new window.Notification(item.title, {
            body: item.body,
            icon: '/pwa-192x192.png',
            badge: '/pwa-192x192.png',
            tag: 'obshchestvo30-card',
          });
          notif.onclick = () => {
            window.focus();
            notif.close();
          };
        } catch {
          // Fallback to in-app banner already set above
        }
      }

      const historyItem: HistoryEntry = {
        id: `notif-${Date.now()}`,
        code: chosen.code,
        mode: 'notification',
        timestamp: new Date().toISOString(),
        outcome: 'viewed',
      };

      return {
        ...prev,
        notificationSeenQueue: nextQueue,
        nextNotificationAt: nextTs,
        history: [historyItem, ...prev.history].slice(0, 250),
      };
    });
  }, []);

  // 1-second timer tick for live countdown and automatic 30-min notifications
  useEffect(() => {
    const id = window.setInterval(() => {
      const now = Date.now();
      setNowMs(now);
      if (state.notificationSettings.enabled && now >= state.nextNotificationAt) {
        triggerStudyNotification(false);
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [state.notificationSettings.enabled, state.nextNotificationAt, triggerStudyNotification]);

  const requestNotificationPermission = useCallback(async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      return 'denied' as NotificationPermission;
    }
    const result = await window.Notification.requestPermission();
    setBrowserPermission(result);
    return result;
  }, []);

  const toggleTheme = useCallback(() => {
    setState((prev) => ({ ...prev, theme: prev.theme === 'dark' ? 'light' : 'dark' }));
  }, []);

  const toggleFavorite = useCallback((code: string) => {
    setState((prev) => {
      const exists = prev.favorites.includes(code);
      return {
        ...prev,
        favorites: exists ? prev.favorites.filter((c) => c !== code) : [code, ...prev.favorites],
      };
    });
  }, []);

  const markCardOutcome = useCallback(
    (code: string, outcome: 'viewed' | 'known' | 'needs_review', mode: StudyMode = 'study') => {
      const nowIso = new Date().toISOString();
      setState((prev) => {
        const current = prev.progress[code] ?? createEmptyProgress(code);
        const updated: ElementProgress = {
          ...current,
          views: current.views + 1,
          knownCount: outcome === 'known' ? current.knownCount + 1 : current.knownCount,
          reviewCount: outcome === 'needs_review' ? current.reviewCount + 1 : current.reviewCount,
          lastStudiedAt: nowIso,
        };

        const seenQueue = prev.studySeenQueue.includes(code)
          ? prev.studySeenQueue
          : [...prev.studySeenQueue, code];

        const historyEntry: HistoryEntry = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          code,
          mode,
          timestamp: nowIso,
          outcome,
        };

        return {
          ...prev,
          progress: { ...prev.progress, [code]: updated },
          studySeenQueue: seenQueue,
          history: [historyEntry, ...prev.history].slice(0, 250),
        };
      });
    },
    []
  );

  const recordQuizAnswer = useCallback(
    (code: string, isCorrect: boolean, mode: StudyMode | 'exam' = 'exam') => {
      const nowIso = new Date().toISOString();
      setState((prev) => {
        const current = prev.progress[code] ?? createEmptyProgress(code);
        const updated: ElementProgress = {
          ...current,
          views: current.views + 1,
          quizCorrect: isCorrect ? current.quizCorrect + 1 : current.quizCorrect,
          quizWrong: isCorrect ? current.quizWrong : current.quizWrong + 1,
          lastStudiedAt: nowIso,
        };

        const historyEntry: HistoryEntry = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          code,
          mode,
          timestamp: nowIso,
          outcome: isCorrect ? 'quiz_correct' : 'quiz_wrong',
        };

        return {
          ...prev,
          progress: { ...prev.progress, [code]: updated },
          history: [historyEntry, ...prev.history].slice(0, 250),
        };
      });
    },
    []
  );

  const saveExamRecord = useCallback((record: Omit<ExamRecord, 'id' | 'date'>) => {
    setState((prev) => ({
      ...prev,
      examRecords: [
        {
          ...record,
          id: `exam-${Date.now()}`,
          date: new Date().toISOString(),
        },
        ...prev.examRecords,
      ].slice(0, 50),
    }));
  }, []);

  const updateNotificationSettings = useCallback((patch: Partial<NotificationSettings>) => {
    setState((prev) => {
      const merged = { ...prev.notificationSettings, ...patch };
      const resetTimer = patch.intervalMinutes !== undefined || patch.enabled === true;
      return {
        ...prev,
        notificationSettings: merged,
        nextNotificationAt: resetTimer
          ? Date.now() + merged.intervalMinutes * 60 * 1000
          : prev.nextNotificationAt,
      };
    });
  }, []);

  const pickNextNonRepeatingCode = useCallback(
    (mode: StudyMode, sectionFilter: SectionId | 'all', currentCode?: string): string => {
      const bySection =
        sectionFilter === 'all'
          ? ALL_CARDS
          : ALL_CARDS.filter((c) => c.sectionId === sectionFilter);

      let candidates = bySection;

      if (mode === 'weakspots') {
        const weak = bySection.filter((c) => isWeakElement(state.progress[c.code]));
        if (weak.length > 0) candidates = weak;
      } else if (mode === 'review') {
        const reviewed = bySection.filter((c) => {
          const p = state.progress[c.code];
          return p && (p.views > 0 || p.quizWrong > 0 || p.reviewCount > 0);
        });
        if (reviewed.length > 0) {
          // Prioritize items with errors or review marks
          const needsWork = reviewed.filter((c) => {
            const p = state.progress[c.code];
            return p && (p.reviewCount > 0 || p.quizWrong > 0);
          });
          candidates = needsWork.length > 0 ? needsWork : reviewed;
        }
      }

      const unseen = candidates.filter(
        (c) => !state.studySeenQueue.includes(c.code) && c.code !== currentCode
      );

      if (unseen.length > 0) {
        const picked = unseen[Math.floor(Math.random() * unseen.length)];
        return picked.code;
      }

      // Full cycle completed for current pool: reset seen queue for these codes
      if (mode === 'study' || mode === 'ege') {
        const candidateCodes = new Set(candidates.map((c) => c.code));
        setState((prev) => ({
          ...prev,
          studySeenQueue: prev.studySeenQueue.filter((c) => !candidateCodes.has(c)),
        }));
      }

      const withoutCurrent = candidates.filter((c) => c.code !== currentCode);
      const pool = withoutCurrent.length > 0 ? withoutCurrent : candidates;
      return pool[Math.floor(Math.random() * pool.length)]?.code ?? '1.1';
    },
    [state.progress, state.studySeenQueue]
  );

  const resetProgress = useCallback(() => {
    setState((prev) => ({
      ...prev,
      progress: {},
      history: [],
      examRecords: [],
      studySeenQueue: [],
      notificationSeenQueue: [],
    }));
  }, []);

  const weakSpotCodes = useMemo(
    () => ALL_CARDS.filter((c) => isWeakElement(state.progress[c.code])).map((c) => c.code),
    [state.progress]
  );

  const studiedCount = useMemo(
    () => ALL_CARDS.filter((c) => (state.progress[c.code]?.views ?? 0) > 0).length,
    [state.progress]
  );

  const overallMastery = useMemo(() => {
    const sum = ALL_CARDS.reduce((acc, c) => acc + computeMasteryPercent(state.progress[c.code]), 0);
    return Math.round(sum / ALL_CARDS.length);
  }, [state.progress]);

  const secondsUntilNextNotification = Math.max(
    0,
    Math.floor((state.nextNotificationAt - nowMs) / 1000)
  );

  const dismissNotification = useCallback(() => {
    setActiveNotification(null);
  }, []);

  return {
    state,
    theme: state.theme,
    progress: state.progress,
    favorites: state.favorites,
    history: state.history,
    examRecords: state.examRecords,
    notificationSettings: state.notificationSettings,
    studySeenCount: state.studySeenQueue.length,
    notificationSeenCount: state.notificationSeenQueue.length,
    weakSpotCodes,
    studiedCount,
    overallMastery,
    activeNotification,
    secondsUntilNextNotification,
    browserPermission,
    getCardByCode,
    toggleTheme,
    toggleFavorite,
    markCardOutcome,
    recordQuizAnswer,
    saveExamRecord,
    updateNotificationSettings,
    pickNextNonRepeatingCode,
    triggerStudyNotification,
    requestNotificationPermission,
    dismissNotification,
    resetProgress,
  };
}
