import React, { useState } from 'react';
import { Edit3, Plus, Trash2, Users, X } from 'lucide-react';
import { CharacterEntry } from '../types/reading';
import { soundEngine } from '../utils/soundEngine';

interface CharacterObservatoryProps {
  bookId: string;
  label?: string;
  characters: CharacterEntry[];
  onSaveCharacter: (
    entry: Omit<CharacterEntry, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
  ) => void;
  onDeleteCharacter: (id: string) => void;
}

const emptyForm = {
  id: undefined as string | undefined,
  name: '',
  personalityVibe: '',
  motivations: '',
  contradictions: '',
  keyDecisions: '',
  howTheyChanged: '',
};

export const CharacterObservatory: React.FC<CharacterObservatoryProps> = ({
  bookId,
  label = 'Character Observatory',
  characters,
  onSaveCharacter,
  onDeleteCharacter,
}) => {
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const openNew = () => {
    soundEngine.playWoodTap(1.06);
    setForm(emptyForm);
    setFormOpen(true);
  };

  const openEdit = (char: CharacterEntry) => {
    soundEngine.playWoodTap(1.04);
    setForm({
      id: char.id,
      name: char.name,
      personalityVibe: char.personalityVibe,
      motivations: char.motivations,
      contradictions: char.contradictions,
      keyDecisions: char.keyDecisions,
      howTheyChanged: char.howTheyChanged,
    });
    setFormOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    soundEngine.playPageFlip();
    onSaveCharacter({
      id: form.id,
      bookId,
      name: form.name.trim(),
      personalityVibe: form.personalityVibe.trim(),
      motivations: form.motivations.trim(),
      contradictions: form.contradictions.trim(),
      keyDecisions: form.keyDecisions.trim(),
      howTheyChanged: form.howTheyChanged.trim(),
    });
    setForm(emptyForm);
    setFormOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold text-[var(--text-primary)] sm:text-xl">
            {label}
          </h3>
          <p className="mt-0.5 text-xs text-[var(--text-muted)]">
            Track personality vibes, hidden motives, contradictions, key decisions, and growth arcs.
          </p>
        </div>

        {!formOpen && (
          <button
            type="button"
            onClick={openNew}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-sm font-semibold text-[var(--accent-primary-contrast)] transition-colors hover:bg-[var(--accent-primary-hover)] active:scale-[0.98]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add Profile</span>
          </button>
        )}
      </div>

      {formOpen && (
        <form
          onSubmit={handleSubmit}
          className="studio-card space-y-4 rounded-2xl border-[var(--accent-primary)]/50 p-5"
        >
          <div className="flex items-center justify-between">
            <h4 className="text-lg font-bold text-[var(--text-primary)]">
              {form.id ? 'Edit Profile' : 'New Profile'}
            </h4>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
              aria-label="Close character form"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="char-name" className="block text-xs font-medium text-[var(--text-secondary)]">
                Name
              </label>
              <input
                id="char-name"
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g., Kazu Tokita"
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="char-vibe" className="block text-xs font-medium text-[var(--text-secondary)]">
                Personality vibe
              </label>
              <input
                id="char-vibe"
                type="text"
                value={form.personalityVibe}
                onChange={(e) => setForm({ ...form, personalityVibe: e.target.value })}
                placeholder="e.g., Composed, observant, quietly warm beneath ritual"
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="char-motivations" className="block text-xs font-medium text-[var(--text-secondary)]">
                Motivations
              </label>
              <textarea
                id="char-motivations"
                rows={3}
                value={form.motivations}
                onChange={(e) => setForm({ ...form, motivations: e.target.value })}
                placeholder="What drives them beneath the surface?"
                className="mt-1.5 w-full resize-none rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="char-contradictions" className="block text-xs font-medium text-[var(--text-secondary)]">
                Contradictions
              </label>
              <textarea
                id="char-contradictions"
                rows={3}
                value={form.contradictions}
                onChange={(e) => setForm({ ...form, contradictions: e.target.value })}
                placeholder="Where do their words and actions pull apart?"
                className="mt-1.5 w-full resize-none rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="char-decisions" className="block text-xs font-medium text-[var(--text-secondary)]">
                Key Decisions
              </label>
              <textarea
                id="char-decisions"
                rows={3}
                value={form.keyDecisions}
                onChange={(e) => setForm({ ...form, keyDecisions: e.target.value })}
                placeholder="Which turning-point choices revealed who they are?"
                className="mt-1.5 w-full resize-none rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="char-changed" className="block text-xs font-medium text-[var(--text-secondary)]">
                How They Changed
              </label>
              <textarea
                id="char-changed"
                rows={3}
                value={form.howTheyChanged}
                onChange={(e) => setForm({ ...form, howTheyChanged: e.target.value })}
                placeholder="How are they different from when you first met them?"
                className="mt-1.5 w-full resize-none rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
              />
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
              {form.id ? 'Update Profile' : 'Save Profile'}
            </button>
          </div>
        </form>
      )}

      {characters.length === 0 && !formOpen ? (
        <div className="studio-card rounded-2xl px-6 py-10 text-center">
          <Users className="mx-auto h-7 w-7 text-[var(--accent-primary)]" aria-hidden="true" />
          <p className="mt-3 text-lg font-bold text-[var(--text-primary)]">
            No profiles tracked yet
          </p>
          <p className="mx-auto mt-1 max-w-md text-sm text-[var(--text-secondary)]">
            Add someone whenever their motives, contradictions, or key decisions stand out.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {characters.map((char) => (
            <article key={char.id} className="studio-card rounded-2xl p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h4 className="text-lg font-bold text-[var(--text-primary)]">{char.name}</h4>
                  {char.personalityVibe && (
                    <p className="mt-1 text-sm font-medium text-[var(--accent-primary)]">
                      {char.personalityVibe}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => openEdit(char)}
                    className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                    aria-label={`Edit ${char.name}`}
                  >
                    <Edit3 className="h-4 w-4" />
                  </button>

                  {confirmDeleteId === char.id ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playWoodTap(0.85);
                          onDeleteCharacter(char.id);
                          setConfirmDeleteId(null);
                        }}
                        className="min-h-[38px] rounded-lg bg-rose-900/70 px-3 text-xs font-semibold text-rose-100 hover:bg-rose-800/80"
                      >
                        Remove
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="min-h-[38px] rounded-lg px-2.5 text-xs text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(char.id)}
                      className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-rose-300"
                      aria-label={`Delete ${char.name}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>

              <dl className="mt-4 grid grid-cols-1 gap-x-6 gap-y-4 border-t border-[var(--border-subtle)] pt-4 sm:grid-cols-2">
                {char.motivations && (
                  <div>
                    <dt className="text-xs font-semibold text-[var(--text-muted)]">Motivations</dt>
                    <dd className="mt-1 text-sm leading-relaxed text-[var(--text-primary)]/90">
                      {char.motivations}
                    </dd>
                  </div>
                )}
                {char.contradictions && (
                  <div>
                    <dt className="text-xs font-semibold text-[var(--text-muted)]">
                      Contradictions
                    </dt>
                    <dd className="mt-1 text-sm leading-relaxed text-[var(--text-primary)]/90">
                      {char.contradictions}
                    </dd>
                  </div>
                )}
                {char.keyDecisions && (
                  <div>
                    <dt className="text-xs font-semibold text-[var(--text-muted)]">
                      Key Decisions
                    </dt>
                    <dd className="mt-1 text-sm leading-relaxed text-[var(--text-primary)]/90">
                      {char.keyDecisions}
                    </dd>
                  </div>
                )}
                {char.howTheyChanged && (
                  <div>
                    <dt className="text-xs font-semibold text-[var(--text-muted)]">
                      How They Changed
                    </dt>
                    <dd className="mt-1 text-sm leading-relaxed text-[var(--text-primary)]/90">
                      {char.howTheyChanged}
                    </dd>
                  </div>
                )}
              </dl>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
