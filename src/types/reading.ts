export type BookGenre =
  | 'Slice-of-Life & Fiction'
  | 'Psychology & Human Mind'
  | 'Biography & Memoir'
  | 'Subject & Academic'
  | 'Philosophy & Self-Growth'
  | 'General Non-Fiction';

export interface GenreOption {
  name: BookGenre;
  hint: string;
}

export const BOOK_GENRE_OPTIONS: GenreOption[] = [
  {
    name: 'Slice-of-Life & Fiction',
    hint: 'Novels, short stories, character-driven books',
  },
  {
    name: 'Psychology & Human Mind',
    hint: 'Behavior, emotions, mental resilience',
  },
  {
    name: 'Biography & Memoir',
    hint: 'Real-life journeys and personal accounts',
  },
  {
    name: 'Subject & Academic',
    hint: 'Economics, exam reference books, study texts',
  },
  {
    name: 'Philosophy & Self-Growth',
    hint: 'Meaning, ethics, habits, reflection',
  },
  {
    name: 'General Non-Fiction',
    hint: 'History, society, world affairs',
  },
];

export const BOOK_GENRES: BookGenre[] = BOOK_GENRE_OPTIONS.map((g) => g.name);

export interface QuoteBoxPreset {
  name: string;
  description: string;
}

export const QUOTE_BOX_PRESETS: QuoteBoxPreset[] = [
  {
    name: 'Life Lessons',
    description: 'Practical truths and wisdom worth living by.',
  },
  {
    name: 'Human Behavior',
    description: 'How people think, react, love, and make decisions.',
  },
  {
    name: 'Mindset & Courage',
    description: 'Resilience, mental clarity, and handling hardship.',
  },
  {
    name: 'Core Concepts',
    description: 'Key theories, definitions, and takeaways from subject or study books.',
  },
  {
    name: 'Sharp Observations',
    description: 'Clever truths, irony, or subtle details about life and society.',
  },
  {
    name: 'Lines That Hit Hard',
    description: 'Moving dialogue or passages you simply love reading again.',
  },
  {
    name: 'Things I Question',
    description: 'Viewpoints or claims you disagree with or want to think twice about.',
  },
];

export const PRESET_THEME_TAGS: string[] = QUOTE_BOX_PRESETS.map((b) => b.name);

export type ReaderRankName =
  | 'Page Turner'
  | 'Bookworm'
  | 'Scholar'
  | 'Sage'
  | 'Luminary';

export interface RankTier {
  name: ReaderRankName;
  minXp: number;
  nextMinXp: number | null;
  tagline: string;
}

export const RANK_LADDER: RankTier[] = [
  {
    name: 'Page Turner',
    minXp: 0,
    nextMinXp: 500,
    tagline: 'Building momentum across every chapter',
  },
  {
    name: 'Bookworm',
    minXp: 500,
    nextMinXp: 1500,
    tagline: 'Locked into a consistent daily rhythm',
  },
  {
    name: 'Scholar',
    minXp: 1500,
    nextMinXp: 3500,
    tagline: 'Synthesizing ideas across disciplines',
  },
  {
    name: 'Sage',
    minXp: 3500,
    nextMinXp: 6500,
    tagline: 'Carrying durable wisdom into daily life',
  },
  {
    name: 'Luminary',
    minXp: 6500,
    nextMinXp: null,
    tagline: 'Master of deep reading and reflection',
  },
];

export const THOUGHT_PROVOKING_QUESTIONS: string[] = [
  'What did this reveal about human behavior?',
  'Did this remind you of something in real life?',
  'What assumption did this challenge?',
  'What contradiction did you notice in a character or idea?',
];

export interface ReadingSession {
  id: string;
  bookId: string;
  date: string; // YYYY-MM-DD local calendar day
  timestamp: number; // ms epoch
  durationSeconds: number;
  startPage: number;
  endPage: number;
  pagesRead: number;
  xpEarned: number;
  reflectionPrompt?: string;
  reflectionAnswer?: string;
}

export interface CharacterEntry {
  id: string;
  bookId: string;
  name: string;
  personalityVibe: string;
  motivations: string;
  contradictions: string;
  keyDecisions: string;
  howTheyChanged: string;
  createdAt: number;
  updatedAt: number;
}

export const SRS_INTERVAL_DAYS = [1, 3, 7, 14, 30, 60] as const;

export interface NoteEntry {
  id: string;
  bookId: string;
  /** Quote / Passage text */
  content: string;
  /** Character / Speaker displayed cleanly underneath */
  speaker?: string;
  /** Reader's personal interpretation */
  interpretation?: string;
  /** Assigned Quote Boxes (7 core boxes + any custom boxes) */
  themeTags: string[];
  lastRecalledAt?: number | null;
  /** Index into SRS_INTERVAL_DAYS (0 -> 1d, 1 -> 3d, 2 -> 7d, 3 -> 14d, 4 -> 30d, 5 -> 60d) */
  srsStep?: number;
  /** Local YYYY-MM-DD calendar date when this quotation is next due for review */
  nextReviewDate?: string | null;
  createdAt: number;
  updatedAt: number;
}

export interface AuthorProfile {
  authorKey: string;
  displayName: string;
  photo?: string;
  nationality?: string;
  bio?: string;
  notableWorks: string[];
  updatedAt: number;
}

export interface Book {
  id: string;
  title: string;
  author: string;
  genre: BookGenre;
  totalPages: number;
  currentPage: number;
  coverImage?: string;
  prediction?: string;
  predictionUpdatedAt?: number | null;
  closingReflection?: string;
  closingReflectionUpdatedAt?: number | null;
  createdAt: number;
  updatedAt: number;
  completedAt?: number | null;
}

export interface ReaderProfile {
  xp: number;
  dailyXp: number;
  dailyXpDate: string; // YYYY-MM-DD local calendar date for automatic midnight reset
  currentStreak: number;
  longestStreak: number;
  lastReadDate: string | null;
  lastPromptIndex: number;
  soundMuted: boolean;
  recallCount: number;
  customBoxes?: string[];
}

export interface AppData {
  version: number;
  books: Book[];
  sessions: ReadingSession[];
  characters: CharacterEntry[];
  notes: NoteEntry[];
  authorProfiles: Record<string, AuthorProfile>;
  profile: ReaderProfile;
}

export interface ActiveTimerState {
  bookId: string | null;
  isRunning: boolean;
  accumulatedSeconds: number;
  startedAt: number | null;
}

export interface SessionRewardSummary {
  title: string;
  subtitle: string;
  xpEarned: number;
  pagesRead?: number;
  streak?: number;
  rankedUp?: boolean;
  bookCompleted?: boolean;
}

export interface AchievementBadge {
  id: string;
  title: string;
  description: string;
  unlocked: boolean;
  progressLabel: string;
  progressPercent: number;
}

export interface AudioTrackMeta {
  id: string;
  title: string;
  artist: string;
  fileName: string;
  mimeType: string;
  duration: number;
  size: number;
  addedAt: number;
}
