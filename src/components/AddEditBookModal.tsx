import React, { useRef, useState } from 'react';
import { ImagePlus, Trash2, X } from 'lucide-react';
import { BOOK_GENRE_OPTIONS, Book, BookGenre } from '../types/reading';
import { compressCoverImage } from '../utils/storage';
import { soundEngine } from '../utils/soundEngine';
import { BookCover } from './BookCover';

interface AddEditBookModalProps {
  initialBook?: Book | null;
  onClose: () => void;
  onSave: (payload: {
    id?: string;
    title: string;
    author: string;
    genre: BookGenre;
    totalPages: number;
    currentPage: number;
    coverImage?: string;
  }) => void;
}

export const AddEditBookModal: React.FC<AddEditBookModalProps> = ({
  initialBook,
  onClose,
  onSave,
}) => {
  const [title, setTitle] = useState(initialBook?.title ?? '');
  const [author, setAuthor] = useState(initialBook?.author ?? '');
  const [genre, setGenre] = useState<BookGenre>(
    initialBook?.genre ?? 'Psychology & Human Mind'
  );
  const [totalPages, setTotalPages] = useState(
    initialBook ? String(initialBook.totalPages) : ''
  );
  const [currentPage, setCurrentPage] = useState(
    initialBook ? String(initialBook.currentPage) : '0'
  );
  const [coverImage, setCoverImage] = useState<string | undefined>(
    initialBook?.coverImage
  );
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setUploading(true);
    try {
      const compressed = await compressCoverImage(file);
      setCoverImage(compressed);
      soundEngine.playPageFlip();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to process image.');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    const trimmedAuthor = author.trim();
    const parsedTotal = parseInt(totalPages, 10);
    const parsedCurrent = parseInt(currentPage || '0', 10);

    if (!trimmedTitle) {
      setError('Please enter a book title.');
      return;
    }
    if (!trimmedAuthor) {
      setError('Please enter the author name.');
      return;
    }
    if (isNaN(parsedTotal) || parsedTotal < 1) {
      setError('Total pages must be at least 1.');
      return;
    }
    const safeCurrent = isNaN(parsedCurrent)
      ? 0
      : Math.min(Math.max(0, parsedCurrent), parsedTotal);

    soundEngine.playWoodTap(1.08);
    onSave({
      id: initialBook?.id,
      title: trimmedTitle,
      author: trimmedAuthor,
      genre,
      totalPages: parsedTotal,
      currentPage: safeCurrent,
      coverImage,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="book-modal-title"
    >
      <div className="studio-card max-h-[92dvh] w-full max-w-xl overflow-y-auto rounded-t-3xl p-6 sm:rounded-2xl">
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-[var(--border-subtle)] sm:hidden" />

        <div className="flex items-center justify-between gap-4">
          <h2 id="book-modal-title" className="text-xl font-bold text-[var(--text-primary)] sm:text-2xl">
            {initialBook ? 'Edit Book Details' : 'Add to Bookshelf'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-5">
          {/* Cover Upload + Preview */}
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <BookCover
              src={coverImage}
              title={title || 'Untitled Book'}
              author={author || 'Author'}
              genre={genre}
              className="h-36 w-24 shrink-0"
              compact
            />

            <div className="flex-1 space-y-2.5">
              <p className="text-sm font-semibold text-[var(--text-primary)]">Book Cover Image</p>
              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                Upload a cover from your device. Stored offline and included in JSON backups.
              </p>
              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                  id="cover-upload-input"
                />
                <label
                  htmlFor="cover-upload-input"
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--accent-primary)]/60"
                >
                  <ImagePlus className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
                  <span>
                    {uploading ? 'Processing…' : coverImage ? 'Change Cover' : 'Upload Cover'}
                  </span>
                </label>

                {coverImage && (
                  <button
                    type="button"
                    onClick={() => setCoverImage(undefined)}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Remove</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="book-title" className="block text-xs font-medium text-[var(--text-secondary)]">
                Book Title
              </label>
              <input
                id="book-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Meditations or The Courage to Be Disliked"
                className="mt-1.5 min-h-[46px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
                required
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="book-author" className="block text-xs font-medium text-[var(--text-secondary)]">
                Author Name
              </label>
              <input
                id="book-author"
                type="text"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder="e.g., Marcus Aurelius"
                className="mt-1.5 min-h-[46px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
                required
              />
            </div>

            <div className="sm:col-span-2">
              <span className="block text-xs font-medium text-[var(--text-secondary)]">
                Genre
              </span>
              <div className="mt-1.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {BOOK_GENRE_OPTIONS.map((g) => {
                  const active = genre === g.name;
                  return (
                    <button
                      key={g.name}
                      type="button"
                      onClick={() => {
                        setGenre(g.name);
                        soundEngine.playWoodTap(1.05);
                      }}
                      className={`min-h-[54px] rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
                        active
                          ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--text-primary)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <span className="block text-xs font-semibold sm:text-sm">{g.name}</span>
                      <span className="mt-0.5 block text-[11px] text-[var(--text-muted)]">
                        {g.hint}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label htmlFor="book-total-pages" className="block text-xs font-medium text-[var(--text-secondary)]">
                Total Pages
              </label>
              <input
                id="book-total-pages"
                type="number"
                inputMode="numeric"
                min={1}
                max={9999}
                value={totalPages}
                onChange={(e) => setTotalPages(e.target.value)}
                placeholder="280"
                className="mt-1.5 min-h-[46px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 font-mono text-sm tabular-nums text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
                required
              />
            </div>

            <div>
              <label htmlFor="book-current-page" className="block text-xs font-medium text-[var(--text-secondary)]">
                Current Page
              </label>
              <input
                id="book-current-page"
                type="number"
                inputMode="numeric"
                min={0}
                max={Number(totalPages) || 9999}
                value={currentPage}
                onChange={(e) => setCurrentPage(e.target.value)}
                placeholder="0"
                className="mt-1.5 min-h-[46px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 font-mono text-sm tabular-nums text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
              />
            </div>
          </div>

          {error && (
            <p className="rounded-xl border border-rose-500/40 bg-rose-950/40 px-3.5 py-2.5 text-xs text-rose-200">
              {error}
            </p>
          )}

          <div className="flex flex-col-reverse gap-2.5 pt-2 sm:flex-row sm:justify-end">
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
              {initialBook ? 'Save Changes' : 'Add Book'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
