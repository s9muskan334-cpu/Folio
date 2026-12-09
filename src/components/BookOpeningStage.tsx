import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Book } from '../types/reading';
import { getCompletionPercent } from '../utils/readingMath';
import { BookCover } from './BookCover';

export interface SpineRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

interface BookOpeningStageProps {
  book: Book;
  mode: 'opening' | 'closing';
  originRect: SpineRect | null;
  onComplete: () => void;
}

type StagePhase =
  | 'at-slot'
  | 'front-cover'
  | 'glare'
  | 'hinge-open'
  | 'closing-start'
  | 'closing-shut'
  | 'closing-return';

const BOOK_W = 228;
const BOOK_H = 332;
const SPINE_D = 36;

export const BookOpeningStage: React.FC<BookOpeningStageProps> = ({
  book,
  mode,
  originRect,
  onComplete,
}) => {
  const [phase, setPhase] = useState<StagePhase>(
    mode === 'opening' ? 'at-slot' : 'closing-start'
  );

  // Respect prefers-reduced-motion gracefully
  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      const id = window.setTimeout(onComplete, 40);
      return () => window.clearTimeout(id);
    }

    const timers: number[] = [];

    if (mode === 'opening') {
      setPhase('at-slot');
      timers.push(window.setTimeout(() => setPhase('front-cover'), 24));
      timers.push(window.setTimeout(() => setPhase('glare'), 340));
      timers.push(window.setTimeout(() => setPhase('hinge-open'), 560));
      timers.push(window.setTimeout(() => onComplete(), 920));
    } else {
      setPhase('closing-start');
      timers.push(window.setTimeout(() => setPhase('closing-shut'), 28));
      timers.push(window.setTimeout(() => setPhase('closing-return'), 310));
      timers.push(window.setTimeout(() => onComplete(), 670));
    }

    return () => {
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, [book.id, mode, onComplete]);

  // Compute exact slot delta relative to viewport center for GPU translate3d
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1024;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 768;

  const slotDx = originRect
    ? originRect.left + originRect.width / 2 - vw / 2
    : 0;
  const slotDy = originRect
    ? originRect.top + originRect.height / 2 - vh / 2
    : 120;
  const slotScale = originRect
    ? Math.max(0.55, Math.min(0.88, originRect.height / BOOK_H))
    : 0.72;

  const isAtSlot = phase === 'at-slot' || phase === 'closing-return';
  const isCoverOpen = phase === 'hinge-open' || phase === 'closing-start';
  const showGlare = phase === 'glare' || phase === 'hinge-open';
  const percent = getCompletionPercent(book);

  return (
    <div
      aria-hidden="true"
      className="book-stage-perspective pointer-events-none fixed inset-0 z-50 flex items-center justify-center overflow-hidden"
    >
      {/* Dimmed Neon Backdrop */}
      <motion.div
        initial={{ opacity: mode === 'opening' ? 0 : 0.78 }}
        animate={{
          opacity:
            phase === 'at-slot' || phase === 'closing-return'
              ? 0
              : phase === 'hinge-open'
              ? 0.9
              : 0.74,
        }}
        transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
        className="absolute inset-0 bg-[#060814]/88 backdrop-blur-sm"
      />

      {/* 3D Book Assembly */}
      <motion.div
        className="book-3d-assembly relative"
        style={{ width: BOOK_W, height: BOOK_H }}
        initial={
          mode === 'opening'
            ? {
                x: slotDx,
                y: slotDy,
                scale: slotScale,
                rotateY: 88,
                rotateX: 4,
                opacity: 1,
              }
            : {
                x: 18,
                y: 0,
                scale: 1.06,
                rotateY: -6,
                rotateX: 2,
                opacity: 0.96,
              }
        }
        animate={
          isAtSlot
            ? {
                x: slotDx,
                y: slotDy,
                scale: slotScale,
                rotateY: 88,
                rotateX: 4,
                opacity: phase === 'closing-return' ? 0.92 : 1,
              }
            : isCoverOpen
            ? {
                x: mode === 'opening' ? 36 : 18,
                y: 0,
                scale: mode === 'opening' ? 1.12 : 1.04,
                rotateY: -8,
                rotateX: 2,
                opacity: mode === 'opening' ? 0.98 : 1,
              }
            : {
                x: 0,
                y: -6,
                scale: 1,
                rotateY: -10,
                rotateX: 3,
                opacity: 1,
              }
        }
        transition={{
          type: 'spring',
          stiffness: isAtSlot ? 240 : 210,
          damping: 26,
          mass: 0.95,
        }}
      >
        {/* Left 3D Spine Face (visible when rotated 90 deg at shelf slot) */}
        <div
          className="absolute top-0 left-0 flex flex-col items-center justify-between overflow-hidden rounded-l-[5px] border border-white/15 px-1 py-3"
          style={{
            width: SPINE_D,
            height: BOOK_H,
            transformOrigin: 'left center',
            transform: `rotateY(-90deg) translateZ(0px)`,
            background:
              'linear-gradient(90deg, #27194E 0%, #3E287A 45%, #231645 85%, #160D30 100%)',
            boxShadow:
              'inset 4px 0 10px rgba(56,189,248,0.28), inset -4px 0 10px rgba(0,0,0,0.65), 0 0 18px rgba(255,90,121,0.45)',
          }}
        >
          <span className="h-[2px] w-5 rounded-full bg-[#FF5A79]" />
          <div className="spine-vertical-text flex max-h-[240px] items-center justify-center gap-2 overflow-hidden">
            <span className="truncate text-[11px] font-extrabold text-[#F8FAFC]">
              {book.title}
            </span>
            <span className="truncate text-[9px] text-[#CBD5E1]">{book.author}</span>
          </div>
          <span className="h-[2px] w-5 rounded-full bg-[#38BDF8]" />
        </div>

        {/* Right Page-Edge Thickness Block */}
        <div
          className="absolute top-[3px] right-0 rounded-r-sm"
          style={{
            width: SPINE_D - 4,
            height: BOOK_H - 6,
            transformOrigin: 'right center',
            transform: `rotateY(90deg)`,
            background:
              'repeating-linear-gradient(90deg, #CBD5E1 0px, #CBD5E1 1px, #94A3B8 1px, #94A3B8 3px)',
            boxShadow: 'inset 0 0 10px rgba(11, 13, 26, 0.5)',
          }}
        />

        {/* Interior Open Book Pages (Revealed as Front Cover Swings Open on Left Hinge) */}
        <div
          className="absolute inset-0 overflow-hidden rounded-r-xl rounded-l-[3px] border border-[#8B5CF6]/45 p-5 flex flex-col justify-between"
          style={{
            transform: 'translateZ(-1px)',
            background:
              'linear-gradient(135deg, #161B33 0%, #11152A 55%, #0D1022 100%)',
            boxShadow:
              'inset 16px 0 26px -10px rgba(5, 7, 18, 0.9), 0 24px 56px -12px rgba(2, 4, 16, 0.92), 0 0 34px -8px rgba(56, 189, 248, 0.35)',
          }}
        >
          <div className="space-y-2">
            <p className="font-mono text-[10px] font-semibold text-[#38BDF8]">
              {book.genre}
            </p>
            <p className="font-serif text-base font-bold leading-snug text-[#F8FAFC] line-clamp-3">
              {book.title}
            </p>
            <p className="text-xs font-medium text-[#FF5A79]">{book.author}</p>
          </div>

          <div className="space-y-2 opacity-65">
            <span className="block h-1.5 w-full rounded-full bg-[#8B5CF6]/30" />
            <span className="block h-1.5 w-11/12 rounded-full bg-[#8B5CF6]/24" />
            <span className="block h-1.5 w-4/5 rounded-full bg-[#38BDF8]/24" />
            <span className="block h-1.5 w-5/6 rounded-full bg-[#8B5CF6]/20" />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between font-mono text-[10px] text-[#B4BEDB]">
              <span>{percent}% read</span>
              <span>
                p. {book.currentPage}/{book.totalPages}
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#0B0D1A]">
              <div
                className="h-full rounded-full"
                style={{
                  width: `${percent}%`,
                  background: 'linear-gradient(90deg, #FF5A79 0%, #8B5CF6 60%, #38BDF8 100%)',
                }}
              />
            </div>
          </div>
        </div>

        {/* Realistic 3D Left-Hinged Front Cover */}
        <motion.div
          className="book-3d-cover-hinge absolute inset-0"
          initial={{ rotateY: mode === 'opening' ? 0 : -138 }}
          animate={{ rotateY: isCoverOpen ? -142 : 0 }}
          transition={{
            type: 'spring',
            stiffness: 175,
            damping: 22,
            mass: 0.9,
          }}
        >
          {/* Outer Front Cover Face + Sweeping Holographic Glare */}
          <div
            className="book-3d-face absolute inset-0 overflow-hidden rounded-r-xl rounded-l-[4px] border border-[#FF5A79]/45"
            style={{
              boxShadow:
                'inset 8px 0 14px -6px rgba(255,255,255,0.22), 0 22px 46px -12px rgba(2, 4, 16, 0.94), 0 0 28px -6px rgba(255, 90, 121, 0.45)',
            }}
          >
            <BookCover
              src={book.coverImage}
              title={book.title}
              author={book.author}
              genre={book.genre}
              className="h-full w-full rounded-none border-0"
            />
            {/* Realistic Book Hinge Crease */}
            <div
              className="pointer-events-none absolute top-0 bottom-0 left-2.5 w-[2px] bg-black/35 shadow-[1px_0_0_rgba(255,255,255,0.16)]"
            />
            {/* Sweeping Holographic Light Glare */}
            {showGlare && <div className="holo-glare-beam" />}
          </div>

          {/* Inside Lining of Front Cover (visible once swung past 90 deg) */}
          <div
            className="book-3d-face absolute inset-0 rounded-l-xl rounded-r-[4px] border border-[#8B5CF6]/40 p-5 flex flex-col justify-between"
            style={{
              transform: 'rotateY(180deg)',
              background:
                'linear-gradient(145deg, #1B1838 0%, #12152B 60%, #0C0E1E 100%)',
              boxShadow: 'inset -10px 0 24px rgba(0, 0, 0, 0.72)',
            }}
          >
            <div className="h-px w-full bg-gradient-to-r from-[#FF5A79]/50 via-[#8B5CF6]/40 to-transparent" />
            <p className="text-center font-serif text-xs italic text-[#7C88B0]">
              Folio &amp; Hearth
            </p>
            <div className="h-px w-full bg-gradient-to-r from-transparent via-[#38BDF8]/40 to-[#FF5A79]/50" />
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
};
