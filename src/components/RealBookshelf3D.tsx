import React, { useMemo, useState } from 'react';
import { Check, Plus } from 'lucide-react';
import { ActiveTimerState, Book, BookGenre, ReadingSession } from '../types/reading';
import {
  getBookPaceEstimate,
  getCompletionPercent,
  isBookCompleted,
} from '../utils/readingMath';
import { soundEngine } from '../utils/soundEngine';
import { SpineRect } from './BookOpeningStage';

type ShelfFilter = 'all' | 'reading' | 'completed';

interface RealBookshelf3DProps {
  books: Book[];
  sessions: ReadingSession[];
  activeTimer: ActiveTimerState;
  hiddenBookId?: string | null;
  settledBookId?: string | null;
  onSelectBook: (bookId: string, originRect?: SpineRect) => void;
  onSelectAuthor: (authorName: string) => void;
  onAddBook: () => void;
}

interface SpineStyle {
  gradient: string;
  ridgeColor: string;
  accentBar: string;
}

const GENRE_SPINE_PALETTES: Record<BookGenre, SpineStyle[]> = {
  'Slice-of-Life & Fiction': [
    {
      gradient: 'linear-gradient(90deg, #3D1734 0%, #582049 38%, #36142E 82%, #240D1F 100%)',
      ridgeColor: 'rgba(255, 90, 121, 0.5)',
      accentBar: '#FF5A79',
    },
    {
      gradient: 'linear-gradient(90deg, #2C1846 0%, #412366 38%, #281540 82%, #1A0E2B 100%)',
      ridgeColor: 'rgba(255, 118, 145, 0.45)',
      accentBar: '#FF7691',
    },
  ],
  'Psychology & Human Mind': [
    {
      gradient: 'linear-gradient(90deg, #251B54 0%, #3A2A7D 38%, #22194D 82%, #150F33 100%)',
      ridgeColor: 'rgba(139, 92, 246, 0.58)',
      accentBar: '#8B5CF6',
    },
    {
      gradient: 'linear-gradient(90deg, #1F1F52 0%, #30307A 38%, #1C1C48 82%, #111130 100%)',
      ridgeColor: 'rgba(56, 189, 248, 0.48)',
      accentBar: '#38BDF8',
    },
  ],
  'Biography & Memoir': [
    {
      gradient: 'linear-gradient(90deg, #3A1B3D 0%, #522657 38%, #331736 82%, #210E24 100%)',
      ridgeColor: 'rgba(255, 90, 121, 0.48)',
      accentBar: '#FF5A79',
    },
  ],
  'Subject & Academic': [
    {
      gradient: 'linear-gradient(90deg, #112A48 0%, #1B406C 38%, #102642 82%, #09172B 100%)',
      ridgeColor: 'rgba(56, 189, 248, 0.58)',
      accentBar: '#38BDF8',
    },
  ],
  'Philosophy & Self-Growth': [
    {
      gradient: 'linear-gradient(90deg, #1E1C4A 0%, #2F2B70 38%, #1A1840 82%, #100E2B 100%)',
      ridgeColor: 'rgba(167, 139, 250, 0.54)',
      accentBar: '#8B5CF6',
    },
  ],
  'General Non-Fiction': [
    {
      gradient: 'linear-gradient(90deg, #192647 0%, #263A6B 38%, #162240 82%, #0E162B 100%)',
      ridgeColor: 'rgba(56, 189, 248, 0.48)',
      accentBar: '#38BDF8',
    },
  ],
};

function getSpineMetrics(book: Book, index: number) {
  const thicknessPx = Math.round(Math.min(84, Math.max(52, 42 + book.totalPages / 11.5)));
  const hash = book.title.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), index * 17);
  const heightPx = 232 + (hash % 5) * 8;
  const palettes = GENRE_SPINE_PALETTES[book.genre] ?? GENRE_SPINE_PALETTES['General Non-Fiction'];
  const palette = palettes[hash % palettes.length];
  return { thicknessPx, heightPx, palette };
}

export const RealBookshelf3D: React.FC<RealBookshelf3DProps> = ({
  books,
  sessions,
  activeTimer,
  hiddenBookId = null,
  settledBookId = null,
  onSelectBook,
  onSelectAuthor,
  onAddBook,
}) => {
  const [filter, setFilter] = useState<ShelfFilter>('all');

  const counts = useMemo(() => {
    const completed = books.filter(isBookCompleted).length;
    return {
      all: books.length,
      reading: books.length - completed,
      completed,
    };
  }, [books]);

  const filteredBooks = useMemo(() => {
    const sorted = [...books].sort((a, b) => b.updatedAt - a.updatedAt);
    if (filter === 'reading') return sorted.filter((b) => !isBookCompleted(b));
    if (filter === 'completed') return sorted.filter(isBookCompleted);
    return sorted;
  }, [books, filter]);

  const shelfRows = useMemo(() => {
    const rows: Book[][] = [];
    const perRow = 7;
    for (let i = 0; i < filteredBooks.length; i += perRow) {
      rows.push(filteredBooks.slice(i, i + perRow));
    }
    return rows;
  }, [filteredBooks]);

  const shelfAuthors = useMemo(() => {
    const map = new Map<string, string>();
    for (const book of filteredBooks) {
      const key = book.author.trim().toLowerCase();
      if (key && !map.has(key)) {
        map.set(key, book.author.trim());
      }
    }
    return Array.from(map.values());
  }, [filteredBooks]);

  const handleSpineTap = (book: Book, e: React.MouseEvent<HTMLButtonElement>) => {
    const domRect = e.currentTarget.getBoundingClientRect();
    const rect: SpineRect = {
      left: domRect.left,
      top: domRect.top,
      width: domRect.width,
      height: domRect.height,
    };
    soundEngine.playPageFlip();
    onSelectBook(book.id, rect);
  };

  return (
    <section aria-label="Interactive 3D real bookshelf" className="space-y-4">
      {/* Shelf Header & Filter Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-2xl">
            3D Bookshelf
          </h2>
          <p className="mt-0.5 text-xs text-[var(--text-muted)]">
            Tap any book spine to pull it forward, rotate its holographic cover, and open it from its 3D hinge.
          </p>
        </div>

        <div
          className="flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-1"
          role="tablist"
          aria-label="Filter bookshelf"
        >
          {(
            [
              { id: 'all', label: `All (${counts.all})` },
              { id: 'reading', label: `Active (${counts.reading})` },
              { id: 'completed', label: `Completed (${counts.completed})` },
            ] as const
          ).map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setFilter(tab.id);
                  soundEngine.playWoodTap(1.06);
                }}
                className={`min-h-[38px] rounded-lg px-3 py-1.5 text-xs font-bold transition-all whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-contrast)] neon-coral-glow'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {filteredBooks.length === 0 ? (
        <div className="studio-card rounded-2xl px-6 py-12 text-center">
          <p className="text-xl font-bold text-[var(--text-primary)]">
            {books.length === 0
              ? 'Your 3D bookshelf is ready for its first volume.'
              : 'No books on this shelf filter yet.'}
          </p>
          <p className="mx-auto mt-2 max-w-md text-sm text-[var(--text-secondary)]">
            Add a book with its cover image, genre, and page count to see its spine stand upright on your shelf.
          </p>
          <button
            type="button"
            onClick={onAddBook}
            className="mt-5 inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-[var(--accent-primary)] px-5 py-2.5 text-sm font-bold text-[var(--accent-primary-contrast)] neon-coral-glow transition-colors hover:bg-[var(--accent-primary-hover)]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add a Book</span>
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {shelfRows.map((rowBooks, rowIdx) => (
            <div key={rowIdx} className="shelf-bay overflow-hidden rounded-2xl pt-7">
              {/* Upright Book Spines Row */}
              <div className="overflow-x-auto px-5 sm:px-7">
                <div className="flex min-h-[276px] items-end gap-2.5 sm:gap-3.5 pb-0">
                  {rowBooks.map((book, idx) => {
                    const globalIdx = rowIdx * 7 + idx;
                    const { thicknessPx, heightPx, palette } = getSpineMetrics(book, globalIdx);
                    const percent = getCompletionPercent(book);
                    const completed = isBookCompleted(book);
                    const pace = getBookPaceEstimate(book, sessions);
                    const isHiddenInFlight = hiddenBookId === book.id;
                    const isJustSettled = settledBookId === book.id;
                    const hasActiveTimer =
                      activeTimer.bookId === book.id &&
                      (activeTimer.isRunning || activeTimer.accumulatedSeconds > 0);

                    return (
                      <button
                        key={book.id}
                        type="button"
                        data-book-spine-id={book.id}
                        onClick={(e) => handleSpineTap(book, e)}
                        style={{
                          width: `${thicknessPx}px`,
                          height: `${heightPx}px`,
                          background: palette.gradient,
                          opacity: isHiddenInFlight ? 0.14 : 1,
                        }}
                        aria-label={`Open ${book.title} by ${book.author} — ${percent}% read`}
                        title={`${book.title} — ${book.author} (${book.currentPage}/${book.totalPages}p · ${
                          completed ? 'Completed' : `Est. ${pace.estimatedFinishDate}`
                        })`}
                        className={`book-spine-3d group relative flex shrink-0 cursor-pointer flex-col items-center justify-between overflow-hidden rounded-t-[7px] rounded-b-[2px] border border-white/14 px-1 py-2.5 text-center focus-visible:outline-2 focus-visible:outline-[var(--accent-cyan)] ${
                          isJustSettled ? 'book-spine-settled' : ''
                        } ${
                          hasActiveTimer
                            ? 'ring-2 ring-[var(--accent-primary)] shadow-[0_0_24px_rgba(255,90,121,0.58)]'
                            : ''
                        }`}
                      >
                        {/* Top Page Block Bevel */}
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute top-0 right-1 left-1 h-[3px] rounded-b-sm bg-white/30"
                        />

                        {/* Left Cyan + Right Coral Edge Rim Sheen on Hover */}
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute top-1 bottom-1 left-0 w-[1.5px] bg-gradient-to-b from-[#38BDF8]/0 via-[#38BDF8]/75 to-[#38BDF8]/0 opacity-0 transition-opacity duration-200 group-hover:opacity-100"
                        />
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute top-1 bottom-1 right-0 w-[1.5px] bg-gradient-to-b from-[#FF5A79]/0 via-[#FF5A79]/85 to-[#FF5A79]/0 opacity-0 transition-opacity duration-200 group-hover:opacity-100"
                        />

                        {/* Upper Spine Ridge Lines */}
                        <div
                          aria-hidden="true"
                          className="pointer-events-none flex w-full flex-col gap-1 px-0.5 pt-1"
                        >
                          <span
                            className="block h-[2px] w-full rounded-full"
                            style={{
                              backgroundColor: hasActiveTimer
                                ? '#FF5A79'
                                : completed
                                ? '#38BDF8'
                                : palette.ridgeColor,
                            }}
                          />
                          <span className="block h-px w-full bg-white/15" />
                        </div>

                        {/* Vertical Spine Typography: Book Title + Author Name */}
                        <div className="spine-vertical-text flex min-h-0 flex-1 items-center justify-center gap-1.5 overflow-hidden py-1.5">
                          <span className="max-h-[140px] truncate text-[12px] font-extrabold tracking-wide text-[#F8FAFC] drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
                            {book.title}
                          </span>
                          <span className="max-h-[115px] truncate text-[10px] font-medium text-[#CBD5E1]/90">
                            {book.author}
                          </span>
                        </div>

                        {/* Lower Spine Ridge + Progress Indicator */}
                        <div className="w-full space-y-1.5 px-1">
                          <div className="flex items-center justify-center font-mono text-[9.5px] font-bold tabular-nums">
                            {completed ? (
                              <span
                                className="inline-flex items-center gap-0.5 text-[var(--accent-cyan)]"
                                aria-label="Completed"
                              >
                                <Check className="h-3 w-3 stroke-[3]" aria-hidden="true" />
                              </span>
                            ) : (
                              <span
                                className={
                                  hasActiveTimer
                                    ? 'text-[var(--accent-primary)]'
                                    : 'text-[#E2E8F0]/85'
                                }
                              >
                                {percent}%
                              </span>
                            )}
                          </div>

                          {/* Glowing Spine Progress Bar */}
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-black/45">
                            <div
                              className="h-full rounded-full"
                              style={{
                                width: `${percent}%`,
                                backgroundColor: completed
                                  ? '#38BDF8'
                                  : hasActiveTimer
                                  ? '#FF5A79'
                                  : palette.accentBar,
                                boxShadow: completed
                                  ? '0 0 8px rgba(56, 189, 248, 0.85)'
                                  : '0 0 8px rgba(255, 90, 121, 0.75)',
                              }}
                            />
                          </div>

                          <span
                            aria-hidden="true"
                            className="block h-[2px] w-full rounded-full"
                            style={{ backgroundColor: palette.ridgeColor }}
                          />
                        </div>
                      </button>
                    );
                  })}

                  {/* Quick Add Book Bookend */}
                  {rowIdx === shelfRows.length - 1 && (
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playWoodTap(1.06);
                        onAddBook();
                      }}
                      className="flex h-[210px] w-[52px] shrink-0 flex-col items-center justify-center gap-2 rounded-t-[7px] border border-dashed border-[var(--border-strong)] bg-[var(--bg-card)]/40 text-[var(--text-muted)] transition-colors hover:border-[var(--accent-primary)] hover:bg-[var(--accent-primary-soft)] hover:text-[var(--text-primary)]"
                      aria-label="Add a new book to the shelf"
                      title="Add a new book"
                    >
                      <Plus className="h-5 w-5 text-[var(--accent-primary)]" aria-hidden="true" />
                      <span className="spine-vertical-text text-[10.5px] font-semibold">
                        Add Book
                      </span>
                    </button>
                  )}
                </div>
              </div>

              {/* Realistic 3D Indigo-Wood Shelf Plank Ledge */}
              <div className="relative">
                <div className="shelf-plank-top h-3.5 w-full" />
                <div className="shelf-plank-front h-5 w-full" />
              </div>
            </div>
          ))}

          {/* Clickable Author Index right beneath the 3D shelves */}
          {shelfAuthors.length > 0 && (
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 px-1 text-xs text-[var(--text-muted)]">
              <span className="font-semibold text-[var(--text-secondary)]">
                Authors on shelf:
              </span>
              {shelfAuthors.map((author, index) => (
                <React.Fragment key={author}>
                  {index > 0 && <span aria-hidden="true">·</span>}
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playWoodTap(1.05);
                      onSelectAuthor(author);
                    }}
                    className="min-h-[32px] font-medium text-[var(--accent-cyan)] transition-colors hover:text-[var(--accent-primary)] hover:underline"
                  >
                    {author}
                  </button>
                </React.Fragment>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
};
