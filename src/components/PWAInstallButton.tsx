import React, { useState } from 'react';
import { Download, Smartphone, WifiOff, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    if (compact) return null;
    return (
      <p className="text-sm text-[var(--text-secondary)]">
        Installed as a standalone tablet app. Ready for offline reading.
      </p>
    );
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[var(--accent-primary)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-primary-contrast)] transition-colors hover:bg-[var(--accent-primary-hover)] active:scale-[0.98] whitespace-nowrap shrink-0"
      >
        <Download className="h-4 w-4" aria-hidden="true" />
        <span>Install on Tablet</span>
      </button>
    );
  }

  if (isIOS || !compact) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowGuide(true)}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-2.5 text-sm font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--accent-primary)]/60 whitespace-nowrap shrink-0"
        >
          <Smartphone className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
          <span>{isIOS ? 'Install on iPad / iOS' : 'How to Install Offline'}</span>
        </button>

        {showGuide && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-labelledby="pwa-guide-title"
          >
            <div className="studio-card w-full max-w-md rounded-2xl p-6">
              <div className="flex items-start justify-between gap-4">
                <h3
                  id="pwa-guide-title"
                  className="text-xl font-bold text-[var(--text-primary)]"
                >
                  Install Folio &amp; Hearth
                </h3>
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                  aria-label="Close install instructions"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="mt-4 space-y-3 text-sm leading-relaxed text-[var(--text-secondary)]">
                {isIOS ? (
                  <>
                    <p>
                      1. Tap the <strong className="text-[var(--text-primary)]">Share</strong> icon in Safari&apos;s toolbar.
                    </p>
                    <p>
                      2. Scroll down and tap{' '}
                      <strong className="text-[var(--text-primary)]">Add to Home Screen</strong>.
                    </p>
                    <p>
                      3. Open Folio &amp; Hearth from your home screen for standalone offline mode.
                    </p>
                  </>
                ) : (
                  <>
                    <p>
                      1. In Samsung Internet or Chrome on your tablet, tap the browser menu.
                    </p>
                    <p>
                      2. Choose <strong className="text-[var(--text-primary)]">Add page to Home screen</strong> or{' '}
                      <strong className="text-[var(--text-primary)]">Install app</strong>.
                    </p>
                    <p>
                      3. Launch standalone or side-by-side in split-screen with Samsung Notes.
                    </p>
                  </>
                )}
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="mt-6 min-h-[44px] w-full rounded-xl bg-[var(--accent-primary)] px-4 py-2.5 text-sm font-semibold text-[var(--accent-primary-contrast)] transition-colors hover:bg-[var(--accent-primary-hover)]"
              >
                Got It
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-32 left-4 z-40 flex items-center gap-2 rounded-xl border border-[var(--accent-primary)]/50 bg-[var(--bg-card)]/95 px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] shadow-lg backdrop-blur-md md:bottom-20"
    >
      <WifiOff className="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
      <span>Offline mode · Saving locally on device</span>
    </div>
  );
};
