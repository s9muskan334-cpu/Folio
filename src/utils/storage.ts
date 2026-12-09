import {
  ActiveTimerState,
  AppData,
  AuthorProfile,
  BOOK_GENRES,
  BookGenre,
  NoteEntry,
} from '../types/reading';
import {
  addLocalDays,
  getLocalDateString,
  normalizeAuthorKey,
  syncDailyXpForDate,
} from './readingMath';

const DB_NAME = 'folio_hearth_offline_db';
const DB_VERSION = 1;
const STORE_NAME = 'studio_state';
const DATA_KEY = 'app_data_v4';
const LEGACY_KEYS = ['app_data_v3', 'app_data_v2', 'app_data_v1'];
const LOCAL_FALLBACK_KEY = 'folio_hearth_app_data_v4';
const LEGACY_LOCAL_KEYS = [
  'folio_hearth_app_data_v3',
  'folio_hearth_app_data_v2',
  'folio_hearth_app_data_v1',
];
const TIMER_STORAGE_KEY = 'folio_hearth_active_timer_v1';

const DAY_MS = 24 * 60 * 60 * 1000;

export function createEmptyAppData(): AppData {
  return {
    version: 5,
    books: [],
    sessions: [],
    characters: [],
    notes: [],
    authorProfiles: {},
    profile: {
      xp: 0,
      dailyXp: 0,
      dailyXpDate: getLocalDateString(),
      currentStreak: 0,
      longestStreak: 0,
      lastReadDate: null,
      lastPromptIndex: -1,
      soundMuted: false,
      recallCount: 0,
      customBoxes: [],
    },
  };
}

export function createStarterAppData(): AppData {
  const now = Date.now();
  const daysAgo = (n: number) => now - n * DAY_MS;
  const dateStr = (n: number) => getLocalDateString(new Date(daysAgo(n)));

  const mindsetBookId = 'book_mindset_pavilion';
  const fictionBookId = 'book_coastal_train';
  const economicsBookId = 'book_principles_econ';
  const philosophyBookId = 'book_meditations_done';

  const todayStr = dateStr(0);

  return {
    version: 5,
    books: [
      {
        id: mindsetBookId,
        title: 'The Courage to Be Disliked',
        author: 'Ichiro Kishimi & Fumitake Koga',
        genre: 'Psychology & Human Mind',
        totalPages: 288,
        currentPage: 164,
        coverImage: './src/assets/images/cover_indigo_psychology_1796809041730.jpg',
        prediction:
          'Next dialogue will probably unpack how horizontal relationships replace praise and rebuke.',
        predictionUpdatedAt: daysAgo(1),
        closingReflection: '',
        closingReflectionUpdatedAt: null,
        createdAt: daysAgo(10),
        updatedAt: daysAgo(0),
        completedAt: null,
      },
      {
        id: fictionBookId,
        title: 'Before the Coffee Gets Cold',
        author: 'Toshikazu Kawaguchi',
        genre: 'Slice-of-Life & Fiction',
        totalPages: 213,
        currentPage: 142,
        coverImage: './src/assets/images/cover_coral_fiction_1796809042267.jpg',
        prediction:
          'I suspect Fumiko will realize the letter matters less than finally speaking honestly at the table.',
        predictionUpdatedAt: daysAgo(2),
        closingReflection: '',
        closingReflectionUpdatedAt: null,
        createdAt: daysAgo(9),
        updatedAt: daysAgo(1),
        completedAt: null,
      },
      {
        id: economicsBookId,
        title: 'Thinking, Fast and Slow',
        author: 'Daniel Kahneman',
        genre: 'Subject & Academic',
        totalPages: 499,
        currentPage: 128,
        prediction:
          'Part III will likely contrast experienced utility against remembered utility in everyday choices.',
        predictionUpdatedAt: daysAgo(2),
        closingReflection: '',
        closingReflectionUpdatedAt: null,
        createdAt: daysAgo(14),
        updatedAt: daysAgo(2),
        completedAt: null,
      },
      {
        id: philosophyBookId,
        title: 'Meditations',
        author: 'Marcus Aurelius',
        genre: 'Philosophy & Self-Growth',
        totalPages: 180,
        currentPage: 180,
        prediction: '',
        predictionUpdatedAt: null,
        closingReflection:
          'Peace comes less from rearranging external events and more from refusing to add unnecessary drama to them.',
        closingReflectionUpdatedAt: daysAgo(5),
        createdAt: daysAgo(18),
        updatedAt: daysAgo(5),
        completedAt: daysAgo(5),
      },
    ],
    sessions: [
      {
        id: 'sess_s1',
        bookId: philosophyBookId,
        date: dateStr(6),
        timestamp: daysAgo(6),
        durationSeconds: 2400,
        startPage: 120,
        endPage: 152,
        pagesRead: 32,
        xpEarned: 391,
        reflectionPrompt: 'What assumption did this challenge?',
        reflectionAnswer:
          'Treating small interruptions as enemies rather than as the exact material of the day.',
      },
      {
        id: 'sess_s2',
        bookId: philosophyBookId,
        date: dateStr(5),
        timestamp: daysAgo(5),
        durationSeconds: 2100,
        startPage: 152,
        endPage: 180,
        pagesRead: 28,
        xpEarned: 519,
        reflectionPrompt: 'Did this remind you of something in real life?',
        reflectionAnswer:
          'Writing a two-line evening audit keeps perspective steady even on chaotic days.',
      },
      {
        id: 'sess_s3',
        bookId: fictionBookId,
        date: dateStr(4),
        timestamp: daysAgo(4),
        durationSeconds: 2700,
        startPage: 44,
        endPage: 88,
        pagesRead: 44,
        xpEarned: 527,
        reflectionPrompt: 'What did this reveal about human behavior?',
        reflectionAnswer:
          'People rarely want to rewrite history; they mostly want one unguarded conversation.',
      },
      {
        id: 'sess_s4',
        bookId: economicsBookId,
        date: dateStr(3),
        timestamp: daysAgo(3),
        durationSeconds: 2640,
        startPage: 92,
        endPage: 128,
        pagesRead: 36,
        xpEarned: 448,
        reflectionPrompt: 'What contradiction did you notice in a character or idea?',
        reflectionAnswer:
          'We feel most confident right when cognitive ease has bypassed our slower analytical check.',
      },
      {
        id: 'sess_s5',
        bookId: fictionBookId,
        date: dateStr(2),
        timestamp: daysAgo(2),
        durationSeconds: 2520,
        startPage: 88,
        endPage: 142,
        pagesRead: 54,
        xpEarned: 598,
      },
      {
        id: 'sess_s6',
        bookId: mindsetBookId,
        date: dateStr(1),
        timestamp: daysAgo(1),
        durationSeconds: 2460,
        startPage: 94,
        endPage: 132,
        pagesRead: 38,
        xpEarned: 467,
        reflectionPrompt: 'What assumption did this challenge?',
        reflectionAnswer:
          'Separating my own task from how someone else chooses to react lifts enormous tension.',
      },
      {
        id: 'sess_s7',
        bookId: mindsetBookId,
        date: dateStr(0),
        timestamp: daysAgo(0),
        durationSeconds: 1920,
        startPage: 132,
        endPage: 164,
        pagesRead: 32,
        xpEarned: 392,
      },
    ],
    characters: [
      {
        id: 'char_kazu',
        bookId: fictionBookId,
        name: 'Kazu Tokita',
        personalityVibe: 'Composed, watchful, quietly warm beneath strict ritual',
        motivations:
          'Honors the rules of the café while giving guests space to face unspoken regret without judgment.',
        contradictions:
          'Appears emotionally detached when pouring coffee, yet carries the heaviest unspoken grief in the room.',
        keyDecisions:
          'Never intervenes in visitors’ choices even when she knows the present cannot be rewritten.',
        howTheyChanged:
          'Gradually lets small moments of warmth surface as regular visitors trust her with their turning points.',
        createdAt: daysAgo(4),
        updatedAt: daysAgo(2),
      },
    ],
    notes: [
      {
        id: 'note_q1',
        bookId: fictionBookId,
        content:
          'Whether one returns to the past or travels to the future, the present does not change — yet the heart carrying it can.',
        speaker: 'Kazu Tokita',
        interpretation:
          'Closure rarely alters the facts of what happened; it alters the weight those facts hold inside us.',
        themeTags: ['Lines That Hit Hard', 'Human Behavior', 'Life Lessons'],
        lastRecalledAt: null,
        srsStep: 0,
        nextReviewDate: todayStr,
        createdAt: daysAgo(4),
        updatedAt: daysAgo(4),
      },
      {
        id: 'note_q2',
        bookId: mindsetBookId,
        content:
          'Freedom is being disliked by other people. It is proof that you are exercising your freedom and living in accordance with your own principles.',
        speaker: 'The Philosopher',
        interpretation:
          'Chasing universal approval quietly turns other people’s moods into the steering wheel of your choices.',
        themeTags: ['Mindset & Courage', 'Human Behavior', 'Sharp Observations'],
        lastRecalledAt: null,
        srsStep: 1,
        nextReviewDate: todayStr,
        createdAt: daysAgo(3),
        updatedAt: daysAgo(3),
      },
      {
        id: 'note_q3',
        bookId: philosophyBookId,
        content:
          'You have power over your mind — not outside events. Realize this, and you will find strength.',
        speaker: 'Marcus Aurelius',
        interpretation:
          'Distinguishing what belongs to our judgment from what belongs to circumstance restores calm instantly.',
        themeTags: ['Mindset & Courage', 'Life Lessons'],
        lastRecalledAt: null,
        srsStep: 2,
        nextReviewDate: todayStr,
        createdAt: daysAgo(5),
        updatedAt: daysAgo(5),
      },
      {
        id: 'note_q4',
        bookId: economicsBookId,
        content:
          'Nothing in life is as important as you think it is, while you are thinking about it.',
        speaker: 'Daniel Kahneman',
        interpretation:
          'The focusing illusion magnifies whatever fills our working attention right now.',
        themeTags: ['Core Concepts', 'Sharp Observations', 'Human Behavior'],
        lastRecalledAt: daysAgo(1),
        srsStep: 1,
        nextReviewDate: addLocalDays(todayStr, 3),
        createdAt: daysAgo(2),
        updatedAt: daysAgo(2),
      },
      {
        id: 'note_q5',
        bookId: mindsetBookId,
        content:
          'All problems are interpersonal relationship problems — and clarity begins with separating whose task belongs to whom.',
        speaker: 'The Philosopher',
        interpretation:
          'Before reacting emotionally, ask: whose responsibility is this verdict? Keep your own lane clean.',
        themeTags: ['Core Concepts', 'Things I Question'],
        lastRecalledAt: daysAgo(1),
        srsStep: 2,
        nextReviewDate: addLocalDays(todayStr, 7),
        createdAt: daysAgo(1),
        updatedAt: daysAgo(1),
      },
    ],
    authorProfiles: {
      [normalizeAuthorKey('Marcus Aurelius')]: {
        authorKey: normalizeAuthorKey('Marcus Aurelius'),
        displayName: 'Marcus Aurelius',
        nationality: 'Roman',
        bio: 'Roman emperor and Stoic philosopher whose private notebooks distill calm self-command, humility, and clarity under pressure.',
        notableWorks: ['The Correspondence with Fronto'],
        updatedAt: daysAgo(5),
      },
      [normalizeAuthorKey('Daniel Kahneman')]: {
        authorKey: normalizeAuthorKey('Daniel Kahneman'),
        displayName: 'Daniel Kahneman',
        nationality: 'Israeli-American',
        bio: 'Nobel Prize-winning psychologist who mapped cognitive biases, heuristics, and the interplay between intuitive and deliberative judgment.',
        notableWorks: ['Noise: A Flaw in Human Judgment', 'Choices, Values, and Frames'],
        updatedAt: daysAgo(2),
      },
    },
    profile: {
      xp: 1680,
      dailyXp: 392,
      dailyXpDate: todayStr,
      currentStreak: 5,
      longestStreak: 6,
      lastReadDate: todayStr,
      lastPromptIndex: 1,
      soundMuted: false,
      recallCount: 2,
      customBoxes: [],
    },
  };
}

function mapLegacyGenre(raw: unknown): BookGenre {
  if (typeof raw !== 'string') return 'General Non-Fiction';
  if ((BOOK_GENRES as string[]).includes(raw)) return raw as BookGenre;
  const lower = raw.toLowerCase();
  if (lower.includes('fiction') || lower.includes('slice')) return 'Slice-of-Life & Fiction';
  if (lower.includes('psych')) return 'Psychology & Human Mind';
  if (lower.includes('bio') || lower.includes('memoir')) return 'Biography & Memoir';
  if (lower.includes('subject') || lower.includes('academic')) return 'Subject & Academic';
  if (lower.includes('phil') || lower.includes('growth')) return 'Philosophy & Self-Growth';
  return 'General Non-Fiction';
}

function mapLegacyBoxName(tag: string): string {
  const cleaned = tag.trim();
  const lower = cleaned.toLowerCase();
  if (lower === 'human behaviour' || lower === 'human behaviour journal') return 'Human Behavior';
  if (lower === 'mindset') return 'Mindset & Courage';
  if (lower === 'key concept') return 'Core Concepts';
  if (lower === 'beautiful lines') return 'Lines That Hit Hard';
  return cleaned;
}

function migrateLegacyStarterCover(cover?: string): string | undefined {
  if (!cover) return undefined;
  if (cover.includes('cover_emerald_mindset_')) {
    return './src/assets/images/cover_indigo_psychology_1796809041730.jpg';
  }
  if (cover.includes('cover_indigo_sliceoflife_')) {
    return './src/assets/images/cover_coral_fiction_1796809042267.jpg';
  }
  return cover;
}

function normalizeNote(raw: Record<string, unknown>): NoteEntry {
  const rawTags = Array.isArray(raw.themeTags)
    ? (raw.themeTags as unknown[])
        .filter((t): t is string => typeof t === 'string' && t.trim().length > 0)
        .map(mapLegacyBoxName)
    : [];

  if (rawTags.length === 0 && typeof raw.category === 'string') {
    rawTags.push(mapLegacyBoxName(raw.category));
  }
  if (rawTags.length === 0) {
    rawTags.push('Life Lessons');
  }

  return {
    id: String(raw.id ?? `note_${Date.now()}`),
    bookId: String(raw.bookId ?? ''),
    content: String(raw.content ?? ''),
    speaker: typeof raw.speaker === 'string' && raw.speaker.trim() ? raw.speaker.trim() : undefined,
    interpretation:
      typeof raw.interpretation === 'string' && raw.interpretation.trim()
        ? raw.interpretation.trim()
        : typeof raw.title === 'string' && raw.title.trim()
        ? raw.title.trim()
        : undefined,
    themeTags: Array.from(new Set(rawTags)),
    lastRecalledAt: typeof raw.lastRecalledAt === 'number' ? raw.lastRecalledAt : null,
    srsStep:
      typeof raw.srsStep === 'number' && Number.isFinite(raw.srsStep)
        ? Math.max(0, Math.min(5, Math.floor(raw.srsStep)))
        : 0,
    nextReviewDate:
      typeof raw.nextReviewDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.nextReviewDate)
        ? raw.nextReviewDate
        : null,
    createdAt: Number(raw.createdAt) || Date.now(),
    updatedAt: Number(raw.updatedAt) || Date.now(),
  };
}

function normalizeAuthorProfiles(
  rawProfiles: unknown
): Record<string, AuthorProfile> {
  const result: Record<string, AuthorProfile> = {};
  if (!rawProfiles || typeof rawProfiles !== 'object') return result;

  for (const [key, val] of Object.entries(rawProfiles as Record<string, unknown>)) {
    if (!val || typeof val !== 'object') continue;
    const candidate = val as Record<string, unknown>;
    const displayName =
      typeof candidate.displayName === 'string' && candidate.displayName.trim()
        ? candidate.displayName.trim()
        : key.trim();
    const authorKey = normalizeAuthorKey(
      typeof candidate.authorKey === 'string' && candidate.authorKey.trim()
        ? candidate.authorKey
        : displayName
    );
    if (!authorKey) continue;

    const notableWorks = Array.isArray(candidate.notableWorks)
      ? Array.from(
          new Set(
            (candidate.notableWorks as unknown[])
              .filter((w): w is string => typeof w === 'string' && w.trim().length > 0)
              .map((w) => w.trim())
          )
        )
      : [];

    result[authorKey] = {
      authorKey,
      displayName: displayName || authorKey,
      photo: typeof candidate.photo === 'string' && candidate.photo.trim() ? candidate.photo : undefined,
      nationality:
        typeof candidate.nationality === 'string' && candidate.nationality.trim()
          ? candidate.nationality.trim()
          : undefined,
      bio:
        typeof candidate.bio === 'string' && candidate.bio.trim()
          ? candidate.bio.trim()
          : undefined,
      notableWorks,
      updatedAt: Number(candidate.updatedAt) || Date.now(),
    };
  }

  return result;
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB'));
  });
}

async function readKeyFromDB(key: string): Promise<unknown> {
  const db = await openDB();
  try {
    return await new Promise<unknown>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(key);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  } finally {
    db.close();
  }
}

export async function loadAppData(): Promise<AppData> {
  try {
    const v4 = await readKeyFromDB(DATA_KEY);
    if (v4 && validateAppDataShape(v4)) {
      return normalizeAppData(v4);
    }
    for (const legacyKey of LEGACY_KEYS) {
      const legacy = await readKeyFromDB(legacyKey);
      if (legacy && validateAppDataShape(legacy)) {
        const migrated = normalizeAppData(legacy);
        await saveAppData(migrated);
        return migrated;
      }
    }
  } catch {
    // Fall back to localStorage
  }

  for (const key of [LOCAL_FALLBACK_KEY, ...LEGACY_LOCAL_KEYS]) {
    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (validateAppDataShape(parsed)) {
          const normalized = normalizeAppData(parsed);
          await saveAppData(normalized);
          return normalized;
        }
      }
    } catch {
      // Ignore
    }
  }

  const starter = createStarterAppData();
  await saveAppData(starter);
  return starter;
}

export async function saveAppData(data: AppData): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(data, DATA_KEY);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
    db.close();
  } catch {
    // Fall back to localStorage
  }

  try {
    localStorage.setItem(LOCAL_FALLBACK_KEY, JSON.stringify(data));
  } catch {
    // Ignore localStorage quota exceeded when large cover images exist
  }
}

export function loadActiveTimer(): ActiveTimerState {
  try {
    const raw = localStorage.getItem(TIMER_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as ActiveTimerState;
      if (parsed && typeof parsed.accumulatedSeconds === 'number') {
        return parsed;
      }
    }
  } catch {
    // Ignore
  }
  return {
    bookId: null,
    isRunning: false,
    accumulatedSeconds: 0,
    startedAt: null,
  };
}

export function saveActiveTimer(timer: ActiveTimerState): void {
  try {
    localStorage.setItem(TIMER_STORAGE_KEY, JSON.stringify(timer));
  } catch {
    // Ignore
  }
}

export function validateAppDataShape(obj: unknown): obj is AppData {
  if (!obj || typeof obj !== 'object') return false;
  const candidate = obj as Partial<AppData>;
  return (
    Array.isArray(candidate.books) &&
    Array.isArray(candidate.sessions) &&
    Array.isArray(candidate.characters) &&
    Array.isArray(candidate.notes) &&
    !!candidate.profile &&
    typeof candidate.profile === 'object'
  );
}

export function normalizeAppData(data: AppData): AppData {
  const rawData = data as unknown as Record<string, unknown>;
  const rawProfile = data.profile as unknown as Record<string, unknown>;
  const todayStr = getLocalDateString();
  const customBoxes = Array.isArray(rawProfile?.customBoxes)
    ? (rawProfile.customBoxes as unknown[])
        .filter((b): b is string => typeof b === 'string' && b.trim().length > 0)
        .map((b) => b.trim())
    : [];

  const sessions = data.sessions ?? [];
  const todaySessionsXp = sessions
    .filter((s) => s.date === todayStr)
    .reduce((sum, s) => sum + Math.max(0, Number(s.xpEarned) || 0), 0);

  const hasStoredDailyDate =
    typeof rawProfile?.dailyXpDate === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(rawProfile.dailyXpDate);

  const baseProfile = {
    xp: Number(data.profile?.xp) || 0,
    dailyXp: hasStoredDailyDate
      ? Math.max(0, Number(rawProfile?.dailyXp) || 0)
      : todaySessionsXp,
    dailyXpDate: hasStoredDailyDate ? (rawProfile.dailyXpDate as string) : todayStr,
    currentStreak: Number(data.profile?.currentStreak) || 0,
    longestStreak: Number(data.profile?.longestStreak) || 0,
    lastReadDate: data.profile?.lastReadDate ?? null,
    lastPromptIndex:
      typeof data.profile?.lastPromptIndex === 'number'
        ? data.profile.lastPromptIndex
        : -1,
    soundMuted: Boolean(data.profile?.soundMuted),
    recallCount: Number(rawProfile?.recallCount) || 0,
    customBoxes: Array.from(new Set(customBoxes)),
  };

  return {
    version: 5,
    books: data.books.map((b) => {
      const total = Math.max(1, Number(b.totalPages) || 1);
      const current = Math.min(Math.max(0, Number(b.currentPage) || 0), total);
      const completed = current >= total;
      return {
        ...b,
        totalPages: total,
        currentPage: current,
        genre: mapLegacyGenre(b.genre),
        coverImage: migrateLegacyStarterCover(b.coverImage),
        prediction: completed ? '' : b.prediction ?? '',
        predictionUpdatedAt: completed ? null : b.predictionUpdatedAt ?? null,
      };
    }),
    sessions,
    characters: data.characters ?? [],
    notes: (data.notes ?? []).map((n) => normalizeNote(n as unknown as Record<string, unknown>)),
    authorProfiles: normalizeAuthorProfiles(rawData.authorProfiles),
    profile: syncDailyXpForDate(baseProfile, todayStr),
  };
}

export function compressCoverImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.onload = () => {
      const dataUrl = reader.result as string;
      const img = new Image();
      img.onerror = () => reject(new Error('Selected file is not a valid image.'));
      img.onload = () => {
        const maxWidth = 520;
        const maxHeight = 760;
        let { width, height } = img;

        if (width > maxWidth || height > maxHeight) {
          const ratio = Math.min(maxWidth / width, maxHeight / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        ctx.fillStyle = '#0B0D1A';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.84));
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

export function compressAuthorPhoto(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected portrait image.'));
    reader.onload = () => {
      const dataUrl = reader.result as string;
      const img = new Image();
      img.onerror = () => reject(new Error('Selected file is not a valid image.'));
      img.onload = () => {
        const size = 360;
        const minSide = Math.min(img.width, img.height);
        const sx = Math.max(0, Math.floor((img.width - minSide) / 2));
        const sy = Math.max(0, Math.floor((img.height - minSide) / 2));

        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        ctx.fillStyle = '#0B0D1A';
        ctx.fillRect(0, 0, size, size);
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

export function estimateDataSizeKB(data: AppData): number {
  try {
    const bytes = new Blob([JSON.stringify(data)]).size;
    return Math.max(1, Math.round(bytes / 1024));
  } catch {
    return 1;
  }
}

export function downloadBackupJson(data: AppData): void {
  const payload = {
    app: 'Folio & Hearth',
    version: 5,
    exportedAt: new Date().toISOString(),
    data,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `folio-hearth-backup-${getLocalDateString()}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function parseBackupJson(rawText: string): AppData {
  const parsed = JSON.parse(rawText);
  const candidate = parsed?.data && validateAppDataShape(parsed.data) ? parsed.data : parsed;
  if (!validateAppDataShape(candidate)) {
    throw new Error('This file does not match the Folio & Hearth backup format.');
  }
  return normalizeAppData(candidate);
}
