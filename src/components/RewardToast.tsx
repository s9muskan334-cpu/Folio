import React from 'react';
import { Award, Flame, Sparkles, X } from 'lucide-react';
import { SessionRewardSummary } from '../types/reading';

interface RewardToastProps {
  reward: SessionRewardSummary | null;
  onDismiss: () => void;
}

export const RewardToast: React.FC<RewardToastProps> = ({ reward, onDismiss }) => {
  if (!reward) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="studio-card fixed right-4 bottom-32 left-4 z-50 mx-auto max-w-md rounded-2xl border-[var(--accent-primary)]/55 p-4 md:bottom-20 sm:left-auto sm:right-6"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-semibold text-[var(--accent-gold)]">
            {reward.rankedUp || reward.bookCompleted ? (
              <Sparkles className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Award className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{reward.title}</span>
          </div>

          <p className="text-base font-bold text-[var(--text-primary)]">{reward.subtitle}</p>

          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-xs tabular-nums text-[var(--text-secondary)]">
            <span className="font-semibold text-[var(--accent-gold)]">+{reward.xpEarned} XP</span>
            {typeof reward.pagesRead === 'number' && (
              <>
                <span aria-hidden="true">·</span>
                <span>+{reward.pagesRead} pages</span>
              </>
            )}
            {typeof reward.streak === 'number' && (
              <>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 text-[var(--text-primary)]">
                  <Flame className="h-3.5 w-3.5 text-[var(--accent-gold)]" aria-hidden="true" />
                  {reward.streak}d streak
                </span>
              </>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={onDismiss}
          className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
          aria-label="Dismiss reward notification"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};
