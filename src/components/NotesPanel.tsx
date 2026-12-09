import React, { useMemo, useState } from 'react';
import { BookOpen, Edit3, Plus, Search, Tag, Trash2, X } from 'lucide-react';
import { Book, NoteEntry, PRESET_THEME_TAGS } from '../types/reading';
import { soundEngine } from '../utils/soundEngine';
import { TiltCard3D } from './TiltCard3D';

interface NotesPanelProps {
  scopedBookId?: string;
  initialTagFilter?: string | null;
  books: Book[];
  notes: NoteEntry[];
  customBoxes?: string[];
  onAddCustomBox?: (boxName: string) => void;
  onSaveNote: (
    note: Omit<NoteEntry, 'id' | 'createdAt' | 'updatedAt' | 'lastRecalledAt'> & {
      id?: string;
    }
  ) => void;
  onDeleteNote: (noteId: string) => void;
  onOpenBook?: (bookId: string) => void;
  onOpenAuthor?: (authorName: string) => void;
  onSelectThemeTag?: (tag: string) => void;
}

export const NotesPanel: React.FC<NotesPanelProps> = ({
  scopedBookId,
  initialTagFilter = null,
  books,
  notes,
  customBoxes = [],
  onAddCustomBox,
  onSaveNote,
  onDeleteNote,
  onOpenBook,
  onOpenAuthor,
  onSelectThemeTag,
}) => {
  const [selectedBox, setSelectedBox] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Form state (NO page number field)
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [bookId, setBookId] = useState<string>(scopedBookId ?? books[0]?.id ?? '');
  const [content, setContent] = useState('');
  const [speaker, setSpeaker] = useState('');
  const [interpretation, setInterpretation] = useState('');
  const [assignedBoxes, setAssignedBoxes] = useState<string[]>(['Life Lessons']);
  const [customBoxInput, setCustomBoxInput] = useState('');

  const scopedNotes = useMemo(() => {
    const base = scopedBookId
      ? notes.filter((n) => n.bookId === scopedBookId)
      : notes;
    return [...base].sort((a, b) => b.createdAt - a.createdAt);
  }, [notes, scopedBookId]);

  const allBoxOptions = useMemo(() => {
    const boxSet = new Set<string>([...PRESET_THEME_TAGS, ...customBoxes]);
    for (const n of notes) {
      for (const t of n.themeTags) {
        if (t.trim()) boxSet.add(t.trim());
      }
    }
    return Array.from(boxSet);
  }, [notes, customBoxes]);

  const activeFilterBox = initialTagFilter ?? selectedBox;

  const filteredNotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return scopedNotes.filter((n) => {
      if (
        activeFilterBox &&
        activeFilterBox !== 'All' &&
        !n.themeTags.some((t) => t.toLowerCase() === activeFilterBox.toLowerCase())
      ) {
        return false;
      }
      if (!q) return true;
      const book = books.find((b) => b.id === n.bookId);
      const haystack = [
        n.content,
        n.speaker,
        n.interpretation,
        ...n.themeTags,
        book?.title,
        book?.author,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [scopedNotes, activeFilterBox, searchQuery, books]);

  const openNewNote = () => {
    soundEngine.playWoodTap(1.06);
    setEditingId(undefined);
    setBookId(scopedBookId ?? books[0]?.id ?? '');
    setContent('');
    setSpeaker('');
    setInterpretation('');
    setAssignedBoxes(
      activeFilterBox && activeFilterBox !== 'All'
        ? [activeFilterBox]
        : ['Life Lessons']
    );
    setCustomBoxInput('');
    setFormOpen(true);
  };

  const openEditNote = (note: NoteEntry) => {
    soundEngine.playWoodTap(1.04);
    setEditingId(note.id);
    setBookId(note.bookId);
    setContent(note.content);
    setSpeaker(note.speaker ?? '');
    setInterpretation(note.interpretation ?? '');
    setAssignedBoxes(note.themeTags.length > 0 ? [...note.themeTags] : ['Life Lessons']);
    setCustomBoxInput('');
    setFormOpen(true);
  };

  const toggleBox = (box: string) => {
    soundEngine.playWoodTap(1.04);
    setAssignedBoxes((prev) =>
      prev.includes(box) ? prev.filter((b) => b !== box) : [...prev, box]
    );
  };

  const handleAddCustomBox = () => {
    const cleaned = customBoxInput.trim();
    if (!cleaned) return;
    soundEngine.playWoodTap(1.08);
    onAddCustomBox?.(cleaned);
    if (!assignedBoxes.some((b) => b.toLowerCase() === cleaned.toLowerCase())) {
      setAssignedBoxes((prev) => [...prev, cleaned]);
    }
    setCustomBoxInput('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const targetBookId = scopedBookId ?? bookId;
    if (!content.trim() || !targetBookId) return;

    const finalBoxes =
      assignedBoxes.length > 0
        ? assignedBoxes
        : customBoxInput.trim()
        ? [customBoxInput.trim()]
        : ['Life Lessons'];

    if (customBoxInput.trim()) {
      onAddCustomBox?.(customBoxInput.trim());
    }

    soundEngine.playPageFlip();
    onSaveNote({
      id: editingId,
      bookId: targetBookId,
      content: content.trim(),
      speaker: speaker.trim() || undefined,
      interpretation: interpretation.trim() || undefined,
      themeTags: Array.from(new Set(finalBoxes)),
    });
    setFormOpen(false);
  };

  const canAdd = Boolean(scopedBookId || books.length > 0);
  const formBoxChoices = Array.from(new Set([...allBoxOptions, ...assignedBoxes]));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold text-[var(--text-primary)] sm:text-xl">
            {scopedBookId
              ? 'Saved Quotes & Highlights'
              : activeFilterBox && activeFilterBox !== 'All'
              ? `${activeFilterBox} (${filteredNotes.length})`
              : `All Saved Quotes (${filteredNotes.length})`}
          </h3>
          <p className="mt-0.5 text-xs text-[var(--text-muted)]">
            Save passages with speaker attribution, your interpretation, and one or more Quote Boxes.
          </p>
        </div>

        {!formOpen && canAdd && (
          <button
            type="button"
            onClick={openNewNote}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-sm font-semibold text-[var(--accent-primary-contrast)] transition-colors hover:bg-[var(--accent-primary-hover)] active:scale-[0.98]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Save Quote</span>
          </button>
        )}
      </div>

      {/* Book-scoped Box Filters */}
      {scopedBookId && (
        <div
          className="flex flex-wrap items-center gap-2"
          role="tablist"
          aria-label="Filter quotes by box"
        >
          <button
            type="button"
            role="tab"
            aria-selected={selectedBox === 'All'}
            onClick={() => {
              soundEngine.playWoodTap(1.04);
              setSelectedBox('All');
            }}
            className={`min-h-[38px] rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              selectedBox === 'All'
                ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-primary-contrast)]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            All ({scopedNotes.length})
          </button>

          {allBoxOptions.map((box) => {
            const count = scopedNotes.filter((n) => n.themeTags.includes(box)).length;
            if (count === 0 && !PRESET_THEME_TAGS.includes(box)) return null;
            const active = selectedBox === box;
            return (
              <button
                key={box}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  soundEngine.playWoodTap(1.05);
                  setSelectedBox(box);
                }}
                className={`min-h-[38px] rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-primary-contrast)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {box} ({count})
              </button>
            );
          })}
        </div>
      )}

      {/* Search Bar */}
      {(!scopedBookId || scopedNotes.length >= 3) && (
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search quotes, speakers, authors, or interpretations…"
            className="min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] py-2 pr-4 pl-10 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
          />
        </div>
      )}

      {/* Add / Edit Quote Form (No Page Number Field) */}
      {formOpen && (
        <form
          onSubmit={handleSubmit}
          className="studio-card space-y-4 rounded-2xl border-[var(--accent-primary)]/50 p-5"
        >
          <div className="flex items-center justify-between">
            <h4 className="text-lg font-bold text-[var(--text-primary)]">
              {editingId ? 'Edit Quote' : 'Save Quote / Highlight'}
            </h4>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
              aria-label="Close quote form"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {!scopedBookId && (
            <div>
              <label
                htmlFor="quote-book-select"
                className="block text-xs font-medium text-[var(--text-secondary)]"
              >
                Book
              </label>
              <select
                id="quote-book-select"
                value={bookId}
                onChange={(e) => setBookId(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                required
              >
                {books.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.title} — {b.author}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label
              htmlFor="quote-passage"
              className="block text-xs font-medium text-[var(--text-secondary)]"
            >
              Quote / Highlight
            </label>
            <textarea
              id="quote-passage"
              rows={3}
              required
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Paste or type the passage you want to keep…"
              className="mt-1.5 w-full resize-none rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 font-serif text-base italic leading-relaxed text-[var(--text-primary)] placeholder:font-sans placeholder:not-italic placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="quote-speaker"
              className="block text-xs font-medium text-[var(--text-secondary)]"
            >
              Character / Speaker
            </label>
            <input
              id="quote-speaker"
              type="text"
              value={speaker}
              onChange={(e) => setSpeaker(e.target.value)}
              placeholder="e.g., Marcus Aurelius, Kazu Tokita, or Author"
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="quote-interpretation"
              className="block text-xs font-medium text-[var(--text-secondary)]"
            >
              My Interpretation
            </label>
            <textarea
              id="quote-interpretation"
              rows={2}
              value={interpretation}
              onChange={(e) => setInterpretation(e.target.value)}
              placeholder="What does this mean to you, or why did it stand out?"
              className="mt-1.5 w-full resize-none rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
            />
          </div>

          {/* 7 Clean Quotation Boxes + Custom Box */}
          <div className="space-y-2.5">
            <span className="block text-xs font-medium text-[var(--text-secondary)]">
              Assign to Quote Boxes
            </span>
            <div className="flex flex-wrap gap-2">
              {formBoxChoices.map((box) => {
                const selected = assignedBoxes.includes(box);
                return (
                  <button
                    key={box}
                    type="button"
                    onClick={() => toggleBox(box)}
                    className={`min-h-[38px] rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                      selected
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {selected ? '✓ ' : '+ '}
                    {box}
                  </button>
                );
              })}
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={customBoxInput}
                onChange={(e) => setCustomBoxInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddCustomBox();
                  }
                }}
                placeholder="Type a custom box name (e.g., Economics, Leadership)…"
                className="min-h-[42px] flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
              />
              <button
                type="button"
                onClick={handleAddCustomBox}
                className="min-h-[42px] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-primary)]/60 whitespace-nowrap shrink-0"
              >
                + Custom Box
              </button>
            </div>
          </div>

          <div className="flex flex-col-reverse gap-2.5 pt-1 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="min-h-[44px] rounded-xl border border-[var(--border-subtle)] px-4 py-2 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[44px] rounded-xl bg-[var(--accent-primary)] px-5 py-2 text-sm font-semibold text-[var(--accent-primary-contrast)] hover:bg-[var(--accent-primary-hover)]"
            >
              {editingId ? 'Save Changes' : 'Save Quote'}
            </button>
          </div>
        </form>
      )}

      {/* Clean Wall of Quotes */}
      {filteredNotes.length === 0 && !formOpen ? (
        <div className="studio-card rounded-2xl px-6 py-10 text-center">
          <BookOpen className="mx-auto h-7 w-7 text-[var(--accent-primary)]" aria-hidden="true" />
          <p className="mt-3 text-lg font-bold text-[var(--text-primary)]">
            {scopedNotes.length === 0
              ? 'No quotes saved yet'
              : 'No quotes in this box yet'}
          </p>
          <p className="mx-auto mt-1 max-w-md text-sm text-[var(--text-secondary)]">
            Tap Save Quote to store a memorable line, tag the speaker underneath, and place it into any Quote Box.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredNotes.map((note, idx) => {
            const book = books.find((b) => b.id === note.bookId);

            return (
              <TiltCard3D
                key={note.id}
                index={idx}
                className="studio-card rounded-2xl p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--text-muted)]">
                    {!scopedBookId && book && (
                      <>
                        <button
                          type="button"
                          onClick={() => onOpenBook?.(book.id)}
                          className="font-semibold text-[var(--accent-primary)] hover:underline"
                        >
                          {book.title}
                        </button>
                        <span aria-hidden="true">·</span>
                        <button
                          type="button"
                          onClick={() => onOpenAuthor?.(book.author)}
                          className="text-[var(--text-secondary)] hover:text-[var(--accent-primary)] hover:underline"
                        >
                          {book.author}
                        </button>
                        <span aria-hidden="true">·</span>
                      </>
                    )}
                    <span className="inline-flex flex-wrap items-center gap-1.5 text-[var(--text-secondary)]">
                      <Tag className="h-3 w-3 text-[var(--accent-gold)]" aria-hidden="true" />
                      {note.themeTags.map((box, idx) => (
                        <React.Fragment key={box}>
                          {idx > 0 && <span aria-hidden="true">/</span>}
                          {onSelectThemeTag ? (
                            <button
                              type="button"
                              onClick={() => onSelectThemeTag(box)}
                              className="hover:text-[var(--accent-primary)] hover:underline"
                            >
                              {box}
                            </button>
                          ) : (
                            <span>{box}</span>
                          )}
                        </React.Fragment>
                      ))}
                    </span>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditNote(note)}
                      className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                      aria-label="Edit quote"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>

                    {confirmDeleteId === note.id ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.playWoodTap(0.85);
                            onDeleteNote(note.id);
                            setConfirmDeleteId(null);
                          }}
                          className="min-h-[36px] rounded-lg bg-rose-900/70 px-2.5 text-xs font-semibold text-rose-100 hover:bg-rose-800/80"
                        >
                          Remove
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="min-h-[36px] rounded-lg px-2 text-xs text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(note.id)}
                        className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-rose-300"
                        aria-label="Delete quote"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="mt-3">
                  <blockquote className="font-serif text-lg italic leading-relaxed text-[var(--text-primary)]">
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
                </div>
              </TiltCard3D>
            );
          })}
        </div>
      )}
    </div>
  );
};
