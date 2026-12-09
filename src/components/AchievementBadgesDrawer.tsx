import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Award,
  BookOpen,
  Brain,
  CheckCircle2,
  Eye,
  Flame,
  Library,
  Lock,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import { AchievementBadge } from '../types/reading';
import { soundEngine } from '../utils/soundEngine';

interface AchievementBadgesDrawerProps {
  open: boolean;
  badges: AchievementBadge[];
  onClose: () => void;
}

const BADGE_VISUALS: Record<
  string,
  {
    icon: typeof Award;
    accentHex: string;
    glowRgba: string;
    rankLabel: string;
  }
> = {
  first_chapter: {
    icon: BookOpen,
    accentHex: '#FF5A79',
    glowRgba: 'rgba(255, 90, 121, 0.32)',
    rankLabel: 'Origin Milestone',
  },
  streak_7: {
    icon: Flame,
    accentHex: '#FF5A79',
    glowRgba: 'rgba(255, 90, 121, 0.38)',
    rankLabel: 'Momentum Flame',
  },
  hundred_pages_day: {
    icon: Zap,
    accentHex: '#38BDF8',
    glowRgba: 'rgba(56, 189, 248, 0.34)',
    rankLabel: 'Velocity Surge',
  },
  human_nature_observer: {
    icon: Eye,
    accentHex: '#8B5CF6',
    glowRgba: 'rgba(139, 92, 246, 0.38)',
    rankLabel: 'Insight Collector',
  },
  five_books_completed: {
    icon: Library,
    accentHex: '#38BDF8',
    glowRgba: 'rgba(56, 189, 248, 0.36)',
    rankLabel: 'Shelf Laureate',
  },
  memory_master: {
    icon: Brain,
    accentHex: '#8B5CF6',
    glowRgba: 'rgba(139, 92, 246, 0.38)',
    rankLabel: 'Forgetting-Curve Master',
  },
};

interface InteractiveBadgeCardProps {
  badge: AchievementBadge;
  index: number;
}

const InteractiveBadgeCard: React.FC<InteractiveBadgeCardProps> = ({ badge, index }) => {
  const [flipped, setFlipped] = useState(false);
  const [tilt, setTilt] = useState({ rotateX: 0, rotateY: 0 });

  const visual = BADGE_VISUALS[badge.id] ?? {
    icon: Award,
    accentHex: '#38BDF8',
    glowRgba: 'rgba(56, 189, 248, 0.34)',
    rankLabel: 'Milestone',
  };
  const Icon = visual.icon;

  if (!badge.unlocked) {
    // Locked badge: dim silhouette until earned
    return (
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: index * 0.045, type: 'spring', stiffness: 300, damping: 26 }}
        className="relative flex min-h-[196px] flex-col justify-between overflow-hidden rounded-2xl border border-[var(--border-subtle)]/50 bg-[#0D1020]/90 p-4"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="relative flex h-12 w-12 items-center justify-center rounded-2xl border border-white/8 bg-[#13172B]/80 text-[#3B4366]">
            <Icon className="h-6 w-6 opacity-35" aria-hidden="true" />
            <span className="absolute -right-1 -bottom-1 flex h-5 w-5 items-center justify-center rounded-full border border-white/10 bg-[#0B0D1A] text-[#647099]">
              <Lock className="h-2.5 w-2.5" aria-hidden="true" />
            </span>
          </div>

          <span className="font-mono text-[11px] font-medium tabular-nums text-[#647099]">
            {badge.progressLabel}
          </span>
        </div>

        <div className="mt-3">
          <p className="text-sm font-bold text-[#7D89B0]">{badge.title}</p>
          <p className="mt-1 text-xs leading-relaxed text-[#5C678E]">{badge.description}</p>
        </div>

        <div className="mt-3.5">
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#171C34]">
            <div
              className="h-full rounded-full bg-[#4B5580] transition-all duration-300"
              style={{ width: `${Math.max(4, badge.progressPercent)}%` }}
            />
          </div>
        </div>
      </motion.div>
    );
  }

  // Unlocked badge: 3D pointer tilt + tap-to-flip + sweeping holographic shine + subtle neon pulse aura
  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const relX = (e.clientX - rect.left) / rect.width - 0.5;
    const relY = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rotateX: -relY * 14,
      rotateY: relX * 14,
    });
  };

  const resetTilt = () => setTilt({ rotateX: 0, rotateY: 0 });

  return (
    <motion.div
      initial={{ opacity: 0, y: 16, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ delay: index * 0.05, type: 'spring', stiffness: 300, damping: 24 }}
      className="badge-3d-stage"
    >
      <motion.button
        type="button"
        onClick={() => {
          soundEngine.playWoodTap(flipped ? 1.0 : 1.14);
          setFlipped((v) => !v);
        }}
        onPointerMove={handlePointerMove}
        onPointerLeave={resetTilt}
        animate={{
          rotateX: tilt.rotateX,
          rotateY: (flipped ? 180 : 0) + tilt.rotateY,
        }}
        whileTap={{ scale: 0.97 }}
        transition={{
          rotateX: { type: 'spring', stiffness: 360, damping: 26 },
          rotateY: { type: 'spring', stiffness: 220, damping: 22 },
        }}
        className="badge-3d-inner relative block min-h-[196px] w-full text-left focus:outline-none"
        aria-label={`${badge.title} unlocked badge. Tap to flip for details.`}
      >
        {/* Front Face */}
        <div
          className="badge-3d-face badge-neon-aura absolute inset-0 flex flex-col justify-between overflow-hidden rounded-2xl border border-[var(--accent-cyan)]/45 p-4"
          style={{
            background:
              'linear-gradient(145deg, rgba(25, 31, 61, 0.98) 0%, rgba(16, 20, 42, 0.98) 60%, rgba(19, 23, 45, 0.98) 100%)',
          }}
        >
          {/* Sweeping Holographic Shine */}
          <span
            className="badge-holo-shine"
            style={{ animationDelay: `${index * 0.65}s` }}
            aria-hidden="true"
          />

          {/* Ambient Neon Crest Glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-8 -left-8 h-28 w-28 rounded-full blur-2xl"
            style={{ background: visual.glowRgba }}
          />

          <div className="relative flex items-start justify-between gap-2">
            <div
              className="flex h-12 w-12 items-center justify-center rounded-2xl border"
              style={{
                borderColor: `${visual.accentHex}88`,
                backgroundColor: `${visual.accentHex}22`,
                boxShadow: `0 0 18px -4px ${visual.accentHex}`,
              }}
            >
              <Icon
                className="h-6 w-6"
                style={{ color: visual.accentHex }}
                aria-hidden="true"
              />
            </div>

            <span className="inline-flex items-center gap-1 font-mono text-[11px] font-bold text-[var(--accent-cyan)]">
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              <span>Unlocked</span>
            </span>
          </div>

          <div className="relative mt-3">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              {visual.rankLabel}
            </p>
            <h3 className="mt-0.5 text-base font-extrabold text-[var(--text-primary)]">
              {badge.title}
            </h3>
          </div>

          <div className="relative mt-3 flex items-center justify-between border-t border-white/10 pt-2.5 text-[11px]">
            <span className="font-mono font-semibold text-[var(--accent-primary)]">
              {badge.progressLabel}
            </span>
            <span className="text-[var(--text-muted)]">Tap to flip 3D</span>
          </div>
        </div>

        {/* Back Face (180deg Y-rotated) */}
        <div
          className="badge-3d-face badge-neon-aura absolute inset-0 flex flex-col justify-between overflow-hidden rounded-2xl border border-[var(--accent-primary)]/55 p-4"
          style={{
            transform: 'rotateY(180deg)',
            background:
              'linear-gradient(155deg, rgba(31, 22, 54, 0.98) 0%, rgba(16, 20, 42, 0.98) 100%)',
          }}
        >
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--accent-primary)]">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>Milestone Earned</span>
            </span>
            <Icon
              className="h-4 w-4 opacity-75"
              style={{ color: visual.accentHex }}
              aria-hidden="true"
            />
          </div>

          <div>
            <p className="text-sm font-extrabold text-[var(--text-primary)]">{badge.title}</p>
            <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
              {badge.description}
            </p>
          </div>

          <div className="flex items-center justify-between border-t border-white/10 pt-2.5 text-[11px]">
            <span className="font-mono font-semibold text-[var(--accent-cyan)]">
              100% Complete
            </span>
            <span className="text-[var(--text-muted)]">Tap to return</span>
          </div>
        </div>
      </motion.button>
    </motion.div>
  );
};

export const AchievementBadgesDrawer: React.FC<AchievementBadgesDrawerProps> = ({
  open,
  badges,
  onClose,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const unlockedCount = badges.filter((b) => b.unlocked).length;
  const completionPercent =
    badges.length > 0 ? Math.round((unlockedCount / badges.length) * 100) : 0;

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Achievement Badges Vault"
        >
          {/* Blurred Midnight Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            onClick={onClose}
            className="absolute inset-0 bg-[#050712]/78 backdrop-blur-sm"
          />

          {/* Futuristic Slide-Over Drawer */}
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 310, damping: 32 }}
            className="relative z-10 flex h-full w-full max-w-2xl flex-col border-l border-[var(--border-strong)] bg-[#0E1226] shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4 border-b border-[var(--border-subtle)] px-5 py-5 sm:px-6">
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold text-[var(--accent-cyan)]">
                  <Award className="h-4 w-4" aria-hidden="true" />
                  <span>Achievement Vault</span>
                </div>
                <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-[var(--text-primary)]">
                  Milestone Badges
                </h2>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  Tap any unlocked badge to inspect it in 3D. Locked milestones stay dimmed until earned.
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  soundEngine.playWoodTap(0.95);
                  onClose();
                }}
                className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] transition-colors hover:border-[var(--accent-primary)]/60 hover:text-[var(--text-primary)]"
                aria-label="Close badges drawer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Summary Strip */}
            <div className="border-b border-[var(--border-subtle)] bg-[#13172B]/70 px-5 py-3.5 sm:px-6">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[var(--text-primary)]">
                  {unlockedCount} of {badges.length} Milestones Unlocked
                </span>
                <span className="font-mono font-bold tabular-nums text-[var(--accent-cyan)]">
                  {completionPercent}%
                </span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[var(--bg-canvas)]">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.max(4, completionPercent)}%` }}
                  transition={{ type: 'spring', stiffness: 140, damping: 22 }}
                  className="h-full rounded-full"
                  style={{
                    background:
                      'linear-gradient(90deg, #FF5A79 0%, #8B5CF6 55%, #38BDF8 100%)',
                  }}
                />
              </div>
            </div>

            {/* Scrollable Badges Grid with Tablet-Safe Bottom Padding */}
            <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6 pb-tablet-safe">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {badges.map((badge, idx) => (
                  <InteractiveBadgeCard key={badge.id} badge={badge} index={idx} />
                ))}
              </div>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
};
