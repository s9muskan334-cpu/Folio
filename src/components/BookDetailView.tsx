import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Compass,
  Edit3,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  ActiveTimerState,
  Book,
  CharacterEntry,
  NoteEntry,
  ReadingSession,
} from '../types/reading';
import {
  formatReadableDuration,
  getBookPaceEstimate,
  getCompletionPercent,
  isBookCompleted,
} from '../utils/readingMath';
import { soundEngine } from '../utils/soundEngine';
import { BookCover } from './BookCover';
import { CharacterObservatory } from './CharacterObservatory';
import { JourneyCompletedStamp } from './JourneyCompletedStamp';
import { LiveReadingTimer } from './LiveReadingTimer';
import { NotesPanel } from './NotesPanel';

type BookTab = 'overview' | 'characters' | 'notes' | 'sessions';

interface BookDetailViewProps {
  book: Book;
  allBooks: Book[];
  allSessions: ReadingSession[];
  characters: CharacterEntry[];
  notes: NoteEntry[];
  customBoxes: string[];
  activeTimer: ActiveTimerState;
  elapsedSeconds: number;
  onBack: () => void;
  onSelectAuthor: (authorName: string) => void;
  onEditBook: (book: Book) => void;
  onDeleteBook: (bookId: string) => void;
  onUpdatePrediction: (bookId: string, prediction: string) => void;
  onUpdateClosingReflection: (bookId: string, reflection: string) => void;
  onMarkCompleted: (bookId: string) => void;
  onStartTimer: (bookId: string) => void;
  onPauseTimer: () => void;
  onResetTimer: () => void;
  onEndAndLogSession: (book: Book, durationSeconds: number) => void;
  onSaveCharacter: (
    entry: Omit<CharacterEntry, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
  ) => void;
  onDeleteCharacter: (id: string) => void;
  onAddCustomBox: (boxName: string) => void;
  onSaveNote: (
    note: Omit<NoteEntry, 'id' | 'createdAt' | 'updatedAt' | 'lastRecalledAt'> & {
      id?: string;
    }
  ) => void;
  onDeleteNote: (noteId: string) => void;
}

export const BookDetailView: React.FC<BookDetailViewProps> = ({
  book,
  allBooks,
  allSessions,
  characters,
  notes,
  customBoxes,
  activeTimer,
  elapsedSeconds,
  onBack,
  onSelectAuthor,
  onEditBook,
  onDeleteBook,
  onUpdatePrediction,
  onUpdateClosingReflection,
  onMarkCompleted,
  onStartTimer,
  onPauseTimer,
  onResetTimer,
  onEndAndLogSession,
  onSaveCharacter,
  onDeleteCharacter,
  onAddCustomBox,
  onSaveNote,
  onDeleteNote,
}) => {
  const [activeTab, setActiveTab] = useState<BookTab>('overview');
  const [editingPrediction, setEditingPrediction] = useState(false);
  const [predictionDraft, setPredictionDraft] = useState(book.prediction ?? '');
  const [closingDraft, setClosingDraft] = useState(book.closingReflection ?? '');
  const [closingSavedBanner, setClosingSavedBanner] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    setPredictionDraft(book.prediction ?? '');
    setEditingPrediction(false);
  }, [book.id, book.prediction]);

  useEffect(() => {
    setClosingDraft(book.closingReflection ?? '');
  }, [book.id, book.closingReflection]);

  useEffect(() => {
    setActiveTab('overview');
    setConfirmDelete(false);
  }, [book.id]);

  const supportsCharacters =
    book.genre === 'Slice-of-Life & Fiction' || book.genre === 'Biography & Memoir';
  const peopleLabel =
    book.genre === 'Biography & Memoir' ? 'Key Figures' : 'Characters';
  const percent = getCompletionPercent(book);
  const completed = isBookCompleted(book);
  const pace = getBookPaceEstimate(book, allSessions);

  const bookSessions = useMemo(
    () =>
      allSessions
        .filter((s) => s.bookId === book.id)
        .sort((a, b) => b.timestamp - a.timestamp),
    [allSessions, book.id]
  );

  const bookCharacters = useMemo(
    () =>
      characters
        .filter((c) => c.bookId === book.id)
        .sort((a, b) => b.updatedAt - a.updatedAt),
    [characters, book.id]
  );

  const bookNotesCount = useMemo(
    () => notes.filter((n) => n.bookId === book.id).length,
    [notes, book.id]
  );

  const tabs: { id: BookTab; label: string }[] = [
    { id: 'overview', label: 'Overview' },
    ...(supportsCharacters
      ? [{ id: 'characters' as const, label: `${peopleLabel} (${bookCharacters.length})` }]
      : []),
    { id: 'notes', label: `Quotations (${bookNotesCount})` },
    { id: 'sessions', label: `Sessions (${bookSessions.length})` },
  ];

  const safeTab: BookTab =
    activeTab === 'characters' && !supportsCharacters ? 'overview' : activeTab;

  const handleSavePrediction = (e: React.FormEvent) => {
    e.preventDefault();
    soundEngine.playPageFlip();
    onUpdatePrediction(book.id, predictionDraft.trim());
    setEditingPrediction(false);
  };

  const handleSaveClosing = (e: React.FormEvent) => {
    e.preventDefault();
    soundEngine.playRewardChime(false);
    onUpdateClosingReflection(book.id, closingDraft.trim());
    setClosingSavedBanner(true);
    setTimeout(() => setClosingSavedBanner(false), 2400);
  };

  const totalReadSeconds = useMemo(
    () => bookSessions.reduce((acc, s) => acc + s.durationSeconds, 0),
    [bookSessions]
  );

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.96, y: 12 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 280, damping: 26 }}
      className="mx-auto w-full max-w-5xl space-y-5 px-4 pt-4 sm:px-6 pb-tablet-safe"
    >
      {/* Top Contextual Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => {
            soundEngine.playWoodTap(0.95);
            onBack();
          }}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Bookshelf</span>
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onEditBook(book)}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--accent-primary)]/55"
          >
            <Edit3 className="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
            <span>Edit</span>
          </button>

          {confirmDelete ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onDeleteBook(book.id)}
                className="min-h-[44px] rounded-xl bg-rose-900/75 px-3.5 text-xs font-semibold text-rose-100 hover:bg-rose-800"
              >
                Confirm Delete
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="min-h-[44px] rounded-xl border border-[var(--border-subtle)] px-3 text-xs text-[var(--text-secondary)] hover:bg-[var(--bg-card)]"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-muted)] transition-colors hover:border-rose-900/60 hover:text-rose-300"
              aria-label="Delete book"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Book Hero Card (Zero star ratings!) */}
      <section className="studio-card rounded-2xl p-5">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <BookCover
            src={book.coverImage}
            title={book.title}
            author={book.author}
            genre={book.genre}
            className="h-44 w-32 shrink-0 self-start"
          />

          <div className="min-w-0 flex-1 space-y-3">
            <div>
              <p className="text-xs font-medium text-[var(--text-secondary)]">
                {book.genre}
                {completed ? ' · Journey Completed' : ''}
              </p>
              <h1 className="mt-1 text-2xl font-extrabold leading-tight text-[var(--text-primary)] sm:text-3xl">
                {book.title}
              </h1>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playWoodTap(1.05);
                  onSelectAuthor(book.author);
                }}
                className="mt-1 text-left text-sm font-semibold text-[var(--accent-primary)] transition-colors hover:underline"
                title={`View all books & quotes by ${book.author}`}
              >
                {book.author}
              </button>
            </div>

            <div className="space-y-2 pt-1">
              <div className="flex flex-wrap items-baseline justify-between gap-2 font-mono text-sm tabular-nums">
                <span
                  className={`font-bold ${
                    completed
                      ? 'text-[var(--accent-gold)]'
                      : 'text-[var(--accent-primary)]'
                  }`}
                >
                  {percent}% complete
                </span>
                <span className="text-[var(--text-primary)]">
                  Page {book.currentPage} of {book.totalPages}
                </span>
              </div>

              <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--bg-canvas)]">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${percent}%`,
                    backgroundColor: completed
                      ? 'var(--accent-gold)'
                      : 'var(--accent-primary)',
                  }}
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
                <span className="font-mono tabular-nums">
                  {completed
                    ? `Finished · ${formatReadableDuration(totalReadSeconds)} total timed`
                    : `Est. finish ${pace.estimatedFinishDate} · ~${pace.daysLeft}d left (${pace.pagesPerDay} pg/day)`}
                </span>

                {!completed && (
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playRewardChime(true);
                      onMarkCompleted(book.id);
                    }}
                    className="inline-flex min-h-[34px] items-center gap-1.5 text-xs font-semibold text-[var(--accent-gold)] transition-colors hover:underline"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Mark Journey Completed</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Compact Split-Screen Live Reading Timer */}
      <LiveReadingTimer
        book={book}
        activeTimer={activeTimer}
        elapsedSeconds={elapsedSeconds}
        onStart={onStartTimer}
        onPause={onPauseTimer}
        onReset={onResetTimer}
        onEndAndLog={(secs) => onEndAndLogSession(book, secs)}
      />

      {/* Section Tabs */}
      <div
        className="flex items-center gap-1.5 overflow-x-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-1"
        role="tablist"
        aria-label="Book studio sections"
      >
        {tabs.map((tab) => {
          const active = safeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setActiveTab(tab.id);
                soundEngine.playWoodTap(1.05);
              }}
              className={`min-h-[42px] flex-1 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 sm:text-sm ${
                active
                  ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-contrast)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      {safeTab === 'overview' && (
        <div className="space-y-5">
          {/* Auto-Clearing Prediction Box for Active Books */}
          {!completed && (
            <section className="studio-card rounded-2xl p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Compass className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
                  <h2 className="text-lg font-bold text-[var(--text-primary)]">
                    My Prediction
                  </h2>
                </div>
                {!editingPrediction && (
                  <button
                    type="button"
                    onClick={() => {
                      setPredictionDraft(book.prediction ?? '');
                      setEditingPrediction(true);
                    }}
                    className="min-h-[36px] rounded-lg px-2.5 text-xs font-semibold text-[var(--accent-primary)] hover:bg-[var(--bg-elevated)]"
                  >
                    {book.prediction ? 'Update' : 'Add prediction'}
                  </button>
                )}
              </div>

              {editingPrediction ? (
                <form onSubmit={handleSavePrediction} className="mt-3 space-y-3">
                  <textarea
                    rows={2}
                    value={predictionDraft}
                    onChange={(e) => setPredictionDraft(e.target.value)}
                    placeholder="What do you think will unfold next time?"
                    className="w-full resize-none rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
                  />
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingPrediction(false)}
                      className="min-h-[40px] rounded-xl border border-[var(--border-subtle)] px-4 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="min-h-[40px] rounded-xl bg-[var(--accent-primary)] px-4 text-xs font-semibold text-[var(--accent-primary-contrast)] hover:bg-[var(--accent-primary-hover)]"
                    >
                      Save Prediction
                    </button>
                  </div>
                </form>
              ) : book.prediction ? (
                <p className="mt-3 font-serif text-base italic leading-relaxed text-[var(--text-primary)]">
                  &ldquo;{book.prediction}&rdquo;
                </p>
              ) : (
                <p className="mt-2 text-sm text-[var(--text-muted)]">
                  Jot a prediction for next session — it greets you when you return and automatically clears once you complete the book.
                </p>
              )}
            </section>
          )}

          {/* Honoring Finished Books: Journey Completed Stamp + "What Stayed With Me?" */}
          {completed && (
            <div className="space-y-4">
              <JourneyCompletedStamp
                completedAt={book.completedAt}
                totalPages={book.totalPages}
              />

              <section className="studio-card rounded-2xl border-[var(--accent-gold)]/45 p-5 sm:p-6">
                <div className="flex items-center gap-2 text-[var(--accent-gold)]">
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  <span className="text-xs font-semibold">Closing Reflection</span>
                </div>
                <h2 className="mt-1 text-xl font-bold text-[var(--text-primary)] sm:text-2xl">
                  What Stayed With Me?
                </h2>
                <p className="mt-1 text-sm text-[var(--text-secondary)]">
                  Honor the journey with the ideas, feelings, or truths you want to carry forward.
                </p>

                <form onSubmit={handleSaveClosing} className="mt-4 space-y-3">
                  <textarea
                    rows={4}
                    value={closingDraft}
                    onChange={(e) => setClosingDraft(e.target.value)}
                    placeholder="Write your closing reflection…"
                    className="w-full resize-none rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-3 text-sm leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-gold)] focus:outline-none"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs font-medium text-[var(--accent-primary)]">
                      {closingSavedBanner ? 'Saved locally on device.' : ''}
                    </span>
                    <button
                      type="submit"
                      className="min-h-[44px] rounded-xl bg-[var(--accent-gold)] px-5 py-2 text-sm font-semibold text-[var(--accent-gold-contrast)] transition-colors hover:bg-[var(--accent-gold-hover)]"
                    >
                      Save Reflection Card
                    </button>
                  </div>
                </form>
              </section>
            </div>
          )}

          {/* Recent Reflections */}
          <section className="studio-card rounded-2xl p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-[var(--text-primary)]">
                Recent Reflections
              </h2>
              {bookSessions.length > 0 && (
                <button
                  type="button"
                  onClick={() => setActiveTab('sessions')}
                  className="text-xs font-semibold text-[var(--accent-primary)] hover:underline"
                >
                  View all ({bookSessions.length})
                </button>
              )}
            </div>

            {bookSessions.filter((s) => s.reflectionAnswer).length === 0 ? (
              <p className="mt-2.5 text-sm text-[var(--text-muted)]">
                Log a reading session to answer one rotating thought-provoking question.
              </p>
            ) : (
              <div className="mt-4 divide-y divide-[var(--border-subtle)]">
                {bookSessions
                  .filter((s) => s.reflectionAnswer)
                  .slice(0, 3)
                  .map((session) => (
                    <div key={session.id} className="py-3.5 first:pt-0 last:pb-0">
                      <p className="font-mono text-xs tabular-nums text-[var(--text-muted)]">
                        {session.date} · p. {session.startPage} → {session.endPage}
                      </p>
                      {session.reflectionPrompt && (
                        <p className="mt-1 font-serif text-sm font-semibold text-[var(--accent-primary)]">
                          {session.reflectionPrompt}
                        </p>
                      )}
                      <p className="mt-1 text-sm leading-relaxed text-[var(--text-primary)]/90">
                        {session.reflectionAnswer}
                      </p>
                    </div>
                  ))}
              </div>
            )}
          </section>
        </div>
      )}

      {safeTab === 'characters' && supportsCharacters && (
        <CharacterObservatory
          bookId={book.id}
          label={peopleLabel === 'Key Figures' ? 'Key Figures Study' : 'Character Observatory'}
          characters={bookCharacters}
          onSaveCharacter={onSaveCharacter}
          onDeleteCharacter={onDeleteCharacter}
        />
      )}

      {safeTab === 'notes' && (
        <NotesPanel
          scopedBookId={book.id}
          books={allBooks}
          notes={notes}
          customBoxes={customBoxes}
          onAddCustomBox={onAddCustomBox}
          onSaveNote={onSaveNote}
          onDeleteNote={onDeleteNote}
          onOpenAuthor={onSelectAuthor}
        />
      )}

      {safeTab === 'sessions' && (
        <section className="space-y-4">
          <h3 className="text-lg font-bold text-[var(--text-primary)] sm:text-xl">
            Session Log
          </h3>
          {bookSessions.length === 0 ? (
            <div className="studio-card rounded-2xl px-6 py-10 text-center">
              <Clock className="mx-auto h-7 w-7 text-[var(--accent-primary)]" aria-hidden="true" />
              <p className="mt-3 text-lg font-bold text-[var(--text-primary)]">
                No sessions logged yet
              </p>
              <p className="mt-1 text-sm text-[var(--text-secondary)]">
                Start the live timer above or tap Log Pages to record your first session.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {bookSessions.map((session) => (
                <article key={session.id} className="studio-card rounded-2xl p-4 sm:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs tabular-nums">
                    <span className="text-[var(--text-secondary)]">
                      {session.date} · {formatReadableDuration(session.durationSeconds)}
                    </span>
                    <span className="font-bold text-[var(--accent-gold)]">
                      +{session.pagesRead} pages · +{session.xpEarned} XP
                    </span>
                  </div>
                  <p className="mt-1.5 font-mono text-xs tabular-nums text-[var(--text-muted)]">
                    Page {session.startPage} → Page {session.endPage}
                  </p>
                  {session.reflectionAnswer && (
                    <div className="mt-3 border-t border-[var(--border-subtle)] pt-3">
                      {session.reflectionPrompt && (
                        <p className="font-serif text-sm font-semibold text-[var(--accent-primary)]">
                          {session.reflectionPrompt}
                        </p>
                      )}
                      <p className="mt-1 text-sm leading-relaxed text-[var(--text-primary)]/90">
                        {session.reflectionAnswer}
                      </p>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      )}
    </motion.div>
  );
};
