import React, { useMemo } from 'react';
import { AnimatePresence, motion } from 'motion/react';

interface XpParticleBurstProps {
  burstKey: number;
}

interface Spark {
  id: number;
  dx: number;
  dy: number;
  size: number;
  color: string;
  delay: number;
  rotate: number;
}

const SPARK_COLORS = ['#FF5A79', '#38BDF8', '#8B5CF6', '#F8FAFC'];

export const XpParticleBurst: React.FC<XpParticleBurstProps> = ({ burstKey }) => {
  const sparks: Spark[] = useMemo(() => {
    if (burstKey === 0) return [];
    const total = 28;
    return Array.from({ length: total }).map((_, i) => {
      const angle = (i / total) * Math.PI * 2 + (i % 3) * 0.11;
      const dist = 85 + ((i * 37) % 135);
      return {
        id: i,
        dx: Math.cos(angle) * dist,
        dy: Math.sin(angle) * dist - 28,
        size: 5 + (i % 4) * 2.2,
        color: SPARK_COLORS[i % SPARK_COLORS.length],
        delay: (i % 5) * 0.025,
        rotate: (i * 43) % 360,
      };
    });
  }, [burstKey]);

  return (
    <AnimatePresence>
      {burstKey > 0 && (
        <div
          key={burstKey}
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center overflow-hidden"
        >
          {/* Central Neon Energy Shockwave Ring */}
          <motion.div
            initial={{ scale: 0.25, opacity: 0.85 }}
            animate={{ scale: 2.35, opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.72, ease: [0.16, 1, 0.3, 1] }}
            className="absolute h-28 w-28 rounded-full border-2 border-[#38BDF8]"
            style={{
              boxShadow:
                '0 0 28px rgba(56, 189, 248, 0.7), inset 0 0 24px rgba(255, 90, 121, 0.5)',
            }}
          />

          {/* Radiating GPU-Accelerated Energy Sparks */}
          {sparks.map((spark) => (
            <motion.span
              key={spark.id}
              initial={{ x: 0, y: 0, scale: 0.2, opacity: 1, rotate: 0 }}
              animate={{
                x: spark.dx,
                y: spark.dy,
                scale: [0.3, 1.25, 0],
                opacity: [1, 0.95, 0],
                rotate: spark.rotate,
              }}
              transition={{
                duration: 0.85,
                delay: spark.delay,
                ease: [0.16, 1, 0.3, 1],
              }}
              className="absolute rounded-full"
              style={{
                width: `${spark.size}px`,
                height: `${spark.size}px`,
                backgroundColor: spark.color,
                boxShadow: `0 0 12px ${spark.color}`,
              }}
            />
          ))}
        </div>
      )}
    </AnimatePresence>
  );
};
