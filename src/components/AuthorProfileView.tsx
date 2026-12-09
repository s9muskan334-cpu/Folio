import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  BookMarked,
  BookOpen,
  Camera,
  Check,
  Edit3,
  Globe2,
  Plus,
  Quote,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import { AuthorProfile, Book, NoteEntry, ReadingSession } from '../types/reading';
import {
  getBookPaceEstimate,
  getCompletionPercent,
  isBookCompleted,
  normalizeAuthorKey,
} from '../utils/readingMath';
import { compressAuthorPhoto } from '../utils/storage';
import { soundEngine } from '../utils/soundEngine';
import { BookCover } from './BookCover';
import { JourneyCompletedStamp } from './JourneyCompletedStamp';
import { TiltCard3D } from './TiltCard3D';

interface AuthorProfileViewProps {
  authorName: string;
  authorProfile?: AuthorProfile;
  books: Book[];
  sessions: ReadingSession[];
  notes: NoteEntry[];
  onSaveAuthorProfile: (profile: AuthorProfile) => void;
  onBack: () => void;
  onOpenBook: (bookId: string) => void;
  onOpenBoxInVault: (boxName: string) => void;
}

function getAuthorInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter((p) => p !== '&' && p.length > 0);
  if (parts.length === 0) return 'AU';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export const AuthorProfileView: React.FC<AuthorProfileViewProps> = ({
  authorName,
  authorProfile,
  books,
  sessions,
  notes,
  onSaveAuthorProfile,
  onBack,
  onOpenBook,
  onOpenBoxInVault,
}) => {
  const authorKey = normalizeAuthorKey(authorName);
  const photoInputRef = useRef<HTMLInputElement>(null);

  const [isEditing, setIsEditing] = useState(false);
  const [photoDraft, setPhotoDraft] = useState<string | undefined>(authorProfile?.photo);
  const [nationalityDraft, setNationalityDraft] = useState(authorProfile?.nationality ?? '');
  const [bioDraft, setBioDraft] = useState(authorProfile?.bio ?? '');
  const [worksDraft, setWorksDraft] = useState<string[]>(authorProfile?.notableWorks ?? []);
  const [newWorkInput, setNewWorkInput] = useState('');
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  // Sync local edit drafts whenever switching authors or when profile updates externally
  useEffect(() => {
    setPhotoDraft(authorProfile?.photo);
    setNationalityDraft(authorProfile?.nationality ?? '');
    setBioDraft(authorProfile?.bio ?? '');
    setWorksDraft(authorProfile?.notableWorks ?? []);
    setNewWorkInput('');
    setPhotoError(null);
    setIsEditing(false);
  }, [authorKey, authorProfile?.updatedAt]);

  const authorBooks = useMemo(
    () =>
      books
        .filter((b) => normalizeAuthorKey(b.author) === authorKey)
        .sort((a, b) => b.updatedAt - a.updatedAt),
    [books, authorKey]
  );

  const authorBookIds = useMemo(
    () => new Set(authorBooks.map((b) => b.id)),
    [authorBooks]
  );

  const authorNotes = useMemo(
    () =>
      notes
        .filter((n) => authorBookIds.has(n.bookId))
        .sort((a, b) => b.createdAt - a.createdAt),
    [notes, authorBookIds]
  );

  const finishedCount = authorBooks.filter(isBookCompleted).length;
  const totalPagesRead = authorBooks.reduce((sum, b) => sum + b.currentPage, 0);
  const totalBookPages = authorBooks.reduce((sum, b) => sum + b.totalPages, 0);

  const displayedPhoto = isEditing ? photoDraft : authorProfile?.photo;
  const displayedNationality = authorProfile?.nationality?.trim() || '';
  const displayedBio = authorProfile?.bio?.trim() || '';
  const displayedWorks = authorProfile?.notableWorks ?? [];

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoError(null);
    setUploadingPhoto(true);
    try {
      const compressed = await compressAuthorPhoto(file);
      soundEngine.playPageFlip();
      if (isEditing) {
        setPhotoDraft(compressed);
      } else {
        // Immediate offline save if tapped directly from portrait while viewing
        onSaveAuthorProfile({
          authorKey,
          displayName: authorProfile?.displayName || authorName,
          photo: compressed,
          nationality: authorProfile?.nationality,
          bio: authorProfile?.bio,
          notableWorks: authorProfile?.notableWorks ?? [],
          updatedAt: Date.now(),
        });
      }
    } catch (err) {
      setPhotoError(
        err instanceof Error ? err.message : 'Unable to process selected portrait image.'
      );
    } finally {
      setUploadingPhoto(false);
      if (photoInputRef.current) photoInputRef.current.value = '';
    }
  };

  const handleAddNotableWork = () => {
    const cleaned = newWorkInput.trim();
    if (!cleaned) return;
    if (!worksDraft.some((w) => w.toLowerCase() === cleaned.toLowerCase())) {
      soundEngine.playWoodTap(1.06);
      setWorksDraft((prev) => [...prev, cleaned]);
    }
    setNewWorkInput('');
  };

  const handleRemoveNotableWork = (title: string) => {
    soundEngine.playWoodTap(0.92);
    setWorksDraft((prev) => prev.filter((w) => w !== title));
  };

  const handleSaveProfile = () => {
    const pendingWork = newWorkInput.trim();
    const finalWorks =
      pendingWork && !worksDraft.some((w) => w.toLowerCase() === pendingWork.toLowerCase())
        ? [...worksDraft, pendingWork]
        : worksDraft;

    soundEngine.playPageFlip();
    onSaveAuthorProfile({
      authorKey,
      displayName: authorName.trim(),
      photo: photoDraft,
      nationality: nationalityDraft.trim() || undefined,
      bio: bioDraft.trim() || undefined,
      notableWorks: finalWorks,
      updatedAt: Date.now(),
    });
    setNewWorkInput('');
    setIsEditing(false);
  };

  const handleCancelEdit = () => {
    soundEngine.playWoodTap(0.95);
    setPhotoDraft(authorProfile?.photo);
    setNationalityDraft(authorProfile?.nationality ?? '');
    setBioDraft(authorProfile?.bio ?? '');
    setWorksDraft(authorProfile?.notableWorks ?? []);
    setNewWorkInput('');
    setPhotoError(null);
    setIsEditing(false);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 280, damping: 28 }}
      className="mx-auto w-full max-w-5xl space-y-6 px-4 pt-4 sm:px-6 pb-tablet-safe"
    >
      <div>
        <button
          type="button"
          onClick={() => {
            soundEngine.playWoodTap(0.95);
            onBack();
          }}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back</span>
        </button>
      </div>

      {/* 1. Editable Author Bio & Photo Dossier Card */}
      <section
        aria-label={`Author dossier for ${authorName}`}
        className="studio-card relative overflow-hidden rounded-2xl p-5 sm:p-6"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -right-16 h-56 w-56 rounded-full opacity-20 blur-3xl"
          style={{
            background:
              'radial-gradient(circle, #FF5A79 0%, #8B5CF6 52%, transparent 74%)',
          }}
        />

        <input
          ref={photoInputRef}
          type="file"
          accept="image/*"
          onChange={handlePhotoUpload}
          className="hidden"
          id="author-portrait-upload"
        />

        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          {/* Circular Neon-Bordered Portrait + Name + Nationality */}
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="relative shrink-0 self-start">
              <div className="author-portrait-ring h-24 w-24 rounded-full sm:h-28 sm:w-28">
                <div className="flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-[#101428]">
                  {displayedPhoto ? (
                    <img
                      src={displayedPhoto}
                      alt={`Portrait of ${authorName}`}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="font-serif text-2xl font-bold tracking-wide text-[var(--accent-cyan)] sm:text-3xl">
                      {getAuthorInitials(authorName)}
                    </span>
                  )}
                </div>
              </div>

              {/* Quick Camera Upload Button */}
              <button
                type="button"
                onClick={() => photoInputRef.current?.click()}
                disabled={uploadingPhoto}
                className="absolute right-0 bottom-0 flex h-9 w-9 items-center justify-center rounded-full border border-[var(--bg-card)] bg-[var(--accent-primary)] text-[var(--accent-primary-contrast)] shadow-lg transition-transform hover:scale-105 hover:bg-[var(--accent-primary-hover)] active:scale-95"
                aria-label={`Upload portrait photo for ${authorName}`}
                title="Upload Author Portrait"
              >
                <Camera className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="min-w-0 space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent-cyan)]">
                Author Dossier
              </p>

              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-3xl">
                  {authorName}
                </h1>

                {!isEditing && displayedNationality && (
                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--accent-cyan)]/45 bg-[var(--accent-cyan-soft)] px-2.5 py-1 text-xs font-semibold text-[var(--accent-cyan)]">
                    <Globe2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{displayedNationality}</span>
                  </span>
                )}
              </div>

              {photoError && (
                <p className="text-xs text-rose-300" role="alert">
                  {photoError}
                </p>
              )}
            </div>
          </div>

          {/* Edit / Save Profile Toggle */}
          <div className="flex flex-wrap items-center gap-2 self-start shrink-0">
            {isEditing ? (
              <>
                <button
                  type="button"
                  onClick={handleCancelEdit}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-xs font-semibold text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Cancel</span>
                </button>
                <button
                  type="button"
                  onClick={handleSaveProfile}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-xs font-bold text-[var(--accent-primary-contrast)] neon-coral-glow transition-colors hover:bg-[var(--accent-primary-hover)] active:scale-[0.98]"
                >
                  <Check className="h-3.5 w-3.5 stroke-[2.75]" aria-hidden="true" />
                  <span>Save Profile</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playWoodTap(1.06);
                  setIsEditing(true);
                }}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--accent-primary)]/70 hover:text-[var(--accent-primary)]"
              >
                <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Edit Profile</span>
              </button>
            )}
          </div>
        </div>

        {/* Bio, Nationality & Other Notable Works (View Mode vs Edit Mode) */}
        {isEditing ? (
          <div className="relative mt-6 space-y-4 border-t border-[var(--border-subtle)] pt-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="author-nationality-input"
                  className="block text-xs font-semibold text-[var(--text-secondary)]"
                >
                  Nationality
                </label>
                <input
                  id="author-nationality-input"
                  type="text"
                  value={nationalityDraft}
                  onChange={(e) => setNationalityDraft(e.target.value)}
                  placeholder="e.g., Japanese, Roman, Israeli-American"
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-cyan)] focus:outline-none"
                />
              </div>

              <div className="flex flex-col justify-end">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => photoInputRef.current?.click()}
                    disabled={uploadingPhoto}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--accent-cyan)]/45 bg-[var(--accent-cyan-soft)] px-4 py-2 text-xs font-semibold text-[var(--accent-cyan)] transition-colors hover:border-[var(--accent-cyan)]"
                  >
                    <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{photoDraft ? 'Change Portrait Photo' : 'Upload Portrait Photo'}</span>
                  </button>

                  {photoDraft && (
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playWoodTap(0.9);
                        setPhotoDraft(undefined);
                      }}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)] hover:border-rose-500/50 hover:text-rose-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Remove</span>
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div>
              <label
                htmlFor="author-bio-input"
                className="block text-xs font-semibold text-[var(--text-secondary)]"
              >
                Brief Description / Bio
              </label>
              <textarea
                id="author-bio-input"
                rows={3}
                value={bioDraft}
                onChange={(e) => setBioDraft(e.target.value)}
                placeholder="Notes about their life, philosophy, recurring themes, or writing style…"
                className="mt-1.5 w-full resize-none rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-cyan)] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="author-notable-work-input"
                className="block text-xs font-semibold text-[var(--text-secondary)]"
              >
                Other Notable Works
              </label>
              <div className="mt-1.5 flex gap-2">
                <input
                  id="author-notable-work-input"
                  type="text"
                  value={newWorkInput}
                  onChange={(e) => setNewWorkInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddNotableWork();
                    }
                  }}
                  placeholder="Add another book title by this author…"
                  className="min-h-[44px] flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-cyan)] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleAddNotableWork}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--accent-primary)]/50 bg-[var(--accent-primary-soft)] px-4 py-2 text-xs font-bold text-[var(--accent-primary)] hover:border-[var(--accent-primary)] whitespace-nowrap shrink-0"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Add Title</span>
                </button>
              </div>

              {worksDraft.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {worksDraft.map((work) => (
                    <span
                      key={work}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)]"
                    >
                      <BookMarked
                        className="h-3 w-3 text-[var(--accent-violet)]"
                        aria-hidden="true"
                      />
                      <span>{work}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveNotableWork(work)}
                        className="ml-0.5 rounded-md p-0.5 text-[var(--text-muted)] transition-colors hover:bg-white/10 hover:text-[var(--accent-primary)]"
                        aria-label={`Remove ${work}`}
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="relative mt-5 space-y-4 border-t border-[var(--border-subtle)] pt-5">
            {displayedBio ? (
              <p className="max-w-3xl text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
                {displayedBio}
              </p>
            ) : (
              <p className="text-sm italic text-[var(--text-muted)]">
                Tap Edit Profile to add {authorName}&rsquo;s nationality, a brief bio on their writing style or philosophy, and other notable works.
              </p>
            )}

            {displayedWorks.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-semibold text-[var(--text-muted)]">
                  Other Notable Works
                </p>
                <div className="flex flex-wrap gap-2">
                  {displayedWorks.map((work) => (
                    <span
                      key={work}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/80 px-3 py-1.5 text-xs font-medium text-[var(--text-primary)]"
                    >
                      <BookMarked
                        className="h-3.5 w-3.5 text-[var(--accent-violet)]"
                        aria-hidden="true"
                      />
                      <span>{work}</span>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Automatic Reading & Quote Rollup Metrics Strip */}
        <div className="relative mt-5 flex flex-wrap items-center gap-6 border-t border-[var(--border-subtle)] pt-4">
          <div>
            <p className="text-xs text-[var(--text-muted)]">Books in Library</p>
            <p className="mt-0.5 font-mono text-xl font-bold tabular-nums text-[var(--text-primary)]">
              {authorBooks.length}
              <span className="ml-1.5 text-xs font-normal text-[var(--text-secondary)]">
                ({finishedCount} finished)
              </span>
            </p>
          </div>

          <div className="h-8 w-px bg-[var(--border-subtle)]" aria-hidden="true" />

          <div>
            <p className="text-xs text-[var(--text-muted)]">Total Pages Read</p>
            <p className="mt-0.5 font-mono text-xl font-bold tabular-nums text-[var(--accent-cyan)]">
              {totalPagesRead.toLocaleString()}
              <span className="ml-1 text-xs font-normal text-[var(--text-muted)]">
                / {totalBookPages.toLocaleString()}
              </span>
            </p>
          </div>

          <div className="h-8 w-px bg-[var(--border-subtle)]" aria-hidden="true" />

          <div>
            <p className="text-xs text-[var(--text-muted)]">Saved Quotes</p>
            <p className="mt-0.5 font-mono text-xl font-bold tabular-nums text-[var(--accent-primary)]">
              {authorNotes.length}
            </p>
          </div>
        </div>
      </section>

      {/* 2. Automatic Rollup: Books Added / Finished by Author */}
      <section aria-label={`Books by ${authorName}`} className="space-y-4">
        <div className="flex items-center gap-2">
          <BookOpen className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
          <h2 className="text-lg font-bold text-[var(--text-primary)] sm:text-xl">
            Books in Your Library ({authorBooks.length})
          </h2>
        </div>

        {authorBooks.length === 0 ? (
          <div className="studio-card rounded-2xl p-6 text-sm text-[var(--text-secondary)]">
            No books found for this author yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {authorBooks.map((book, idx) => {
              const percent = getCompletionPercent(book);
              const completed = isBookCompleted(book);
              const pace = getBookPaceEstimate(book, sessions);

              return (
                <TiltCard3D
                  key={book.id}
                  asButton
                  index={idx}
                  onClick={() => {
                    soundEngine.playPageFlip();
                    onOpenBook(book.id);
                  }}
                  className="studio-card-interactive flex w-full items-stretch gap-4 rounded-2xl p-4 text-left"
                >
                  <BookCover
                    src={book.coverImage}
                    title={book.title}
                    author={book.author}
                    genre={book.genre}
                    className="h-32 w-22 shrink-0"
                    compact
                  />
                  <div className="flex min-w-0 flex-1 flex-col justify-between py-0.5">
                    <div>
                      <p className="truncate text-xs text-[var(--text-muted)]">{book.genre}</p>
                      <h3 className="mt-1 text-base font-bold leading-snug text-[var(--text-primary)] line-clamp-2">
                        {book.title}
                      </h3>
                    </div>

                    <div className="mt-3 space-y-2">
                      <div className="flex items-baseline justify-between font-mono text-xs tabular-nums">
                        <span
                          className={`font-semibold ${
                            completed
                              ? 'text-[var(--accent-cyan)]'
                              : 'text-[var(--accent-primary)]'
                          }`}
                        >
                          {percent}%
                        </span>
                        <span className="text-[var(--text-secondary)]">
                          p. {book.currentPage} / {book.totalPages}
                        </span>
                      </div>

                      <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-canvas)]">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${percent}%`,
                            backgroundColor: completed
                              ? 'var(--accent-cyan)'
                              : 'var(--accent-primary)',
                          }}
                        />
                      </div>

                      <div className="text-xs text-[var(--text-muted)]">
                        {completed ? (
                          <JourneyCompletedStamp
                            completedAt={book.completedAt}
                            totalPages={book.totalPages}
                            compact
                          />
                        ) : (
                          <span className="font-mono tabular-nums">
                            Est. {pace.estimatedFinishDate} · ~{pace.daysLeft}d left
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </TiltCard3D>
              );
            })}
          </div>
        )}
      </section>

      {/* 3. Automatic Rollup: Quotes Saved from Author's Works */}
      <section aria-label={`Quotes from ${authorName}`} className="space-y-4">
        <div className="flex items-center gap-2">
          <Quote className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
          <h2 className="text-lg font-bold text-[var(--text-primary)] sm:text-xl">
            Quotes Collected ({authorNotes.length})
          </h2>
        </div>

        {authorNotes.length === 0 ? (
          <div className="studio-card rounded-2xl px-6 py-10 text-center">
            <p className="text-base font-bold text-[var(--text-primary)]">
              No quotes saved from {authorName} yet
            </p>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Open any of their books above to add quotations into your Quote Vault boxes.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {authorNotes.map((note, idx) => {
              const book = authorBooks.find((b) => b.id === note.bookId);
              return (
                <TiltCard3D
                  key={note.id}
                  index={idx + authorBooks.length}
                  className="studio-card rounded-2xl p-5"
                >
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--text-muted)]">
                    {book && (
                      <>
                        <button
                          type="button"
                          onClick={() => onOpenBook(book.id)}
                          className="font-semibold text-[var(--accent-primary)] hover:underline"
                        >
                          {book.title}
                        </button>
                        <span aria-hidden="true">·</span>
                      </>
                    )}
                    <span className="inline-flex flex-wrap items-center gap-1.5 text-[var(--text-secondary)]">
                      <Tag className="h-3 w-3 text-[var(--accent-cyan)]" aria-hidden="true" />
                      {note.themeTags.map((box, bIdx) => (
                        <React.Fragment key={box}>
                          {bIdx > 0 && <span aria-hidden="true">/</span>}
                          <button
                            type="button"
                            onClick={() => onOpenBoxInVault(box)}
                            className="hover:text-[var(--accent-primary)] hover:underline"
                          >
                            {box}
                          </button>
                        </React.Fragment>
                      ))}
                    </span>
                  </div>

                  <blockquote className="mt-3 font-serif text-lg italic leading-relaxed text-[var(--text-primary)]">
                    &ldquo;{note.content}&rdquo;
                  </blockquote>

                  {note.speaker && (
                    <p className="mt-2 text-sm font-semibold text-[var(--accent-primary)]">
                      — {note.speaker}
                    </p>
                  )}

                  {note.interpretation && (
                    <p className="mt-3 border-t border-[var(--border-subtle)] pt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
                      {note.interpretation}
                    </p>
                  )}
                </TiltCard3D>
              );
            })}
          </div>
        )}
      </section>
    </motion.div>
  );
};
