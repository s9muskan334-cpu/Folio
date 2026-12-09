import React, { useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  HardDrive,
  RotateCcw,
  Upload,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { AppData } from '../types/reading';
import {
  downloadBackupJson,
  estimateDataSizeKB,
  parseBackupJson,
} from '../utils/storage';
import { soundEngine } from '../utils/soundEngine';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsViewProps {
  data: AppData;
  onToggleMute: () => void;
  onRestoreBackup: (restored: AppData) => void;
  onClearAllData: () => void;
  onLoadSampleData: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  data,
  onToggleMute,
  onRestoreBackup,
  onClearAllData,
  onLoadSampleData,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [pendingRestore, setPendingRestore] = useState<AppData | null>(null);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const dataSizeKB = estimateDataSizeKB(data);

  const authorDossiersCount = Object.keys(data.authorProfiles ?? {}).length;

  const handleDownload = () => {
    soundEngine.playPageFlip();
    downloadBackupJson(data);
    setStatusMessage({
      type: 'success',
      text: 'Backup JSON downloaded with all books, covers, author dossiers & portraits, quotations, sessions, and XP.',
    });
  };

  const handleFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setStatusMessage(null);
    try {
      const text = await file.text();
      const parsed = parseBackupJson(text);
      setPendingRestore(parsed);
      soundEngine.playWoodTap(1.06);
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to parse backup JSON.',
      });
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const confirmRestore = () => {
    if (!pendingRestore) return;
    soundEngine.playRewardChime(false);
    onRestoreBackup(pendingRestore);
    setPendingRestore(null);
    setStatusMessage({
      type: 'success',
      text: 'Backup restored cleanly to your device.',
    });
  };

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6 px-4 pt-5 sm:px-6 pb-tablet-safe">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-3xl">
          Settings &amp; Offline Backup
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Export or restore your 100% offline JSON library, manage audio feedback, and install to your tablet home screen.
        </p>
      </div>

      {/* Offline Storage & Backup */}
      <section className="studio-card rounded-2xl p-5 sm:p-6">
        <div className="flex items-center gap-2 text-[var(--accent-cyan)]">
          <HardDrive className="h-4 w-4" aria-hidden="true" />
          <span className="text-xs font-semibold">100% Offline Local Storage</span>
        </div>

        <h2 className="mt-1 text-xl font-bold text-[var(--text-primary)]">
          Download &amp; Restore Backup (JSON)
        </h2>

        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs tabular-nums text-[var(--text-secondary)]">
          <span>{data.books.length} books</span>
          <span aria-hidden="true">·</span>
          <span>{data.sessions.length} sessions</span>
          <span aria-hidden="true">·</span>
          <span>{authorDossiersCount} author dossiers</span>
          <span aria-hidden="true">·</span>
          <span>{data.notes.length} quotations</span>
          <span aria-hidden="true">·</span>
          <span>~{dataSizeKB} KB stored offline</span>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-[var(--accent-primary)] px-5 py-2.5 text-sm font-bold text-[var(--accent-primary-contrast)] neon-coral-glow transition-colors hover:bg-[var(--accent-primary-hover)] active:scale-[0.98]"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Download Backup (JSON)</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFilePick}
            className="hidden"
            id="restore-backup-input"
          />
          <label
            htmlFor="restore-backup-input"
            className="inline-flex min-h-[46px] cursor-pointer items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-5 py-2.5 text-sm font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--accent-cyan)]/60"
          >
            <Upload className="h-4 w-4 text-[var(--accent-cyan)]" aria-hidden="true" />
            <span>Restore Backup (JSON)</span>
          </label>
        </div>

        {pendingRestore && (
          <div className="mt-4 rounded-xl border border-[var(--accent-primary)]/55 bg-[var(--bg-canvas)] p-4">
            <p className="text-base font-bold text-[var(--text-primary)]">
              Ready to restore backup?
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
              This file contains {pendingRestore.books.length} books,{' '}
              {pendingRestore.sessions.length} sessions,{' '}
              {Object.keys(pendingRestore.authorProfiles ?? {}).length} author dossiers, and{' '}
              {pendingRestore.notes.length} quotations. Restoring replaces your current local library.
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={confirmRestore}
                className="min-h-[42px] rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-xs font-bold text-[var(--accent-primary-contrast)] hover:bg-[var(--accent-primary-hover)]"
              >
                Confirm Restore
              </button>
              <button
                type="button"
                onClick={() => setPendingRestore(null)}
                className="min-h-[42px] rounded-xl border border-[var(--border-subtle)] px-4 py-2 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {statusMessage && (
          <div
            role="status"
            className={`mt-4 flex items-center gap-2 rounded-xl border px-4 py-3 text-xs ${
              statusMessage.type === 'success'
                ? 'border-[var(--accent-cyan)]/50 bg-[var(--accent-cyan-soft)] text-[var(--text-primary)]'
                : 'border-rose-900/60 bg-rose-950/40 text-rose-200'
            }`}
          >
            {statusMessage.type === 'success' && (
              <CheckCircle2
                className="h-4 w-4 shrink-0 text-[var(--accent-cyan)]"
                aria-hidden="true"
              />
            )}
            <span>{statusMessage.text}</span>
          </div>
        )}
      </section>

      {/* Tablet PWA Install */}
      <section className="studio-card rounded-2xl p-5 sm:p-6">
        <h2 className="text-xl font-bold text-[var(--text-primary)]">
          Offline Tablet App (PWA)
        </h2>
        <p className="mt-1 text-sm leading-relaxed text-[var(--text-secondary)]">
          Install Folio &amp; Hearth to your tablet home screen for standalone offline reading, background MP3 playback, and smooth pairing with Samsung Notes.
        </p>
        <div className="mt-4">
          <PWAInstallButton />
        </div>
      </section>

      {/* Web Audio Controls */}
      <section className="studio-card rounded-2xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-[var(--text-primary)]">
              Web Audio Sound Effects
            </h2>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Tactile taps, page flips, and reward chimes for timers, Memory Recall, and XP unlocks.
            </p>
          </div>

          <button
            type="button"
            onClick={onToggleMute}
            className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold transition-colors ${
              data.profile.soundMuted
                ? 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-muted)]'
                : 'border-[var(--accent-primary)]/60 bg-[var(--accent-primary-soft)] text-[var(--text-primary)]'
            }`}
          >
            {data.profile.soundMuted ? (
              <>
                <VolumeX className="h-4 w-4" aria-hidden="true" />
                <span>Muted</span>
              </>
            ) : (
              <>
                <Volume2 className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
                <span>Sound On</span>
              </>
            )}
          </button>
        </div>

        {!data.profile.soundMuted && (
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => soundEngine.playWoodTap(1.08)}
              className="min-h-[40px] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--accent-cyan)]/50 hover:text-[var(--text-primary)]"
            >
              Preview Wood Tap
            </button>
            <button
              type="button"
              onClick={() => soundEngine.playPageFlip()}
              className="min-h-[40px] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--accent-cyan)]/50 hover:text-[var(--text-primary)]"
            >
              Preview Page Flip
            </button>
            <button
              type="button"
              onClick={() => soundEngine.playRewardChime(true)}
              className="min-h-[40px] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--accent-cyan)]/50 hover:text-[var(--text-primary)]"
            >
              Preview Reward Chime
            </button>
          </div>
        )}
      </section>

      {/* Library Reset */}
      <section className="studio-card rounded-2xl p-5 sm:p-6">
        <h2 className="text-xl font-bold text-[var(--text-primary)]">
          Library Management
        </h2>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Clear all local library records to start fresh, or load the starter collection to explore the 3D bookshelf and curve.
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          {confirmClear ? (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onClearAllData();
                  setConfirmClear(false);
                  setStatusMessage({
                    type: 'success',
                    text: 'Local library cleared. Ready for your books.',
                  });
                }}
                className="min-h-[44px] rounded-xl bg-rose-900/75 px-4 py-2 text-xs font-semibold text-rose-100 hover:bg-rose-800"
              >
                Yes, Start Fresh
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="min-h-[44px] rounded-xl border border-[var(--border-subtle)] px-4 py-2 text-xs text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-2 text-xs font-semibold text-[var(--text-secondary)] transition-colors hover:border-rose-900/60 hover:text-rose-300"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Clear Library &amp; Start Fresh</span>
            </button>
          )}

          {data.books.length === 0 && (
            <button
              type="button"
              onClick={() => {
                soundEngine.playPageFlip();
                onLoadSampleData();
              }}
              className="min-h-[44px] rounded-xl border border-[var(--accent-primary)]/60 px-4 py-2 text-xs font-semibold text-[var(--accent-primary)] hover:bg-[var(--accent-primary-soft)]"
            >
              Load Sample Library
            </button>
          )}
        </div>
      </section>
    </div>
  );
};
