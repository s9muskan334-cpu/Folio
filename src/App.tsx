import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BookMarked,
  Clock,
  Layers,
  Plus,
  Settings,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  ActiveTimerState,
  AppData,
  AuthorProfile,
  Book,
  BookGenre,
  CharacterEntry,
  NoteEntry,
  ReadingSession,
  SessionRewardSummary,
} from './types/reading';
import {
  createEmptyAppData,
  createStarterAppData,
  loadActiveTimer,
  loadAppData,
  saveActiveTimer,
  saveAppData,
} from './utils/storage';
import {
  addLocalDays,
  calculateSessionXp,
  computeUpdatedStreak,
  formatDuration,
  getLocalDateString,
  getRankForXp,
  getReaderLevel,
  normalizeAuthorKey,
  scheduleNoteReview,
  syncDailyXpForDate,
} from './utils/readingMath';
import { soundEngine } from './utils/soundEngine';
import { BookshelfView } from './components/BookshelfView';
import { BookDetailView } from './components/BookDetailView';
import { BookOpeningStage, SpineRect } from './components/BookOpeningStage';
import { AuthorProfileView } from './components/AuthorProfileView';
import { ThemeVaultView } from './components/ThemeVaultView';
import { SettingsView } from './components/SettingsView';
import { AddEditBookModal } from './components/AddEditBookModal';
import { LogSessionModal } from './components/LogSessionModal';
import { RewardToast } from './components/RewardToast';
import { MusicPlayerBar } from './components/MusicPlayerBar';
import { NeonSoundwave } from './components/NeonSoundwave';
import { XpParticleBurst } from './components/XpParticleBurst';
import { OfflineIndicator } from './components/PWAInstallButton';

type MainTab = 'bookshelf' | 'vault' | 'settings';

interface BookTransitionState {
  book: Book;
  mode: 'opening' | 'closing';
  originRect: SpineRect | null;
}

function createId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function computeFreshElapsed(timer: ActiveTimerState, now: number): number {
  if (!timer.bookId) return 0;
  if (timer.isRunning && timer.startedAt) {
    return (
      timer.accumulatedSeconds +
      Math.max(0, Math.floor((now - timer.startedAt) / 1000))
    );
  }
  return timer.accumulatedSeconds;
}

function queryLiveSpineRect(bookId: string): SpineRect | null {
  if (typeof document === 'undefined') return null;
  const el = document.querySelector<HTMLElement>(`[data-book-spine-id="${bookId}"]`);
  if (!el) return null;
  const rect = el.getBoundingClientRect();
  if (!rect.width || !rect.height) return null;
  return {
    left: rect.left,
    top: rect.top,
    width: rect.width,
    height: rect.height,
  };
}

export default function App() {
  const [data, setData] = useState<AppData | null>(null);
  const [activeTab, setActiveTab] = useState<MainTab>('bookshelf');
  const [selectedBookId, setSelectedBookId] = useState<string | null>(null);
  const [selectedAuthorName, setSelectedAuthorName] = useState<string | null>(null);
  const [vaultInitialBox, setVaultInitialBox] = useState<string | null>(null);

  const [bookTransition, setBookTransition] = useState<BookTransitionState | null>(null);
  const [settledBookId, setSettledBookId] = useState<string | null>(null);
  const [xpBurstKey, setXpBurstKey] = useState(0);

  const [bookModalOpen, setBookModalOpen] = useState(false);
  const [editingBook, setEditingBook] = useState<Book | null>(null);

  const [activeTimer, setActiveTimer] = useState<ActiveTimerState>(() => loadActiveTimer());
  const [nowTick, setNowTick] = useState(() => Date.now());
  const [todayStr, setTodayStr] = useState(() => getLocalDateString());

  const [sessionModalState, setSessionModalState] = useState<{
    book: Book;
    durationSeconds: number;
  } | null>(null);
  const [rewardToast, setRewardToast] = useState<SessionRewardSummary | null>(null);

  // Hydrate offline data
  useEffect(() => {
    let mounted = true;
    loadAppData().then((loaded) => {
      if (!mounted) return;
      const currentToday = getLocalDateString();
      setTodayStr(currentToday);
      soundEngine.setMuted(loaded.profile.soundMuted);
      setData({
        ...loaded,
        profile: syncDailyXpForDate(loaded.profile, currentToday),
      });
    });
    return () => {
      mounted = false;
    };
  }, []);

  // Automatic Midnight Daily XP Reset & Calendar Day Sync (on load, resume, focus, or crossing 12:00 AM)
  useEffect(() => {
    const checkCalendarDay = () => {
      const currentToday = getLocalDateString();
      setTodayStr((prev) => (prev === currentToday ? prev : currentToday));
      setData((prev) => {
        if (!prev || prev.profile.dailyXpDate === currentToday) return prev;
        return {
          ...prev,
          profile: syncDailyXpForDate(prev.profile, currentToday),
        };
      });
    };

    const intervalId = window.setInterval(checkCalendarDay, 30000);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        checkCalendarDay();
      }
    };

    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('focus', checkCalendarDay);
    window.addEventListener('pageshow', checkCalendarDay);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('focus', checkCalendarDay);
      window.removeEventListener('pageshow', checkCalendarDay);
    };
  }, []);

  // Persist app data & sound preference
  useEffect(() => {
    if (!data) return;
    soundEngine.setMuted(data.profile.soundMuted);
    saveAppData(data);
  }, [data]);

  // Persist timestamp-based timer state
  useEffect(() => {
    saveActiveTimer(activeTimer);
  }, [activeTimer]);

  // Background-safe timestamp ticker: refreshes immediately on visibilitychange/focus
  useEffect(() => {
    if (!activeTimer.isRunning) return;
    const syncNow = () => setNowTick(Date.now());
    syncNow();

    const intervalId = window.setInterval(syncNow, 500);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        syncNow();
      }
    };

    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('focus', syncNow);
    window.addEventListener('pageshow', syncNow);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('focus', syncNow);
      window.removeEventListener('pageshow', syncNow);
    };
  }, [activeTimer.isRunning]);

  useEffect(() => {
    if (!rewardToast) return;
    const id = window.setTimeout(() => setRewardToast(null), 6500);
    return () => window.clearTimeout(id);
  }, [rewardToast]);

  const elapsedSeconds = useMemo(
    () => computeFreshElapsed(activeTimer, nowTick),
    [activeTimer, nowTick]
  );

  const selectedBook = useMemo(() => {
    if (!data || !selectedBookId) return null;
    return data.books.find((b) => b.id === selectedBookId) ?? null;
  }, [data, selectedBookId]);

  const timerBook = useMemo(() => {
    if (!data || !activeTimer.bookId) return null;
    return data.books.find((b) => b.id === activeTimer.bookId) ?? null;
  }, [data, activeTimer.bookId]);

  // Multi-stage 3D Book-Opening Navigation
  const openBookView = useCallback(
    (bookId: string, originRect?: SpineRect) => {
      if (!data) return;
      const target = data.books.find((b) => b.id === bookId);
      if (!target) return;

      if (originRect) {
        setSelectedAuthorName(null);
        setActiveTab('bookshelf');
        setBookTransition({
          book: target,
          mode: 'opening',
          originRect,
        });
      } else {
        setSelectedAuthorName(null);
        setSelectedBookId(bookId);
        setActiveTab('bookshelf');
      }
    },
    [data]
  );

  // Reverse 3D Book-Closing Sequence back into its exact shelf slot
  const handleCloseBookToShelf = useCallback(() => {
    if (!selectedBook) {
      setSelectedBookId(null);
      return;
    }
    const closingBook = selectedBook;
    soundEngine.playPageFlip();
    setSelectedBookId(null);
    setActiveTab('bookshelf');

    // Measure the book's exact live shelf slot on the next animation frame
    window.requestAnimationFrame(() => {
      const liveRect = queryLiveSpineRect(closingBook.id);
      setBookTransition({
        book: closingBook,
        mode: 'closing',
        originRect: liveRect,
      });
    });
  }, [selectedBook]);

  const handleBookTransitionComplete = useCallback(() => {
    setBookTransition((current) => {
      if (!current) return null;
      if (current.mode === 'opening') {
        setSelectedBookId(current.book.id);
      } else {
        const returnedId = current.book.id;
        setSettledBookId(returnedId);
        window.setTimeout(() => {
          setSettledBookId((prev) => (prev === returnedId ? null : prev));
        }, 700);
      }
      return null;
    });
  }, []);

  const openAuthorView = useCallback((authorName: string) => {
    setBookTransition(null);
    setSelectedAuthorName(authorName);
    setSelectedBookId(null);
  }, []);

  const openVaultBox = useCallback((boxName: string) => {
    setBookTransition(null);
    setSelectedAuthorName(null);
    setSelectedBookId(null);
    setVaultInitialBox(boxName);
    setActiveTab('vault');
  }, []);

  // Timestamp-based Timer handlers
  const handleStartTimer = (bookId: string) => {
    const now = Date.now();
    setNowTick(now);
    setActiveTimer((prev) => {
      if (prev.bookId === bookId) {
        if (prev.isRunning) return prev;
        return {
          bookId,
          isRunning: true,
          accumulatedSeconds: prev.accumulatedSeconds,
          startedAt: now,
        };
      }
      return {
        bookId,
        isRunning: true,
        accumulatedSeconds: 0,
        startedAt: now,
      };
    });
  };

  const handlePauseTimer = () => {
    const now = Date.now();
    setActiveTimer((prev) => {
      if (!prev.isRunning || !prev.startedAt) return prev;
      const added = Math.max(0, Math.floor((now - prev.startedAt) / 1000));
      return {
        ...prev,
        isRunning: false,
        accumulatedSeconds: prev.accumulatedSeconds + added,
        startedAt: null,
      };
    });
  };

  const handleResetTimer = () => {
    setActiveTimer({
      bookId: null,
      isRunning: false,
      accumulatedSeconds: 0,
      startedAt: null,
    });
  };

  const handleToggleMute = () => {
    if (!data) return;
    const nextMuted = !data.profile.soundMuted;
    soundEngine.setMuted(nextMuted);
    if (!nextMuted) {
      soundEngine.playWoodTap(1.1);
    }
    setData({
      ...data,
      profile: {
        ...data.profile,
        soundMuted: nextMuted,
      },
    });
  };

  const handleAddCustomBox = (boxName: string) => {
    if (!data) return;
    const cleaned = boxName.trim();
    if (!cleaned) return;
    const existing = data.profile.customBoxes ?? [];
    if (existing.some((b) => b.toLowerCase() === cleaned.toLowerCase())) return;
    setData({
      ...data,
      profile: {
        ...data.profile,
        customBoxes: [...existing, cleaned],
      },
    });
  };

  // Book CRUD
  const handleSaveBook = (payload: {
    id?: string;
    title: string;
    author: string;
    genre: BookGenre;
    totalPages: number;
    currentPage: number;
    coverImage?: string;
  }) => {
    if (!data) return;
    const now = Date.now();
    const isNowCompleted = payload.currentPage >= payload.totalPages;

    if (payload.id) {
      setData({
        ...data,
        books: data.books.map((b) => {
          if (b.id !== payload.id) return b;
          return {
            ...b,
            title: payload.title,
            author: payload.author,
            genre: payload.genre,
            totalPages: payload.totalPages,
            currentPage: payload.currentPage,
            coverImage: payload.coverImage,
            prediction: isNowCompleted ? '' : b.prediction,
            predictionUpdatedAt: isNowCompleted ? null : b.predictionUpdatedAt,
            completedAt: isNowCompleted ? b.completedAt ?? now : null,
            updatedAt: now,
          };
        }),
      });
    } else {
      const newBook: Book = {
        id: createId('book'),
        title: payload.title,
        author: payload.author,
        genre: payload.genre,
        totalPages: payload.totalPages,
        currentPage: payload.currentPage,
        coverImage: payload.coverImage,
        prediction: '',
        predictionUpdatedAt: null,
        closingReflection: '',
        closingReflectionUpdatedAt: null,
        createdAt: now,
        updatedAt: now,
        completedAt: isNowCompleted ? now : null,
      };
      setData({
        ...data,
        books: [newBook, ...data.books],
      });
      setSelectedAuthorName(null);
      setSelectedBookId(newBook.id);
      setActiveTab('bookshelf');
    }

    setBookModalOpen(false);
    setEditingBook(null);
  };

  const handleDeleteBook = (bookId: string) => {
    if (!data) return;
    soundEngine.playWoodTap(0.85);
    if (activeTimer.bookId === bookId) {
      handleResetTimer();
    }
    setData({
      ...data,
      books: data.books.filter((b) => b.id !== bookId),
      sessions: data.sessions.filter((s) => s.bookId !== bookId),
      characters: data.characters.filter((c) => c.bookId !== bookId),
      notes: data.notes.filter((n) => n.bookId !== bookId),
    });
    if (selectedBookId === bookId) {
      setSelectedBookId(null);
    }
  };

  const handleUpdatePrediction = (bookId: string, prediction: string) => {
    if (!data) return;
    const now = Date.now();
    setData({
      ...data,
      books: data.books.map((b) =>
        b.id === bookId
          ? {
              ...b,
              prediction,
              predictionUpdatedAt: prediction ? now : null,
              updatedAt: now,
            }
          : b
      ),
    });
  };

  const handleUpdateClosingReflection = (bookId: string, reflection: string) => {
    if (!data) return;
    const now = Date.now();
    setData({
      ...data,
      books: data.books.map((b) =>
        b.id === bookId
          ? {
              ...b,
              closingReflection: reflection,
              closingReflectionUpdatedAt: reflection ? now : null,
              updatedAt: now,
            }
          : b
      ),
    });
  };

  const handleMarkCompleted = (bookId: string) => {
    if (!data) return;
    const target = data.books.find((b) => b.id === bookId);
    if (!target) return;
    const now = Date.now();
    const remainingPages = Math.max(0, target.totalPages - target.currentPage);
    const xpEarned = calculateSessionXp({
      pagesRead: remainingPages,
      durationSeconds: 0,
      hasReflection: false,
      bookCompletedNow: true,
    });
    const today = getLocalDateString();
    const syncedProfile = syncDailyXpForDate(data.profile, today);
    const prevRank = getRankForXp(syncedProfile.xp).name;
    const nextXp = syncedProfile.xp + xpEarned;
    const nextDailyXp = syncedProfile.dailyXp + xpEarned;
    const newRank = getRankForXp(nextXp).name;
    const streakUpdate = computeUpdatedStreak(
      syncedProfile.currentStreak,
      syncedProfile.longestStreak,
      syncedProfile.lastReadDate,
      today
    );

    const completionSession: ReadingSession = {
      id: createId('sess'),
      bookId: target.id,
      date: today,
      timestamp: now,
      durationSeconds: 0,
      startPage: target.currentPage,
      endPage: target.totalPages,
      pagesRead: remainingPages,
      xpEarned,
    };

    if (activeTimer.bookId === bookId) {
      handleResetTimer();
    }

    setData({
      ...data,
      books: data.books.map((b) =>
        b.id === bookId
          ? {
              ...b,
              currentPage: b.totalPages,
              prediction: '',
              predictionUpdatedAt: null,
              completedAt: now,
              updatedAt: now,
            }
          : b
      ),
      sessions: [completionSession, ...data.sessions],
      profile: {
        ...syncedProfile,
        xp: nextXp,
        dailyXp: nextDailyXp,
        dailyXpDate: today,
        currentStreak: streakUpdate.currentStreak,
        longestStreak: streakUpdate.longestStreak,
        lastReadDate: streakUpdate.lastReadDate,
      },
    });

    setXpBurstKey((k) => k + 1);
    setRewardToast({
      title: prevRank !== newRank ? `Rank Up — ${newRank}` : 'Journey Completed!',
      subtitle: target.title,
      xpEarned,
      pagesRead: remainingPages,
      streak: streakUpdate.currentStreak,
      rankedUp: prevRank !== newRank,
      bookCompleted: true,
    });
  };

  // Post-Session Logging (with XP Particle Burst!)
  const handleSaveSession = (payload: {
    endPage: number;
    durationSeconds: number;
    promptIndex: number;
    reflectionPrompt?: string;
    reflectionAnswer?: string;
    prediction?: string;
    closingReflection?: string;
  }) => {
    if (!data || !sessionModalState) return;
    const { book } = sessionModalState;
    const now = Date.now();
    const pagesRead = Math.max(0, payload.endPage - book.currentPage);
    const completedNow =
      payload.endPage >= book.totalPages && book.currentPage < book.totalPages;
    const isAt100 = payload.endPage >= book.totalPages;

    const xpEarned = calculateSessionXp({
      pagesRead,
      durationSeconds: payload.durationSeconds,
      hasReflection: Boolean(payload.reflectionAnswer),
      bookCompletedNow: completedNow,
    });

    const today = getLocalDateString();
    const syncedProfile = syncDailyXpForDate(data.profile, today);
    const prevRank = getRankForXp(syncedProfile.xp).name;
    const prevLevel = getReaderLevel(syncedProfile.xp).level;
    const nextXp = syncedProfile.xp + xpEarned;
    const nextDailyXp = syncedProfile.dailyXp + xpEarned;
    const newRank = getRankForXp(nextXp).name;
    const newLevel = getReaderLevel(nextXp).level;
    const rankedUp = prevRank !== newRank || newLevel > prevLevel;

    const streakUpdate = computeUpdatedStreak(
      syncedProfile.currentStreak,
      syncedProfile.longestStreak,
      syncedProfile.lastReadDate,
      today
    );

    const newSession: ReadingSession = {
      id: createId('sess'),
      bookId: book.id,
      date: today,
      timestamp: now,
      durationSeconds: payload.durationSeconds,
      startPage: book.currentPage,
      endPage: payload.endPage,
      pagesRead,
      xpEarned,
      reflectionPrompt: payload.reflectionPrompt,
      reflectionAnswer: payload.reflectionAnswer,
    };

    soundEngine.playRewardChime(rankedUp || completedNow);

    if (activeTimer.bookId === book.id) {
      handleResetTimer();
    }

    setData({
      ...data,
      books: data.books.map((b) => {
        if (b.id !== book.id) return b;
        return {
          ...b,
          currentPage: payload.endPage,
          prediction: isAt100 ? '' : payload.prediction ?? '',
          predictionUpdatedAt: isAt100 || !payload.prediction ? null : now,
          closingReflection:
            isAt100 && payload.closingReflection !== undefined
              ? payload.closingReflection
              : b.closingReflection,
          closingReflectionUpdatedAt:
            isAt100 && payload.closingReflection ? now : b.closingReflectionUpdatedAt,
          completedAt: isAt100 ? b.completedAt ?? now : null,
          updatedAt: now,
        };
      }),
      sessions: [newSession, ...data.sessions],
      profile: {
        ...syncedProfile,
        xp: nextXp,
        dailyXp: nextDailyXp,
        dailyXpDate: today,
        currentStreak: streakUpdate.currentStreak,
        longestStreak: streakUpdate.longestStreak,
        lastReadDate: streakUpdate.lastReadDate,
        lastPromptIndex: payload.promptIndex,
      },
    });

    setSessionModalState(null);
    setXpBurstKey((k) => k + 1);
    setRewardToast({
      title: rankedUp
        ? `Level ${newLevel} · ${newRank}`
        : completedNow
        ? 'Journey Completed!'
        : 'Session Logged',
      subtitle: book.title,
      xpEarned,
      pagesRead,
      streak: streakUpdate.currentStreak,
      rankedUp,
      bookCompleted: completedNow,
    });
  };

  // Character CRUD
  const handleSaveCharacter = (
    entry: Omit<CharacterEntry, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
  ) => {
    if (!data) return;
    const now = Date.now();
    if (entry.id) {
      setData({
        ...data,
        characters: data.characters.map((c) =>
          c.id === entry.id ? { ...c, ...entry, updatedAt: now } : c
        ),
      });
    } else {
      const created: CharacterEntry = {
        ...entry,
        id: createId('char'),
        createdAt: now,
        updatedAt: now,
      };
      setData({
        ...data,
        characters: [created, ...data.characters],
      });
    }
  };

  const handleDeleteCharacter = (id: string) => {
    if (!data) return;
    setData({
      ...data,
      characters: data.characters.filter((c) => c.id !== id),
    });
  };

  // Quotation CRUD
  const handleSaveNote = (
    note: Omit<NoteEntry, 'id' | 'createdAt' | 'updatedAt' | 'lastRecalledAt'> & {
      id?: string;
    }
  ) => {
    if (!data) return;
    const now = Date.now();
    if (note.id) {
      setData({
        ...data,
        notes: data.notes.map((n) =>
          n.id === note.id ? { ...n, ...note, updatedAt: now } : n
        ),
      });
    } else {
      const created: NoteEntry = {
        ...note,
        id: createId('note'),
        lastRecalledAt: null,
        srsStep: 0,
        nextReviewDate: addLocalDays(getLocalDateString(), 1),
        createdAt: now,
        updatedAt: now,
      };
      setData({
        ...data,
        notes: [created, ...data.notes],
      });
    }
  };

  const handleDeleteNote = (noteId: string) => {
    if (!data) return;
    setData({
      ...data,
      notes: data.notes.filter((n) => n.id !== noteId),
    });
  };

  // Anki-Style Spaced Repetition Quotation Review (no pop-ups or celebration modals)
  const handleReviewNote = (noteId: string, outcome: 'remember' | 'forgot') => {
    const today = getLocalDateString();
    setData((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        notes: prev.notes.map((n) =>
          n.id === noteId ? scheduleNoteReview(n, outcome, today) : n
        ),
        profile: {
          ...prev.profile,
          recallCount:
            outcome === 'remember'
              ? (prev.profile.recallCount ?? 0) + 1
              : prev.profile.recallCount ?? 0,
        },
      };
    });
  };

  // Editable Author Dossier Save (persisted offline & included in JSON backup)
  const handleSaveAuthorProfile = (profile: AuthorProfile) => {
    setData((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        authorProfiles: {
          ...prev.authorProfiles,
          [profile.authorKey]: profile,
        },
      };
    });
  };

  if (!data) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[var(--bg-canvas)] text-[var(--text-secondary)]">
        <p className="text-base font-semibold">Loading Folio &amp; Hearth…</p>
      </div>
    );
  }

  const showFloatingTimerStrip =
    timerBook &&
    (activeTimer.isRunning || activeTimer.accumulatedSeconds > 0) &&
    !(activeTab === 'bookshelf' && selectedBookId === timerBook.id && !selectedAuthorName);

  const navigateTab = (tab: MainTab) => {
    soundEngine.playWoodTap(1.02);
    setBookTransition(null);
    setSelectedAuthorName(null);
    setActiveTab(tab);
    if (tab !== 'bookshelf') {
      setSelectedBookId(null);
    }
    if (tab !== 'vault') {
      setVaultInitialBox(null);
    }
  };

  const navItems: { id: MainTab; label: string; icon: typeof BookMarked }[] = [
    { id: 'bookshelf', label: 'Studio Home', icon: BookMarked },
    { id: 'vault', label: 'Quote Vault', icon: Layers },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <div className="min-h-dvh bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[#0B0D1A]/92 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <button
            type="button"
            onClick={() => {
              if (selectedBook && activeTab === 'bookshelf' && !selectedAuthorName) {
                handleCloseBookToShelf();
              } else {
                setBookTransition(null);
                setSelectedAuthorName(null);
                setSelectedBookId(null);
                setActiveTab('bookshelf');
              }
            }}
            className="text-lg font-extrabold tracking-tight text-[var(--text-primary)] whitespace-nowrap shrink-0 transition-colors hover:text-[var(--accent-primary)]"
          >
            Folio &amp; Hearth
          </button>

          {/* Desktop / Tablet Landscape Nav Links */}
          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-6 text-sm font-semibold md:flex"
          >
            {navItems.map((item) => {
              const active = !selectedAuthorName && activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (
                      item.id === 'bookshelf' &&
                      selectedBook &&
                      activeTab === 'bookshelf' &&
                      !selectedAuthorName
                    ) {
                      handleCloseBookToShelf();
                      return;
                    }
                    navigateTab(item.id);
                    if (item.id === 'bookshelf') setSelectedBookId(null);
                  }}
                  className={`min-h-[40px] border-b-2 px-1 transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'border-[var(--accent-primary)] text-[var(--text-primary)]'
                      : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Header Controls: Mute Toggle + Add Book */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleToggleMute}
              className="flex min-h-[42px] min-w-[42px] items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] transition-colors hover:border-[var(--accent-primary)]/60 hover:text-[var(--text-primary)]"
              aria-label={data.profile.soundMuted ? 'Unmute audio effects' : 'Mute audio effects'}
              title={data.profile.soundMuted ? 'Sound muted' : 'Sound on'}
            >
              {data.profile.soundMuted ? (
                <VolumeX className="h-4 w-4 text-[var(--text-muted)]" />
              ) : (
                <Volume2 className="h-4 w-4 text-[var(--accent-cyan)]" />
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.playWoodTap(1.08);
                setEditingBook(null);
                setBookModalOpen(true);
              }}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-bold text-[var(--accent-primary-contrast)] neon-coral-glow transition-colors hover:bg-[var(--accent-primary-hover)] active:scale-[0.98] whitespace-nowrap shrink-0 sm:px-4 sm:text-sm"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Add Book</span>
            </button>
          </div>
        </div>

        {/* Slim Live Timer Dock Strip with Live Neon Soundwave */}
        {showFloatingTimerStrip && timerBook && (
          <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-card)]">
            <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2 sm:px-6">
              <button
                type="button"
                onClick={() => openBookView(timerBook.id)}
                className="flex min-w-0 items-center gap-2 text-left text-xs text-[var(--text-primary)]"
              >
                <Clock
                  className="h-3.5 w-3.5 shrink-0 text-[var(--accent-cyan)]"
                  aria-hidden="true"
                />
                <span className="truncate font-semibold">{timerBook.title}</span>
                <span className="font-mono font-bold tabular-nums text-[var(--accent-primary)]">
                  {formatDuration(elapsedSeconds)}
                </span>
                <NeonSoundwave active={activeTimer.isRunning} bars={4} compact />
              </button>

              <button
                type="button"
                onClick={() => {
                  const freshSecs = computeFreshElapsed(activeTimer, Date.now());
                  if (activeTimer.isRunning) handlePauseTimer();
                  setSessionModalState({
                    book: timerBook,
                    durationSeconds: freshSecs,
                  });
                }}
                className="rounded-lg bg-[var(--accent-primary)] px-3 py-1 text-xs font-bold text-[var(--accent-primary-contrast)] whitespace-nowrap shrink-0 hover:bg-[var(--accent-primary-hover)]"
              >
                End &amp; Log
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main>
        {selectedAuthorName ? (
          <AuthorProfileView
            authorName={selectedAuthorName}
            authorProfile={data.authorProfiles[normalizeAuthorKey(selectedAuthorName)]}
            books={data.books}
            sessions={data.sessions}
            notes={data.notes}
            onSaveAuthorProfile={handleSaveAuthorProfile}
            onBack={() => setSelectedAuthorName(null)}
            onOpenBook={(id) => openBookView(id)}
            onOpenBoxInVault={openVaultBox}
          />
        ) : activeTab === 'bookshelf' && selectedBook ? (
          <BookDetailView
            book={selectedBook}
            allBooks={data.books}
            allSessions={data.sessions}
            characters={data.characters}
            notes={data.notes}
            customBoxes={data.profile.customBoxes ?? []}
            activeTimer={activeTimer}
            elapsedSeconds={elapsedSeconds}
            onBack={handleCloseBookToShelf}
            onSelectAuthor={openAuthorView}
            onEditBook={(book) => {
              setEditingBook(book);
              setBookModalOpen(true);
            }}
            onDeleteBook={handleDeleteBook}
            onUpdatePrediction={handleUpdatePrediction}
            onUpdateClosingReflection={handleUpdateClosingReflection}
            onMarkCompleted={handleMarkCompleted}
            onStartTimer={handleStartTimer}
            onPauseTimer={handlePauseTimer}
            onResetTimer={handleResetTimer}
            onEndAndLogSession={(book, secs) =>
              setSessionModalState({ book, durationSeconds: secs })
            }
            onSaveCharacter={handleSaveCharacter}
            onDeleteCharacter={handleDeleteCharacter}
            onAddCustomBox={handleAddCustomBox}
            onSaveNote={handleSaveNote}
            onDeleteNote={handleDeleteNote}
          />
        ) : activeTab === 'bookshelf' ? (
          <BookshelfView
            data={data}
            todayStr={todayStr}
            activeTimer={activeTimer}
            hiddenBookId={bookTransition?.book.id ?? null}
            settledBookId={settledBookId}
            onSelectBook={openBookView}
            onSelectAuthor={openAuthorView}
            onReviewNote={handleReviewNote}
            onAddBook={() => {
              setEditingBook(null);
              setBookModalOpen(true);
            }}
          />
        ) : activeTab === 'vault' ? (
          <ThemeVaultView
            books={data.books}
            notes={data.notes}
            customBoxes={data.profile.customBoxes ?? []}
            initialBox={vaultInitialBox}
            onAddCustomBox={handleAddCustomBox}
            onSaveNote={handleSaveNote}
            onDeleteNote={handleDeleteNote}
            onOpenBook={(id) => openBookView(id)}
            onOpenAuthor={openAuthorView}
          />
        ) : (
          <SettingsView
            data={data}
            onToggleMute={handleToggleMute}
            onRestoreBackup={(restored) => {
              handleResetTimer();
              setBookTransition(null);
              setSelectedBookId(null);
              setSelectedAuthorName(null);
              setData(restored);
            }}
            onClearAllData={() => {
              handleResetTimer();
              setBookTransition(null);
              setSelectedBookId(null);
              setSelectedAuthorName(null);
              setData(createEmptyAppData());
            }}
            onLoadSampleData={() => {
              setBookTransition(null);
              setSelectedBookId(null);
              setSelectedAuthorName(null);
              setData(createStarterAppData());
            }}
          />
        )}
      </main>

      {/* Multi-Stage 3D Book-Opening & Shelf-Return Stage */}
      {bookTransition && (
        <BookOpeningStage
          book={bookTransition.book}
          mode={bookTransition.mode}
          originRect={bookTransition.originRect}
          onComplete={handleBookTransitionComplete}
        />
      )}

      {/* GPU-Accelerated XP Particle Burst on Session Log / Book Completion */}
      <XpParticleBurst burstKey={xpBurstKey} />

      {/* Persistent Spotify-Style Offline MP3 Music Player Bar */}
      <MusicPlayerBar />

      {/* Bottom Tab Bar for Tablet Portrait & Split-Screen (3 Streamlined Tabs) */}
      <nav
        aria-label="Tablet bottom navigation"
        className="fixed right-0 bottom-0 left-0 z-30 border-t border-[var(--border-subtle)] bg-[#0E1124]/96 backdrop-blur-md bottom-nav-safe md:hidden"
      >
        <div className="mx-auto grid h-16 max-w-xl grid-cols-3 items-center">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = !selectedAuthorName && activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (
                    item.id === 'bookshelf' &&
                    selectedBook &&
                    activeTab === 'bookshelf' &&
                    !selectedAuthorName
                  ) {
                    handleCloseBookToShelf();
                    return;
                  }
                  navigateTab(item.id);
                  if (item.id === 'bookshelf') setSelectedBookId(null);
                }}
                className={`flex min-h-[48px] flex-col items-center justify-center gap-1 transition-colors ${
                  active
                    ? 'text-[var(--accent-primary)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
                <span className="text-[11px] font-semibold tracking-tight whitespace-nowrap">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Modals & Toasts */}
      {bookModalOpen && (
        <AddEditBookModal
          initialBook={editingBook}
          onClose={() => {
            setBookModalOpen(false);
            setEditingBook(null);
          }}
          onSave={handleSaveBook}
        />
      )}

      {sessionModalState && (
        <LogSessionModal
          book={sessionModalState.book}
          durationSeconds={sessionModalState.durationSeconds}
          lastPromptIndex={data.profile.lastPromptIndex}
          onClose={() => setSessionModalState(null)}
          onSubmit={handleSaveSession}
        />
      )}

      <RewardToast reward={rewardToast} onDismiss={() => setRewardToast(null)} />
      <OfflineIndicator />
    </div>
  );
}
