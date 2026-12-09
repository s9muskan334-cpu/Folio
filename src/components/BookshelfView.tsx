import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Award, Flame, Sparkles, Trophy } from 'lucide-react';
import { ActiveTimerState, AppData } from '../types/reading';
import {
  DAILY_XP_GOAL,
  evaluateAchievements,
  getActiveDisplayStreak,
  getLocalDateString,
  getRankForXp,
  getReaderLevel,
} from '../utils/readingMath';
import { soundEngine } from '../utils/soundEngine';
import { AchievementBadgesDrawer } from './AchievementBadgesDrawer';
import { SpineRect } from './BookOpeningStage';
import { MemoryRecallCard } from './MemoryRecallCard';
import { NeonProgressGraph } from './NeonProgressGraph';
import { RealBookshelf3D } from './RealBookshelf3D';

interface BookshelfViewProps {
  data: AppData;
  todayStr: string;
  activeTimer: ActiveTimerState;
  hiddenBookId?: string | null;
  settledBookId?: string | null;
  onSelectBook: (bookId: string, originRect?: SpineRect) => void;
  onSelectAuthor: (authorName: string) => void;
  onReviewNote: (noteId: string, outcome: 'remember' | 'forgot') => void;
  onAddBook: () => void;
}

export const BookshelfView: React.FC<BookshelfViewProps> = ({
  data,
  todayStr,
  activeTimer,
  hiddenBookId = null,
  settledBookId = null,
  onSelectBook,
  onSelectAuthor,
  onReviewNote,
  onAddBook,
}) => {
  const [badgesDrawerOpen, setBadgesDrawerOpen] = useState(false);

  const { books, sessions, notes, profile } = data;
  const currentRank = getRankForXp(profile.xp);
  const levelInfo = getReaderLevel(profile.xp);
  const displayStreak = getActiveDisplayStreak(
    profile.currentStreak,
    profile.lastReadDate,
    todayStr
  );

  // Daily XP meter (resets automatically to 0 at midnight each local calendar day)
  const effectiveToday = todayStr || getLocalDateString();
  const dailyXp = profile.dailyXpDate === effectiveToday ? profile.dailyXp : 0;
  const dailyPercent = Math.min(100, Math.round((dailyXp / DAILY_XP_GOAL) * 100));
  const dailyGoalReached = dailyXp >= DAILY_XP_GOAL;

  const badges = useMemo(() => evaluateAchievements(data), [data]);
  const unlockedCount = badges.filter((b) => b.unlocked).length;

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-4 pt-5 sm:px-6 pb-tablet-safe">
      {/* 1. Top Gamified HUD: Daily XP Meter (Midnight Reset), Daily Streak Flame & Animated Badges Drawer Trigger */}
      <section
        aria-label="Daily XP and streak progress HUD"
        className="studio-card rounded-2xl p-5 sm:p-6"
      >
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0 flex-1 space-y-3">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[var(--text-secondary)]">
              <span className="inline-flex items-center gap-1.5 font-bold text-[var(--accent-primary)]">
                <Trophy className="h-4 w-4" aria-hidden="true" />
                <span>Level {levelInfo.level}</span>
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-semibold text-[var(--text-primary)]">{currentRank.name}</span>
              <span aria-hidden="true">·</span>
              <span className="text-[var(--text-muted)]">Resets every midnight</span>
            </div>

            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <motion.h1
                key={`${effectiveToday}-${dailyXp}`}
                initial={{ scale: 0.96, opacity: 0.75 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 360, damping: 24 }}
                className="text-2xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-3xl"
              >
                {dailyXp.toLocaleString()}{' '}
                <span className="text-[var(--accent-primary)]">Daily XP</span>
              </motion.h1>

              <p className="font-mono text-xs tabular-nums text-[var(--text-secondary)]">
                {dailyGoalReached ? (
                  <span className="inline-flex items-center gap-1 font-semibold text-[var(--accent-cyan)]">
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Daily goal complete ({dailyXp} / {DAILY_XP_GOAL} XP)</span>
                  </span>
                ) : (
                  <span>
                    {dailyXp} / {DAILY_XP_GOAL} XP today
                  </span>
                )}
              </p>
            </div>

            {/* Animated Daily XP Energy Fill Bar */}
            <div className="h-3.5 w-full overflow-hidden rounded-full bg-[var(--bg-canvas)] p-0.5 ring-1 ring-[var(--border-subtle)]">
              <motion.div
                className="relative h-full overflow-hidden rounded-full"
                initial={{ width: '0%' }}
                animate={{ width: dailyXp === 0 ? '0%' : `${Math.max(4, dailyPercent)}%` }}
                transition={{ type: 'spring', stiffness: 120, damping: 20, mass: 0.85 }}
                style={{
                  background:
                    'linear-gradient(90deg, #FF5A79 0%, #8B5CF6 55%, #38BDF8 100%)',
                  boxShadow: dailyXp > 0 ? '0 0 16px rgba(255, 90, 121, 0.65)' : 'none',
                }}
              >
                {dailyXp > 0 && <span className="xp-energy-sheen" aria-hidden="true" />}
              </motion.div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span>Page Turner</span>
                <span aria-hidden="true">→</span>
                <span>Bookworm</span>
                <span aria-hidden="true">→</span>
                <span>Scholar</span>
                <span aria-hidden="true">→</span>
                <span>Sage</span>
                <span aria-hidden="true">→</span>
                <span>Luminary</span>
              </div>
              <span className="font-mono text-[11px] tabular-nums text-[var(--text-secondary)]">
                Lifetime: {profile.xp.toLocaleString()} XP
              </span>
            </div>
          </div>

          {/* Daily Streak Flame & Animated Achievement Badges Drawer Trigger */}
          <div className="flex flex-wrap items-center gap-6 border-t border-[var(--border-subtle)] pt-4 lg:border-t-0 lg:border-l lg:pl-6 lg:pt-0">
            <div>
              <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)]">
                <Flame
                  className="h-4 w-4 fill-[var(--accent-primary)] text-[var(--accent-primary)]"
                  aria-hidden="true"
                />
                <span>Daily Streak</span>
              </div>
              <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-[var(--accent-primary)]">
                {displayStreak} {displayStreak === 1 ? 'day' : 'days'}
              </p>
              <p className="font-mono text-xs tabular-nums text-[var(--text-muted)]">
                Best {profile.longestStreak}d
              </p>
            </div>

            <div className="h-10 w-px bg-[var(--border-subtle)]" aria-hidden="true" />

            <div>
              <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)]">
                <Award className="h-4 w-4 text-[var(--accent-cyan)]" aria-hidden="true" />
                <span>Badges</span>
              </div>
              <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-[var(--text-primary)]">
                {unlockedCount}/{badges.length}
              </p>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playWoodTap(1.08);
                  setBadgesDrawerOpen(true);
                }}
                className="mt-0.5 inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-cyan)] transition-colors hover:text-[var(--accent-primary)] hover:underline"
              >
                <span>Open Badges Vault</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Anki-Style Spaced Repetition Quotation Queue (auto-hides silently when done for today) */}
      <MemoryRecallCard
        notes={notes}
        books={books}
        todayStr={effectiveToday}
        onReviewNote={onReviewNote}
        onOpenBook={(id) => onSelectBook(id)}
        onOpenAuthor={onSelectAuthor}
      />

      {/* 3. Self-Drawing Neon Progress & Momentum Curve */}
      <NeonProgressGraph
        books={books}
        sessions={sessions}
        onOpenBook={(id) => onSelectBook(id)}
        onOpenAuthor={onSelectAuthor}
      />

      {/* 4. Interactive 3D Real Bookshelf (Spines -> 3D Book-Opening Sequence) */}
      <RealBookshelf3D
        books={books}
        sessions={sessions}
        activeTimer={activeTimer}
        hiddenBookId={hiddenBookId}
        settledBookId={settledBookId}
        onSelectBook={onSelectBook}
        onSelectAuthor={onSelectAuthor}
        onAddBook={onAddBook}
      />

      {/* Futuristic 3D Animated Achievement Badges Showcase Drawer */}
      <AchievementBadgesDrawer
        open={badgesDrawerOpen}
        badges={badges}
        onClose={() => setBadgesDrawerOpen(false)}
      />
    </div>
  );
};
