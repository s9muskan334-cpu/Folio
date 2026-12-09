import { AudioTrackMeta } from '../types/reading';

const AUDIO_DB_NAME = 'folio_hearth_audio_db';
const AUDIO_DB_VERSION = 1;
const TRACKS_STORE = 'tracks';

interface StoredAudioRecord extends AudioTrackMeta {
  blob: Blob;
}

function openAudioDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is not available on this browser.'));
      return;
    }
    const req = indexedDB.open(AUDIO_DB_NAME, AUDIO_DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(TRACKS_STORE)) {
        db.createObjectStore(TRACKS_STORE, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Could not open audio database.'));
  });
}

function parseTrackMetaFromFileName(fileName: string): { title: string; artist: string } {
  const withoutExt = fileName.replace(/\.[^/.]+$/, '').replace(/_/g, ' ').trim();
  const dashSplit = withoutExt.split(/\s+[-–—]\s+/);
  if (dashSplit.length >= 2) {
    return {
      artist: dashSplit[0].trim() || 'Local Library',
      title: dashSplit.slice(1).join(' — ').trim() || withoutExt,
    };
  }
  return {
    title: withoutExt || 'Untitled Track',
    artist: 'Offline MP3',
  };
}

function probeAudioDuration(blob: Blob): Promise<number> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(blob);
    const audio = new Audio();
    let settled = false;

    const finish = (seconds: number) => {
      if (settled) return;
      settled = true;
      URL.revokeObjectURL(url);
      resolve(Number.isFinite(seconds) && seconds > 0 ? Math.round(seconds) : 0);
    };

    const timeout = window.setTimeout(() => finish(0), 2500);

    audio.preload = 'metadata';
    audio.onloadedmetadata = () => {
      window.clearTimeout(timeout);
      finish(audio.duration);
    };
    audio.onerror = () => {
      window.clearTimeout(timeout);
      finish(0);
    };
    audio.src = url;
  });
}

export async function loadAllAudioTracks(): Promise<AudioTrackMeta[]> {
  try {
    const db = await openAudioDB();
    try {
      const records = await new Promise<StoredAudioRecord[]>((resolve, reject) => {
        const tx = db.transaction(TRACKS_STORE, 'readonly');
        const store = tx.objectStore(TRACKS_STORE);
        const req = store.getAll();
        req.onsuccess = () => resolve((req.result as StoredAudioRecord[]) ?? []);
        req.onerror = () => reject(req.error);
      });
      return records
        .map(({ blob: _blob, ...meta }) => meta)
        .sort((a, b) => a.addedAt - b.addedAt);
    } finally {
      db.close();
    }
  } catch {
    return [];
  }
}

export async function saveAudioFiles(files: FileList | File[]): Promise<AudioTrackMeta[]> {
  const list = Array.from(files).filter(
    (f) => f.type.startsWith('audio/') || /\.(mp3|m4a|wav|ogg|aac|flac)$/i.test(f.name)
  );
  if (list.length === 0) return [];

  const records: StoredAudioRecord[] = [];
  const baseTime = Date.now();

  for (let i = 0; i < list.length; i++) {
    const file = list[i];
    const { title, artist } = parseTrackMetaFromFileName(file.name);
    const duration = await probeAudioDuration(file);
    records.push({
      id: `trk_${baseTime.toString(36)}_${i}_${Math.random().toString(36).slice(2, 6)}`,
      title,
      artist,
      fileName: file.name,
      mimeType: file.type || 'audio/mpeg',
      duration,
      size: file.size,
      addedAt: baseTime + i,
      blob: file,
    });
  }

  const db = await openAudioDB();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(TRACKS_STORE, 'readwrite');
      const store = tx.objectStore(TRACKS_STORE);
      for (const rec of records) {
        store.put(rec);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Failed to store audio tracks.'));
    });
  } finally {
    db.close();
  }

  return records.map(({ blob: _blob, ...meta }) => meta);
}

export async function getAudioTrackBlob(trackId: string): Promise<Blob | null> {
  try {
    const db = await openAudioDB();
    try {
      const record = await new Promise<StoredAudioRecord | undefined>((resolve, reject) => {
        const tx = db.transaction(TRACKS_STORE, 'readonly');
        const store = tx.objectStore(TRACKS_STORE);
        const req = store.get(trackId);
        req.onsuccess = () => resolve(req.result as StoredAudioRecord | undefined);
        req.onerror = () => reject(req.error);
      });
      return record?.blob ?? null;
    } finally {
      db.close();
    }
  } catch {
    return null;
  }
}

export async function deleteAudioTrack(trackId: string): Promise<void> {
  const db = await openAudioDB();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(TRACKS_STORE, 'readwrite');
      const store = tx.objectStore(TRACKS_STORE);
      store.delete(trackId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

export function formatTrackTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '0:00';
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}
