import React, { useState } from 'react';
import { BookOpen } from 'lucide-react';
import { BookGenre } from '../types/reading';

interface BookCoverProps {
  src?: string;
  title: string;
  author: string;
  genre: BookGenre;
  className?: string;
  compact?: boolean;
}

const GENRE_GRADIENTS: Record<BookGenre, string> = {
  'Slice-of-Life & Fiction': 'linear-gradient(155deg, #2D193C 0%, #191636 58%, #0E1024 100%)',
  'Psychology & Human Mind': 'linear-gradient(155deg, #251B4C 0%, #17183B 58%, #0D1025 100%)',
  'Biography & Memoir': 'linear-gradient(155deg, #2B1A33 0%, #1B1732 58%, #0E1022 100%)',
  'Subject & Academic': 'linear-gradient(155deg, #132A46 0%, #131B38 58%, #0B1024 100%)',
  'Philosophy & Self-Growth': 'linear-gradient(155deg, #221E4A 0%, #151736 58%, #0B0E21 100%)',
  'General Non-Fiction': 'linear-gradient(155deg, #1A2444 0%, #131934 58%, #0C1022 100%)',
};

export const BookCover: React.FC<BookCoverProps> = ({
  src,
  title,
  author,
  genre,
  className = '',
  compact = false,
}) => {
  const [imgError, setImgError] = useState(false);

  const showImage = Boolean(src) && !imgError;

  return (
    <div
      className={`relative overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] ${className}`}
    >
      {showImage ? (
        <img
          src={src}
          alt={`Cover of ${title} by ${author}`}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <div
          className="flex h-full w-full flex-col justify-between p-3.5"
          style={{ background: GENRE_GRADIENTS[genre] ?? GENRE_GRADIENTS['General Non-Fiction'] }}
        >
          <div className="flex items-center justify-between text-[var(--accent-primary)]">
            <BookOpen className={compact ? 'h-4 w-4' : 'h-5 w-5'} aria-hidden="true" />
            <span className="mx-2 h-px flex-1 bg-[var(--accent-primary)]/30" />
          </div>

          <div className="my-auto py-1">
            <p
              className={`font-semibold leading-snug text-[var(--text-primary)] ${
                compact ? 'text-xs line-clamp-3' : 'text-sm line-clamp-4'
              }`}
            >
              {title}
            </p>
            {!compact && (
              <p className="mt-1.5 text-[11px] text-[var(--text-secondary)] line-clamp-2">
                {author}
              </p>
            )}
          </div>

          <div className="h-1 w-8 rounded-full bg-[var(--accent-gold)]" />
        </div>
      )}
    </div>
  );
};
