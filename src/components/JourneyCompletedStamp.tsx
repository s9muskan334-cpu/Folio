import React from 'react';
import { Award } from 'lucide-react';
import { formatFullDate } from '../utils/readingMath';

interface JourneyCompletedStampProps {
  completedAt?: number | null;
  totalPages: number;
  compact?: boolean;
}

export const JourneyCompletedStamp: React.FC<JourneyCompletedStampProps> = ({
  completedAt,
  totalPages,
  compact = false,
}) => {
  if (compact) {
    return (
      <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-[var(--accent-gold)]">
        <Award className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Journey Completed</span>
      </span>
    );
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--accent-gold)]/45 bg-[var(--accent-gold-soft)] p-5">
      <div className="flex items-center gap-4">
        <div
          className="relative flex h-16 w-16 shrink-0 items-center justify-center rounded-full border-2 border-dashed border-[var(--accent-gold)] bg-[var(--bg-canvas)]/70"
          aria-hidden="true"
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-full border border-[var(--accent-gold)]/60 bg-[var(--accent-gold-soft)] text-[var(--accent-gold)]">
            <Award className="h-6 w-6" />
          </div>
        </div>

        <div>
          <p className="text-xs font-semibold tracking-wide text-[var(--accent-gold)]">
            Journey Completed Stamp
          </p>
          <p className="mt-0.5 text-lg font-bold text-[var(--text-primary)]">
            Every Page Conquered
          </p>
          <p className="mt-0.5 font-mono text-xs tabular-nums text-[var(--text-secondary)]">
            {totalPages.toLocaleString()} pages finished
            {completedAt ? ` · ${formatFullDate(completedAt)}` : ''}
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-[var(--accent-gold)]/40 bg-[var(--bg-card)] px-3.5 py-2 font-mono text-xs font-semibold tabular-nums text-[var(--accent-gold)]">
        100% SEALED
      </div>
    </div>
  );
};
