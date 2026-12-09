import React from 'react';
import { BookCheck, Pause, Play, RotateCcw, Square } from 'lucide-react';
import { ActiveTimerState, Book } from '../types/reading';
import { formatDuration } from '../utils/readingMath';
import { soundEngine } from '../utils/soundEngine';
import { NeonSoundwave } from './NeonSoundwave';

interface LiveReadingTimerProps {
  book: Book;
  activeTimer: ActiveTimerState;
  elapsedSeconds: number;
  onStart: (bookId: string) => void;
  onPause: () => void;
  onReset: () => void;
  onEndAndLog: (durationSeconds: number) => void;
}

export const LiveReadingTimer: React.FC<LiveReadingTimerProps> = ({
  book,
  activeTimer,
  elapsedSeconds,
  onStart,
  onPause,
  onReset,
  onEndAndLog,
}) => {
  const isThisBook = activeTimer.bookId === book.id;
  const isRunningThisBook = isThisBook && activeTimer.isRunning;
  const displaySeconds = isThisBook ? elapsedSeconds : 0;
  const hasElapsed = isThisBook && displaySeconds > 0;
  const anotherBookRunning =
    activeTimer.bookId !== null &&
    activeTimer.bookId !== book.id &&
    (activeTimer.isRunning || activeTimer.accumulatedSeconds > 0);

  const handleToggle = () => {
    if (isRunningThisBook) {
      soundEngine.playWoodTap(0.92);
      onPause();
    } else {
      soundEngine.playWoodTap(1.12);
      onStart(book.id);
    }
  };

  const handleReset = () => {
    soundEngine.playWoodTap(0.85);
    onReset();
  };

  const handleFinish = () => {
    soundEngine.playPageFlip();
    const freshElapsed = isThisBook
      ? activeTimer.isRunning && activeTimer.startedAt
        ? activeTimer.accumulatedSeconds +
          Math.max(0, Math.floor((Date.now() - activeTimer.startedAt) / 1000))
        : activeTimer.accumulatedSeconds
      : 0;
    if (isRunningThisBook) {
      onPause();
    }
    onEndAndLog(freshElapsed);
  };

  return (
    <section
      aria-label="Live reading session timer"
      className="studio-card rounded-2xl p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs text-[var(--text-secondary)]">
            Background-Safe Timer ·{' '}
            {isRunningThisBook
              ? 'Tracking live (safe in Samsung Notes)'
              : hasElapsed
              ? 'Paused · timestamp saved'
              : 'Timestamp-synced for split-screen'}
          </p>
          <div className="mt-1 flex items-center gap-3">
            <p className="font-mono text-3xl font-bold tracking-tight tabular-nums text-[var(--text-primary)] sm:text-4xl">
              {formatDuration(displaySeconds)}
            </p>
            <NeonSoundwave active={isRunningThisBook} bars={5} />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleToggle}
            className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition-colors active:scale-[0.98] whitespace-nowrap shrink-0 ${
              isRunningThisBook
                ? 'border border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--text-primary)]'
                : 'bg-[var(--accent-primary)] text-[var(--accent-primary-contrast)] neon-coral-glow hover:bg-[var(--accent-primary-hover)]'
            }`}
          >
            {isRunningThisBook ? (
              <>
                <Pause className="h-4 w-4" aria-hidden="true" />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                <span>{hasElapsed ? 'Resume' : 'Start Timer'}</span>
              </>
            )}
          </button>

          {hasElapsed && (
            <button
              type="button"
              onClick={handleReset}
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
              aria-label="Reset stopwatch"
              title="Reset timer"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          )}

          <button
            type="button"
            onClick={handleFinish}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-2.5 text-sm font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--accent-gold)]/60 active:scale-[0.98] whitespace-nowrap shrink-0"
          >
            {hasElapsed ? (
              <>
                <Square
                  className="h-3.5 w-3.5 fill-[var(--accent-gold)] text-[var(--accent-gold)]"
                  aria-hidden="true"
                />
                <span>End &amp; Log</span>
              </>
            ) : (
              <>
                <BookCheck className="h-4 w-4 text-[var(--accent-gold)]" aria-hidden="true" />
                <span>Log Pages</span>
              </>
            )}
          </button>
        </div>
      </div>

      {anotherBookRunning && (
        <p className="mt-3 text-xs text-[var(--text-secondary)]">
          A timer is active on another book. Starting here will switch the timer to this book.
        </p>
      )}
    </section>
  );
};
