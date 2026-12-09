import {
  AchievementBadge,
  AppData,
  Book,
  NoteEntry,
  RANK_LADDER,
  RankTier,
  ReaderProfile,
  ReadingSession,
  SRS_INTERVAL_DAYS,
} from '../types/reading';

const DAY_MS = 24 * 60 * 60 * 1000;

export function getLocalDateString(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getPreviousLocalDateString(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() - 1);
  return getLocalDateString(dt);
}

export function addLocalDays(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  return getLocalDateString(dt);
}

export function normalizeAuthorKey(name: string): string {
  return name.trim().replace(/\s+/g, ' ').toLowerCase();
}

export function isNoteDueToday(note: NoteEntry, todayStr = getLocalDateString()): boolean {
  if (!note.nextReviewDate) return true;
  return note.nextReviewDate <= todayStr;
}

export function getNextRememberIntervalDays(note: NoteEntry): number {
  const step = Math.max(0, Math.min(note.srsStep ?? 0, SRS_INTERVAL_DAYS.length - 1));
  return SRS_INTERVAL_DAYS[step];
}

export function scheduleNoteReview(
  note: NoteEntry,
  outcome: 'remember' | 'forgot',
  todayStr = getLocalDateString()
): NoteEntry {
  const now = Date.now();
  if (outcome === 'forgot') {
    return {
      ...note,
      srsStep: 0,
      nextReviewDate: addLocalDays(todayStr, 1),
      lastRecalledAt: now,
      updatedAt: now,
    };
  }

  const currentStep = Math.max(0, Math.min(note.srsStep ?? 0, SRS_INTERVAL_DAYS.length - 1));
  const intervalDays = SRS_INTERVAL_DAYS[currentStep];
  const nextStep = Math.min(currentStep + 1, SRS_INTERVAL_DAYS.length - 1);

  return {
    ...note,
    srsStep: nextStep,
    nextReviewDate: addLocalDays(todayStr, intervalDays),
    lastRecalledAt: now,
    updatedAt: now,
  };
}

export const DAILY_XP_GOAL = 500;

export function syncDailyXpForDate(
  profile: ReaderProfile,
  todayStr = getLocalDateString()
): ReaderProfile {
  if (profile.dailyXpDate === todayStr) {
    return profile;
  }
  return {
    ...profile,
    dailyXp: 0,
    dailyXpDate: todayStr,
  };
}

export function formatShortDate(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function formatFullDate(timestamp: number): string {
  return new Date(timestamp).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function getCompletionPercent(book: Book): number {
  if (!book.totalPages || book.totalPages <= 0) return 0;
  return Math.min(100, Math.max(0, Math.round((book.currentPage / book.totalPages) * 100)));
}

export function isBookCompleted(book: Book): boolean {
  return book.totalPages > 0 && book.currentPage >= book.totalPages;
}

export interface ReadingPaceEstimate {
  pagesPerDay: number;
  daysLeft: number | null;
  estimatedFinishDate: string | null;
  isEstimatedDefault: boolean;
}

export function getBookPaceEstimate(
  book: Book,
  allSessions: ReadingSession[]
): ReadingPaceEstimate {
  const remainingPages = Math.max(0, book.totalPages - book.currentPage);
  if (remainingPages === 0) {
    return {
      pagesPerDay: 0,
      daysLeft: 0,
      estimatedFinishDate: book.completedAt ? formatFullDate(book.completedAt) : 'Completed',
      isEstimatedDefault: false,
    };
  }

  const bookSessions = allSessions.filter((s) => s.bookId === book.id && s.pagesRead > 0);
  const relevantSessions =
    bookSessions.length > 0
      ? bookSessions
      : allSessions.filter((s) => s.pagesRead > 0);

  let pagesPerDay = 25;
  let isEstimatedDefault = true;

  if (relevantSessions.length > 0) {
    const pagesByDate = new Map<string, number>();
    for (const s of relevantSessions) {
      pagesByDate.set(s.date, (pagesByDate.get(s.date) ?? 0) + s.pagesRead);
    }
    const activeDays = Math.max(1, pagesByDate.size);
    const totalPagesLogged = Array.from(pagesByDate.values()).reduce((sum, v) => sum + v, 0);
    pagesPerDay = Math.max(1, Math.round(totalPagesLogged / activeDays));
    isEstimatedDefault = false;
  }

  const daysLeft = Math.max(1, Math.ceil(remainingPages / pagesPerDay));
  const finishTs = Date.now() + daysLeft * DAY_MS;

  return {
    pagesPerDay,
    daysLeft,
    estimatedFinishDate: formatFullDate(finishTs),
    isEstimatedDefault,
  };
}

export interface LiveSpeedMetrics {
  pagesPerHour: number;
  minutesPerPage: number;
  dailyAveragePages: number;
  totalPagesRead: number;
  totalMinutesRead: number;
  activeReadingDays: number;
}

export function computeLiveSpeedMetrics(sessions: ReadingSession[]): LiveSpeedMetrics {
  const totalPagesRead = sessions.reduce((acc, s) => acc + Math.max(0, s.pagesRead), 0);
  const totalSeconds = sessions.reduce((acc, s) => acc + Math.max(0, s.durationSeconds), 0);
  const totalMinutesRead = Math.round(totalSeconds / 60);

  const timedSessions = sessions.filter((s) => s.pagesRead > 0 && s.durationSeconds > 0);
  const timedPages = timedSessions.reduce((acc, s) => acc + s.pagesRead, 0);
  const timedSeconds = timedSessions.reduce((acc, s) => acc + s.durationSeconds, 0);

  const pagesPerHour =
    timedSeconds > 0 ? Math.round((timedPages / (timedSeconds / 3600)) * 10) / 10 : 0;
  const minutesPerPage =
    timedPages > 0 ? Math.round((timedSeconds / 60 / timedPages) * 10) / 10 : 0;

  const uniqueDays = new Set(
    sessions.filter((s) => s.pagesRead > 0).map((s) => s.date)
  );
  const activeReadingDays = uniqueDays.size;
  const dailyAveragePages =
    activeReadingDays > 0 ? Math.round((totalPagesRead / activeReadingDays) * 10) / 10 : 0;

  return {
    pagesPerHour,
    minutesPerPage,
    dailyAveragePages,
    totalPagesRead,
    totalMinutesRead,
    activeReadingDays,
  };
}

export interface DailyChartPoint {
  date: string; // YYYY-MM-DD
  shortLabel: string; // e.g., Dec 9
  pages: number;
  minutes: number;
  sessionsCount: number;
  cumulativePages: number;
}

export type AnalyticsTimeframe = '7d' | '30d' | 'all';

export function buildDailyAnalyticsSeries(
  sessions: ReadingSession[],
  timeframe: AnalyticsTimeframe,
  bookIdFilter: string | 'all'
): DailyChartPoint[] {
  const filtered =
    bookIdFilter === 'all'
      ? sessions
      : sessions.filter((s) => s.bookId === bookIdFilter);

  const map = new Map<string, { pages: number; seconds: number; count: number }>();
  for (const s of filtered) {
    const existing = map.get(s.date) ?? { pages: 0, seconds: 0, count: 0 };
    existing.pages += Math.max(0, s.pagesRead);
    existing.seconds += Math.max(0, s.durationSeconds);
    existing.count += 1;
    map.set(s.date, existing);
  }

  const today = new Date();
  const dates: string[] = [];

  if (timeframe === '7d' || timeframe === '30d') {
    const span = timeframe === '7d' ? 7 : 30;
    for (let i = span - 1; i >= 0; i--) {
      const dt = new Date(today);
      dt.setDate(today.getDate() - i);
      dates.push(getLocalDateString(dt));
    }
  } else {
    const sortedSessionDates = Array.from(map.keys()).sort();
    if (sortedSessionDates.length === 0) {
      for (let i = 6; i >= 0; i--) {
        const dt = new Date(today);
        dt.setDate(today.getDate() - i);
        dates.push(getLocalDateString(dt));
      }
    } else {
      const firstDateStr = sortedSessionDates[0];
      const [fy, fm, fd] = firstDateStr.split('-').map(Number);
      const start = new Date(fy, fm - 1, fd);
      const end = new Date(today.getFullYear(), today.getMonth(), today.getDate());
      const diffDays = Math.min(
        90,
        Math.max(6, Math.round((end.getTime() - start.getTime()) / DAY_MS))
      );
      for (let i = diffDays; i >= 0; i--) {
        const dt = new Date(end);
        dt.setDate(end.getDate() - i);
        dates.push(getLocalDateString(dt));
      }
    }
  }

  let runningCumulative = 0;
  return dates.map((date) => {
    const entry = map.get(date);
    const pages = entry?.pages ?? 0;
    const minutes = Math.round((entry?.seconds ?? 0) / 60);
    runningCumulative += pages;
    return {
      date,
      shortLabel: formatShortDate(date),
      pages,
      minutes,
      sessionsCount: entry?.count ?? 0,
      cumulativePages: runningCumulative,
    };
  });
}

export function getRankForXp(xp: number): RankTier {
  let current = RANK_LADDER[0];
  for (const tier of RANK_LADDER) {
    if (xp >= tier.minXp) {
      current = tier;
    }
  }
  return current;
}

export function getReaderLevel(xp: number): {
  level: number;
  xpIntoLevel: number;
  xpForNextLevel: number;
  percent: number;
} {
  // Smooth 250 XP per level progression for crisp RPG feedback
  const XP_PER_LEVEL = 250;
  const safeXp = Math.max(0, xp);
  const level = Math.floor(safeXp / XP_PER_LEVEL) + 1;
  const xpIntoLevel = safeXp % XP_PER_LEVEL;
  return {
    level,
    xpIntoLevel,
    xpForNextLevel: XP_PER_LEVEL,
    percent: Math.min(100, Math.round((xpIntoLevel / XP_PER_LEVEL) * 100)),
  };
}

export function calculateSessionXp(params: {
  pagesRead: number;
  durationSeconds: number;
  hasReflection: boolean;
  bookCompletedNow: boolean;
}): number {
  const pageXp = Math.max(0, params.pagesRead) * 8;
  const minuteXp = Math.floor(Math.max(0, params.durationSeconds) / 60) * 3;
  const baseSessionXp = params.pagesRead > 0 || params.durationSeconds >= 60 ? 15 : 5;
  const reflectionBonus = params.hasReflection ? 25 : 0;
  const completionBonus = params.bookCompletedNow ? 150 : 0;
  return baseSessionXp + pageXp + minuteXp + reflectionBonus + completionBonus;
}

export function computeUpdatedStreak(
  currentStreak: number,
  longestStreak: number,
  lastReadDate: string | null,
  todayStr = getLocalDateString()
): { currentStreak: number; longestStreak: number; lastReadDate: string } {
  if (!lastReadDate) {
    return {
      currentStreak: 1,
      longestStreak: Math.max(1, longestStreak),
      lastReadDate: todayStr,
    };
  }
  if (lastReadDate === todayStr) {
    const next = Math.max(1, currentStreak);
    return {
      currentStreak: next,
      longestStreak: Math.max(longestStreak, next),
      lastReadDate: todayStr,
    };
  }
  const yesterday = getPreviousLocalDateString(todayStr);
  if (lastReadDate === yesterday) {
    const next = currentStreak + 1;
    return {
      currentStreak: next,
      longestStreak: Math.max(longestStreak, next),
      lastReadDate: todayStr,
    };
  }
  return {
    currentStreak: 1,
    longestStreak: Math.max(longestStreak, 1),
    lastReadDate: todayStr,
  };
}

export function getActiveDisplayStreak(
  currentStreak: number,
  lastReadDate: string | null,
  todayStr = getLocalDateString()
): number {
  if (!lastReadDate || currentStreak <= 0) return 0;
  const yesterday = getPreviousLocalDateString(todayStr);
  if (lastReadDate === todayStr || lastReadDate === yesterday) {
    return currentStreak;
  }
  return 0;
}

export function evaluateAchievements(data: AppData): AchievementBadge[] {
  const sessionsCount = data.sessions.length;

  const bestStreak = Math.max(
    data.profile.longestStreak,
    getActiveDisplayStreak(data.profile.currentStreak, data.profile.lastReadDate)
  );

  // Max pages read in any single calendar day
  const pagesByDay = new Map<string, number>();
  for (const s of data.sessions) {
    pagesByDay.set(s.date, (pagesByDay.get(s.date) ?? 0) + Math.max(0, s.pagesRead));
  }
  const maxPagesInDay = Array.from(pagesByDay.values()).reduce(
    (max, pages) => Math.max(max, pages),
    0
  );

  const humanBehaviorQuotes = data.notes.filter((n) =>
    n.themeTags.some((t) => t.trim().toLowerCase() === 'human behavior')
  ).length;

  const completedBooksCount = data.books.filter(isBookCompleted).length;
  const recallCount = data.profile.recallCount ?? 0;

  return [
    {
      id: 'first_chapter',
      title: 'First Chapter',
      description: 'Log your very first reading session to ignite the studio',
      unlocked: sessionsCount >= 1,
      progressLabel: `${Math.min(sessionsCount, 1)}/1 session`,
      progressPercent: sessionsCount >= 1 ? 100 : 0,
    },
    {
      id: 'streak_7',
      title: '7-Day Streak',
      description: 'Read 7 consecutive days without breaking the flame',
      unlocked: bestStreak >= 7,
      progressLabel: `${Math.min(bestStreak, 7)}/7 days`,
      progressPercent: Math.min(100, Math.round((bestStreak / 7) * 100)),
    },
    {
      id: 'hundred_pages_day',
      title: '100 Pages in a Day',
      description: 'Log 100 or more pages within a single calendar day',
      unlocked: maxPagesInDay >= 100,
      progressLabel: `${Math.min(maxPagesInDay, 100)}/100 pages`,
      progressPercent: Math.min(100, Math.round((maxPagesInDay / 100) * 100)),
    },
    {
      id: 'human_nature_observer',
      title: 'Human Nature Observer',
      description: 'Collect 3+ quotations in the Human Behavior Quote Box',
      unlocked: humanBehaviorQuotes >= 3,
      progressLabel: `${Math.min(humanBehaviorQuotes, 3)}/3 quotes`,
      progressPercent: Math.min(100, Math.round((humanBehaviorQuotes / 3) * 100)),
    },
    {
      id: 'five_books_completed',
      title: '5 Books Completed',
      description: 'Earn the Journey Completed stamp on 5 full books',
      unlocked: completedBooksCount >= 5,
      progressLabel: `${Math.min(completedBooksCount, 5)}/5 books`,
      progressPercent: Math.min(100, Math.round((completedBooksCount / 5) * 100)),
    },
    {
      id: 'memory_master',
      title: 'Memory Master',
      description: 'Recall 10+ quotations through Spaced Repetition reviews',
      unlocked: recallCount >= 10,
      progressLabel: `${Math.min(recallCount, 10)}/10 recalls`,
      progressPercent: Math.min(100, Math.round((recallCount / 10) * 100)),
    },
  ];
}

export function formatDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatReadableDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  if (safe < 60) return `${safe}s`;
  const hrs = Math.floor(safe / 3600);
  const mins = Math.round((safe % 3600) / 60);
  if (hrs === 0) return `${mins} min`;
  if (mins === 0) return `${hrs} hr`;
  return `${hrs} hr ${mins} min`;
}
