import React, { useState } from 'react';
import { motion } from 'motion/react';

interface TiltCard3DProps {
  children: React.ReactNode;
  className?: string;
  index?: number;
  onClick?: () => void;
  asButton?: boolean;
  ariaLabel?: string;
}

export const TiltCard3D: React.FC<TiltCard3DProps> = ({
  children,
  className = '',
  index = 0,
  onClick,
  asButton = false,
  ariaLabel,
}) => {
  const [tilt, setTilt] = useState({ rotateX: 0, rotateY: 0 });

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const relX = (e.clientX - rect.left) / rect.width - 0.5;
    const relY = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rotateX: -relY * 8,
      rotateY: relX * 8,
    });
  };

  const handlePointerLeave = () => {
    setTilt({ rotateX: 0, rotateY: 0 });
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const relX = (e.clientX - rect.left) / rect.width - 0.5;
    const relY = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rotateX: -relY * 10,
      rotateY: relX * 10,
    });
  };

  const commonProps = {
    initial: { opacity: 0, y: 18, scale: 0.96 },
    animate: {
      opacity: 1,
      y: 0,
      scale: 1,
      rotateX: tilt.rotateX,
      rotateY: tilt.rotateY,
    },
    whileTap: { scale: 0.975 },
    transition: {
      opacity: { duration: 0.34, delay: Math.min(index * 0.045, 0.36) },
      y: { type: 'spring' as const, stiffness: 320, damping: 24, delay: Math.min(index * 0.045, 0.36) },
      scale: { type: 'spring' as const, stiffness: 360, damping: 24 },
      rotateX: { type: 'spring' as const, stiffness: 420, damping: 28 },
      rotateY: { type: 'spring' as const, stiffness: 420, damping: 28 },
    },
    onPointerMove: handlePointerMove,
    onPointerDown: handlePointerDown,
    onPointerUp: handlePointerLeave,
    onPointerLeave: handlePointerLeave,
    style: { transformPerspective: 900, willChange: 'transform, opacity' },
  };

  if (asButton) {
    return (
      <motion.button
        type="button"
        onClick={onClick}
        aria-label={ariaLabel}
        className={className}
        {...commonProps}
      >
        {children}
      </motion.button>
    );
  }

  return (
    <motion.div onClick={onClick} className={className} {...commonProps}>
      {children}
    </motion.div>
  );
};
