import React, { useEffect, useMemo, useState } from 'react';
import { Layers, Plus, Tag, X } from 'lucide-react';
import { Book, NoteEntry, QUOTE_BOX_PRESETS } from '../types/reading';
import { soundEngine } from '../utils/soundEngine';
import { NotesPanel } from './NotesPanel';
import { TiltCard3D } from './TiltCard3D';

interface ThemeVaultViewProps {
  books: Book[];
  notes: NoteEntry[];
  customBoxes: string[];
  initialBox?: string | null;
  onAddCustomBox: (boxName: string) => void;
  onSaveNote: (
    note: Omit<NoteEntry, 'id' | 'createdAt' | 'updatedAt' | 'lastRecalledAt'> & {
      id?: string;
    }
  ) => void;
  onDeleteNote: (noteId: string) => void;
  onOpenBook: (bookId: string) => void;
  onOpenAuthor: (authorName: string) => void;
}

export const ThemeVaultView: React.FC<ThemeVaultViewProps> = ({
  books,
  notes,
  customBoxes,
  initialBox = null,
  onAddCustomBox,
  onSaveNote,
  onDeleteNote,
  onOpenBook,
  onOpenAuthor,
}) => {
  const [selectedBox, setSelectedBox] = useState<string>(initialBox ?? 'All');
  const [creatingBox, setCreatingBox] = useState(false);
  const [newBoxName, setNewBoxName] = useState('');

  useEffect(() => {
    if (initialBox) {
      setSelectedBox(initialBox);
    }
  }, [initialBox]);

  const boxCards = useMemo(() => {
    const descriptionByName = new Map(
      QUOTE_BOX_PRESETS.map((p) => [p.name, p.description])
    );
    const counts = new Map<string, { count: number; bookIds: Set<string> }>();

    for (const preset of QUOTE_BOX_PRESETS) {
      counts.set(preset.name, { count: 0, bookIds: new Set() });
    }
    for (const custom of customBoxes) {
      if (custom.trim() && !counts.has(custom.trim())) {
        counts.set(custom.trim(), { count: 0, bookIds: new Set() });
      }
    }
    for (const note of notes) {
      for (const rawTag of note.themeTags) {
        const tag = rawTag.trim();
        if (!tag) continue;
        const entry = counts.get(tag) ?? { count: 0, bookIds: new Set() };
        entry.count += 1;
        entry.bookIds.add(note.bookId);
        counts.set(tag, entry);
      }
    }

    return Array.from(counts.entries()).map(([name, info]) => ({
      name,
      description: descriptionByName.get(name) ?? 'Custom quotation box.',
      count: info.count,
      booksCount: info.bookIds.size,
    }));
  }, [notes, customBoxes]);

  const handleCreateBox = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newBoxName.trim();
    if (!cleaned) return;
    soundEngine.playWoodTap(1.08);
    onAddCustomBox(cleaned);
    setSelectedBox(cleaned);
    setNewBoxName('');
    setCreatingBox(false);
  };

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-4 pt-5 sm:px-6 pb-tablet-safe">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-[var(--accent-cyan)]">
            <Layers className="h-4 w-4" aria-hidden="true" />
            <span>Cross-Book Quotation Boxes</span>
          </div>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-3xl">
            Quote Vault
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Tap any box to open a clean wall of every quote saved in that category across all your books.
          </p>
        </div>

        {!creatingBox && (
          <button
            type="button"
            onClick={() => {
              soundEngine.playWoodTap(1.06);
              setCreatingBox(true);
            }}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-4 py-2 text-sm font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--accent-primary)]/60"
          >
            <Plus className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
            <span>New Box</span>
          </button>
        )}
      </div>

      {creatingBox && (
        <form
          onSubmit={handleCreateBox}
          className="studio-card flex flex-wrap items-center gap-2.5 rounded-2xl border-[var(--accent-primary)]/50 p-4"
        >
          <input
            type="text"
            value={newBoxName}
            onChange={(e) => setNewBoxName(e.target.value)}
            placeholder="Name your new box (e.g., Economics, Writing Craft)…"
            className="min-h-[44px] flex-1 min-w-[200px] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
            autoFocus
            required
          />
          <button
            type="submit"
            className="min-h-[44px] rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-sm font-semibold text-[var(--accent-primary-contrast)] hover:bg-[var(--accent-primary-hover)]"
          >
            Create Box
          </button>
          <button
            type="button"
            onClick={() => setCreatingBox(false)}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            aria-label="Cancel creating new box"
          >
            <X className="h-4 w-4" />
          </button>
        </form>
      )}

      {/* 7 Core Quotation Boxes + Custom Boxes Grid (Staggered Spring + 3D Tilt) */}
      <section aria-label="Quotation boxes" className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <TiltCard3D
          asButton
          index={0}
          onClick={() => {
            soundEngine.playWoodTap(1.04);
            setSelectedBox('All');
          }}
          className={`flex min-h-[104px] w-full flex-col justify-between rounded-2xl border p-4 text-left transition-colors ${
            selectedBox === 'All'
              ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] neon-coral-glow'
              : 'border-[var(--border-subtle)] bg-[var(--bg-card)] hover:border-[var(--border-glow)]'
          }`}
        >
          <div className="flex w-full items-center justify-between gap-2">
            <span className="text-sm font-bold text-[var(--text-primary)]">All Boxes</span>
            <span className="font-mono text-sm font-bold tabular-nums text-[var(--accent-primary)]">
              {notes.length}
            </span>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-muted)]">
            Every saved quotation across all {books.length}{' '}
            {books.length === 1 ? 'book' : 'books'}.
          </p>
        </TiltCard3D>

        {boxCards.map((box, idx) => {
          const active = selectedBox === box.name;
          return (
            <TiltCard3D
              key={box.name}
              asButton
              index={idx + 1}
              onClick={() => {
                soundEngine.playWoodTap(1.06);
                setSelectedBox(box.name);
              }}
              className={`flex min-h-[104px] w-full flex-col justify-between rounded-2xl border p-4 text-left transition-colors ${
                active
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] neon-coral-glow'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-card)] hover:border-[var(--border-glow)]'
              }`}
            >
              <div className="flex w-full items-start justify-between gap-2">
                <span className="flex items-center gap-1.5 text-sm font-bold text-[var(--text-primary)]">
                  <Tag className="h-3.5 w-3.5 shrink-0 text-[var(--accent-cyan)]" aria-hidden="true" />
                  <span>{box.name}</span>
                </span>
                <span
                  className={`font-mono text-sm font-bold tabular-nums ${
                    active ? 'text-[var(--accent-primary)]' : 'text-[var(--text-secondary)]'
                  }`}
                >
                  {box.count}
                </span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-muted)] line-clamp-2">
                {box.description}
              </p>
            </TiltCard3D>
          );
        })}
      </section>

      {/* Wall of Quotes for Selected Box */}
      <NotesPanel
        initialTagFilter={selectedBox}
        books={books}
        notes={notes}
        customBoxes={customBoxes}
        onAddCustomBox={onAddCustomBox}
        onSaveNote={onSaveNote}
        onDeleteNote={onDeleteNote}
        onOpenBook={onOpenBook}
        onOpenAuthor={onOpenAuthor}
        onSelectThemeTag={(tag) => {
          soundEngine.playWoodTap(1.05);
          setSelectedBox(tag);
        }}
      />
    </div>
  );
};
