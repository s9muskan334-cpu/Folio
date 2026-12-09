import React, { useMemo } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Brain, Check, RotateCcw } from 'lucide-react';
import { Book, NoteEntry } from '../types/reading';
import {
  getLocalDateString,
  getNextRememberIntervalDays,
  isNoteDueToday,
} from '../utils/readingMath';
import { soundEngine } from '../utils/soundEngine';

interface MemoryRecallCardProps {
  notes: NoteEntry[];
  books: Book[];
  todayStr?: string;
  onReviewNote: (noteId: string, outcome: 'remember' | 'forgot') => void;
  onOpenBook: (bookId: string) => void;
  onOpenAuthor: (authorName: string) => void;
}

function formatIntervalLabel(days: number): string {
  if (days === 1) return '1 day';
  return `${days} days`;
}

export const MemoryRecallCard: React.FC<MemoryRecallCardProps> = ({
  notes,
  books,
  todayStr = getLocalDateString(),
  onReviewNote,
  onOpenBook,
  onOpenAuthor,
}) => {
  const dueNotes = useMemo(() => {
    return notes
      .filter((note) => isNoteDueToday(note, todayStr))
      .sort((a, b) => {
        const dateA = a.nextReviewDate ?? '';
        const dateB = b.nextReviewDate ?? '';
        if (dateA !== dateB) return dateA.localeCompare(dateB);
        return a.createdAt - b.createdAt;
      });
  }, [notes, todayStr]);

  const activeNote = dueNotes[0] ?? null;
  const book = activeNote ? books.find((b) => b.id === activeNote.bookId) : undefined;
  const nextRememberDays = activeNote ? getNextRememberIntervalDays(activeNote) : 1;

  return (
    <AnimatePresence initial={false} mode="popLayout">
      {activeNote && (
        <motion.section
          key="srs-queue-shell"
          aria-label="Spaced Repetition Quotation Review Queue"
          initial={{ opacity: 0, y: 18, scale: 0.985 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -14, scale: 0.97 }}
          transition={{
            type: 'spring',
            stiffness: 280,
            damping: 26,
          }}
          className="holo-border-shell"
        >
          <div className="holo-border-inner relative overflow-hidden p-5 sm:p-6">
            {/* Subtle ambient holographic corner glow */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-14 -right-12 h-40 w-40 rounded-full opacity-25 blur-3xl"
              style={{
                background:
                  'radial-gradient(circle, #38BDF8 0%, #8B5CF6 48%, transparent 75%)',
              }}
            />

            {/* Header Row */}
            <div className="relative flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold">
                <Brain className="h-4 w-4 text-[var(--accent-cyan)]" aria-hidden="true" />
                <span className="text-[var(--accent-cyan)]">Spaced Repetition Recall</span>
                <span className="text-[var(--text-muted)]" aria-hidden="true">
                  ·
                </span>
                <span className="font-normal text-[var(--text-secondary)]">
                  Forgetting-curve queue
                </span>
              </div>

              <span className="font-mono text-xs font-semibold tabular-nums text-[var(--accent-primary)]">
                {dueNotes.length} {dueNotes.length === 1 ? 'quote' : 'quotes'} due today
              </span>
            </div>

            {/* Active Queue Card with smooth swap transition */}
            <AnimatePresence mode="wait">
              <motion.div
                key={activeNote.id}
                initial={{ opacity: 0, x: 22 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -24 }}
                transition={{
                  type: 'spring',
                  stiffness: 340,
                  damping: 28,
                }}
                className="relative mt-4"
              >
                <blockquote className="font-serif text-lg italic leading-relaxed text-[var(--text-primary)] sm:text-xl">
                  &ldquo;{activeNote.content}&rdquo;
                </blockquote>

                {activeNote.speaker && (
                  <p className="mt-2 text-sm font-semibold text-[var(--accent-primary)]">
                    — {activeNote.speaker}
                  </p>
                )}

                {activeNote.interpretation && (
                  <p className="mt-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/65 px-3.5 py-2.5 text-sm leading-relaxed text-[var(--text-secondary)]">
                    {activeNote.interpretation}
                  </p>
                )}

                {/* Source attribution */}
                <div className="mt-4 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[var(--text-muted)]">
                  {book && (
                    <>
                      <button
                        type="button"
                        onClick={() => onOpenBook(book.id)}
                        className="text-left text-[var(--text-secondary)] transition-colors hover:text-[var(--accent-primary)]"
                      >
                        From{' '}
                        <span className="font-semibold text-[var(--text-primary)]">
                          {book.title}
                        </span>
                      </button>
                      <span aria-hidden="true">·</span>
                      <button
                        type="button"
                        onClick={() => onOpenAuthor(book.author)}
                        className="font-medium text-[var(--accent-cyan)] transition-colors hover:text-[var(--accent-primary)] hover:underline"
                      >
                        {book.author}
                      </button>
                    </>
                  )}
                  {activeNote.themeTags.length > 0 && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{activeNote.themeTags.join(' / ')}</span>
                    </>
                  )}
                </div>

                {/* Anki-Style Two-Button Action Row */}
                <div className="mt-5 grid grid-cols-1 gap-3 border-t border-[var(--border-subtle)] pt-4 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playWoodTap(0.92);
                      onReviewNote(activeNote.id, 'forgot');
                    }}
                    className="flex min-h-[48px] items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/85 px-4 py-2.5 text-left transition-all hover:border-[var(--accent-primary)]/60 hover:bg-[var(--bg-elevated)] active:scale-[0.985]"
                  >
                    <span className="inline-flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
                      <RotateCcw
                        className="h-4 w-4 text-[var(--accent-primary)]"
                        aria-hidden="true"
                      />
                      <span>I Forgot This</span>
                    </span>
                    <span className="font-mono text-[11px] font-medium text-[var(--text-muted)]">
                      Tomorrow
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playPageFlip();
                      onReviewNote(activeNote.id, 'remember');
                    }}
                    className="flex min-h-[48px] items-center justify-between gap-3 rounded-xl bg-[var(--accent-primary)] px-4 py-2.5 text-left text-[var(--accent-primary-contrast)] neon-coral-glow transition-all hover:bg-[var(--accent-primary-hover)] active:scale-[0.985]"
                  >
                    <span className="inline-flex items-center gap-2 text-sm font-bold">
                      <Check className="h-4 w-4 stroke-[2.75]" aria-hidden="true" />
                      <span>I Remember This</span>
                    </span>
                    <span className="font-mono text-[11px] font-bold opacity-85">
                      Next: {formatIntervalLabel(nextRememberDays)}
                    </span>
                  </button>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </motion.section>
      )}
    </AnimatePresence>
  );
};
