import React, { useMemo, useState } from 'react';
import { Award, Shuffle, SkipForward, Sparkles, X } from 'lucide-react';
import { Book, THOUGHT_PROVOKING_QUESTIONS } from '../types/reading';
import { calculateSessionXp, formatReadableDuration } from '../utils/readingMath';
import { soundEngine } from '../utils/soundEngine';

interface LogSessionModalProps {
  book: Book;
  durationSeconds: number;
  lastPromptIndex: number;
  onClose: () => void;
  onSubmit: (payload: {
    endPage: number;
    durationSeconds: number;
    promptIndex: number;
    reflectionPrompt?: string;
    reflectionAnswer?: string;
    prediction?: string;
    closingReflection?: string;
  }) => void;
}

export const LogSessionModal: React.FC<LogSessionModalProps> = ({
  book,
  durationSeconds,
  lastPromptIndex,
  onClose,
  onSubmit,
}) => {
  const initialPromptIdx =
    (lastPromptIndex + 1 + THOUGHT_PROVOKING_QUESTIONS.length) %
    THOUGHT_PROVOKING_QUESTIONS.length;

  const [endPageInput, setEndPageInput] = useState(String(book.currentPage));
  const [promptIndex, setPromptIndex] = useState(initialPromptIdx);
  const [reflectionSkipped, setReflectionSkipped] = useState(false);
  const [reflectionAnswer, setReflectionAnswer] = useState('');
  const [prediction, setPrediction] = useState(book.prediction ?? '');
  const [closingReflection, setClosingReflection] = useState(book.closingReflection ?? '');

  const parsedEndPage = useMemo(() => {
    const n = parseInt(endPageInput, 10);
    if (isNaN(n)) return book.currentPage;
    return Math.min(Math.max(0, n), book.totalPages);
  }, [endPageInput, book.currentPage, book.totalPages]);

  const pagesRead = Math.max(0, parsedEndPage - book.currentPage);
  const willCompleteNow =
    parsedEndPage >= book.totalPages && book.currentPage < book.totalPages;
  const isAt100 = parsedEndPage >= book.totalPages;

  const previewXp = calculateSessionXp({
    pagesRead,
    durationSeconds,
    hasReflection: !reflectionSkipped && reflectionAnswer.trim().length > 0,
    bookCompletedNow: willCompleteNow,
  });

  const activeQuestion = THOUGHT_PROVOKING_QUESTIONS[promptIndex];

  const handleShuffle = () => {
    soundEngine.playPageFlip();
    setReflectionSkipped(false);
    setPromptIndex((prev) => (prev + 1) % THOUGHT_PROVOKING_QUESTIONS.length);
  };

  const handleSkip = () => {
    soundEngine.playWoodTap(0.9);
    setReflectionSkipped(true);
    setReflectionAnswer('');
  };

  const adjustPage = (delta: number) => {
    soundEngine.playWoodTap(1.05);
    const next = Math.min(Math.max(0, parsedEndPage + delta), book.totalPages);
    setEndPageInput(String(next));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      endPage: parsedEndPage,
      durationSeconds,
      promptIndex,
      reflectionPrompt:
        !reflectionSkipped && reflectionAnswer.trim() ? activeQuestion : undefined,
      reflectionAnswer:
        !reflectionSkipped && reflectionAnswer.trim()
          ? reflectionAnswer.trim()
          : undefined,
      prediction: isAt100 ? '' : prediction.trim(),
      closingReflection: isAt100 ? closingReflection.trim() : undefined,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="log-session-title"
    >
      <div className="studio-card max-h-[92dvh] w-full max-w-xl overflow-y-auto rounded-t-3xl p-6 sm:rounded-2xl">
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-[var(--border-subtle)] sm:hidden" />

        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="truncate text-xs text-[var(--text-muted)]">
              {book.title}
              {durationSeconds > 0 ? ` · ${formatReadableDuration(durationSeconds)}` : ''}
            </p>
            <h2
              id="log-session-title"
              className="mt-0.5 text-xl font-bold text-[var(--text-primary)] sm:text-2xl"
            >
              Log Reading Session
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
            aria-label="Close session log"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-6">
          {/* Page Entry & Live XP Preview */}
          <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="min-w-[140px] flex-1">
                <label
                  htmlFor="session-end-page"
                  className="block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Current Page (out of {book.totalPages})
                </label>
                <input
                  id="session-end-page"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={book.totalPages}
                  value={endPageInput}
                  onChange={(e) => setEndPageInput(e.target.value)}
                  className="mt-1.5 min-h-[48px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3.5 py-2 font-mono text-xl font-bold tabular-nums text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                />
              </div>

              <div className="text-right font-mono tabular-nums">
                <p className="text-xs text-[var(--text-muted)]">Session reward</p>
                <p className="mt-1 text-base font-bold text-[var(--text-primary)]">
                  +{pagesRead} {pagesRead === 1 ? 'page' : 'pages'}
                </p>
                <p className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-gold)]">
                  <Award className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>+{previewXp} Reading XP</span>
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              {[5, 10, 20, 35].map((step) => (
                <button
                  key={step}
                  type="button"
                  onClick={() => adjustPage(step)}
                  className="min-h-[38px] rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-1.5 font-mono text-xs tabular-nums text-[var(--text-secondary)] transition-colors hover:border-[var(--accent-primary)]/60 hover:text-[var(--text-primary)]"
                >
                  +{step}p
                </button>
              ))}
              {parsedEndPage < book.totalPages && (
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playPageFlip();
                    setEndPageInput(String(book.totalPages));
                  }}
                  className="min-h-[38px] rounded-lg border border-[var(--accent-gold)]/50 bg-[var(--accent-gold-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-gold)] transition-colors hover:opacity-90"
                >
                  Complete Book (100%)
                </button>
              )}
            </div>
          </div>

          {/* Single Rotating Thought-Provoking Question */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[var(--text-secondary)]">
                Thought-Provoking Question (+25 XP optional)
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleShuffle}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1 text-xs font-semibold text-[var(--text-secondary)] transition-colors hover:border-[var(--accent-primary)]/50 hover:text-[var(--text-primary)]"
                >
                  <Shuffle className="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
                  <span>Shuffle Question</span>
                </button>
                {!reflectionSkipped && (
                  <button
                    type="button"
                    onClick={handleSkip}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-medium text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                  >
                    <SkipForward className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Skip</span>
                  </button>
                )}
              </div>
            </div>

            {reflectionSkipped ? (
              <div className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 px-4 py-3 text-xs text-[var(--text-muted)]">
                <span>Question skipped for this session.</span>
                <button
                  type="button"
                  onClick={() => setReflectionSkipped(false)}
                  className="font-semibold text-[var(--accent-primary)] hover:underline"
                >
                  Show question
                </button>
              </div>
            ) : (
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
                <label
                  htmlFor="reflection-answer"
                  className="block font-serif text-base font-semibold leading-snug text-[var(--text-primary)]"
                >
                  {activeQuestion}
                </label>
                <textarea
                  id="reflection-answer"
                  rows={3}
                  value={reflectionAnswer}
                  onChange={(e) => setReflectionAnswer(e.target.value)}
                  placeholder="Write one honest thought that stood out…"
                  className="mt-3 w-full resize-none rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3.5 py-2.5 text-sm leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
                />
              </div>
            )}
          </div>

          {/* Auto-Clearing "My Prediction" Box OR 100% Journey Completed Closing Card */}
          {isAt100 ? (
            <div className="rounded-xl border border-[var(--accent-gold)]/55 bg-[var(--accent-gold-soft)] p-4">
              <div className="flex items-center gap-2 text-sm font-bold text-[var(--accent-gold)]">
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <span>Journey Completed — What Stayed With Me?</span>
              </div>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                Your Journey Completed Stamp unlocks now, and any active prediction automatically clears.
              </p>
              <textarea
                rows={3}
                value={closingReflection}
                onChange={(e) => setClosingReflection(e.target.value)}
                placeholder="What idea, line, or shift in perspective stayed with you after finishing?"
                className="mt-3 w-full resize-none rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-gold)] focus:outline-none"
              />
            </div>
          ) : (
            <div>
              <label
                htmlFor="session-prediction"
                className="block text-xs font-medium text-[var(--text-secondary)]"
              >
                My Prediction (reappears next session, auto-clears when finished)
              </label>
              <input
                id="session-prediction"
                type="text"
                value={prediction}
                onChange={(e) => setPrediction(e.target.value)}
                placeholder="What do you predict will unfold or shift next time?"
                className="mt-1.5 min-h-[46px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
              />
            </div>
          )}

          <div className="flex flex-col-reverse gap-2.5 pt-1 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[46px] rounded-xl border border-[var(--border-subtle)] px-5 py-2.5 text-sm font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[46px] rounded-xl bg-[var(--accent-primary)] px-6 py-2.5 text-sm font-semibold text-[var(--accent-primary-contrast)] transition-colors hover:bg-[var(--accent-primary-hover)] active:scale-[0.98]"
            >
              Save Session &amp; Claim +{previewXp} XP
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
