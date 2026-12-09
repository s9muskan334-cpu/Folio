import React from 'react';

interface NeonSoundwaveProps {
  active: boolean;
  bars?: number;
  compact?: boolean;
  className?: string;
}

const BAR_COLORS = ['#FF5A79', '#8B5CF6', '#38BDF8', '#FF5A79', '#38BDF8', '#8B5CF6'];
const BAR_DURATIONS = ['0.72s', '0.54s', '0.86s', '0.62s', '0.78s', '0.58s'];
const BAR_DELAYS = ['0s', '-0.25s', '-0.48s', '-0.14s', '-0.36s', '-0.52s'];

export const NeonSoundwave: React.FC<NeonSoundwaveProps> = ({
  active,
  bars = 5,
  compact = false,
  className = '',
}) => {
  const count = Math.min(6, Math.max(3, bars));

  return (
    <span
      aria-hidden="true"
      className={`inline-flex items-end gap-[2.5px] ${
        compact ? 'h-3.5' : 'h-5'
      } ${className}`}
    >
      {Array.from({ length: count }).map((_, idx) => {
        const color = BAR_COLORS[idx % BAR_COLORS.length];
        return (
          <span
            key={idx}
            className={`w-[2.5px] rounded-full ${
              active ? 'neon-wave-bar' : 'transition-transform duration-300'
            }`}
            style={{
              height: '100%',
              backgroundColor: active ? color : 'rgba(124, 136, 176, 0.35)',
              boxShadow: active ? `0 0 8px ${color}` : 'none',
              transform: active ? undefined : `scaleY(${0.22 + (idx % 3) * 0.1})`,
              animationDuration: active ? BAR_DURATIONS[idx % BAR_DURATIONS.length] : undefined,
              animationDelay: active ? BAR_DELAYS[idx % BAR_DELAYS.length] : undefined,
            }}
          />
        );
      })}
    </span>
  );
};
