import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronUp,
  Disc3,
  ListMusic,
  Pause,
  Play,
  Plus,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Trash2,
  X,
} from 'lucide-react';
import { AudioTrackMeta } from '../types/reading';
import {
  deleteAudioTrack,
  formatTrackTime,
  getAudioTrackBlob,
  loadAllAudioTracks,
  saveAudioFiles,
} from '../utils/audioStorage';
import { soundEngine } from '../utils/soundEngine';
import { NeonSoundwave } from './NeonSoundwave';

type LoopMode = 'off' | 'all' | 'one';

export const MusicPlayerBar: React.FC = () => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const activeObjectUrlRef = useRef<string | null>(null);

  const [tracks, setTracks] = useState<AudioTrackMeta[]>([]);
  const [currentTrackId, setCurrentTrackId] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [shuffle, setShuffle] = useState(false);
  const [loopMode, setLoopMode] = useState<LoopMode>('all');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const currentIndex = tracks.findIndex((t) => t.id === currentTrackId);
  const currentTrack = currentIndex >= 0 ? tracks[currentIndex] : null;

  // Hydrate offline MP3 playlist from IndexedDB on startup
  useEffect(() => {
    let mounted = true;
    loadAllAudioTracks().then((loaded) => {
      if (!mounted) return;
      setTracks(loaded);
      if (loaded.length > 0) {
        setCurrentTrackId((prev) => prev ?? loaded[0].id);
      }
    });
    return () => {
      mounted = false;
      if (activeObjectUrlRef.current) {
        URL.revokeObjectURL(activeObjectUrlRef.current);
        activeObjectUrlRef.current = null;
      }
    };
  }, []);

  // Load selected track blob into HTML5 <audio>
  const loadTrackSource = useCallback(async (trackId: string, autoPlay: boolean) => {
    const audio = audioRef.current;
    if (!audio) return;

    setErrorMsg(null);
    const blob = await getAudioTrackBlob(trackId);
    if (!blob) {
      setErrorMsg('Audio file could not be loaded from local storage.');
      setIsPlaying(false);
      return;
    }

    if (activeObjectUrlRef.current) {
      URL.revokeObjectURL(activeObjectUrlRef.current);
    }

    const objectUrl = URL.createObjectURL(blob);
    activeObjectUrlRef.current = objectUrl;

    audio.src = objectUrl;
    audio.load();
    setCurrentTime(0);

    if (autoPlay) {
      try {
        await audio.play();
        setIsPlaying(true);
      } catch {
        setIsPlaying(false);
      }
    }
  }, []);

  const playTrackById = useCallback(
    async (trackId: string) => {
      setCurrentTrackId(trackId);
      await loadTrackSource(trackId, true);
    },
    [loadTrackSource]
  );

  const handleTogglePlay = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (tracks.length === 0) {
      fileInputRef.current?.click();
      return;
    }

    const targetId = currentTrackId ?? tracks[0].id;
    if (!currentTrackId) {
      setCurrentTrackId(targetId);
    }

    if (!audio.src) {
      await loadTrackSource(targetId, true);
      return;
    }

    if (audio.paused) {
      try {
        await audio.play();
        setIsPlaying(true);
      } catch {
        setErrorMsg('Tap play again to resume audio playback.');
      }
    } else {
      audio.pause();
      setIsPlaying(false);
    }
  }, [tracks, currentTrackId, loadTrackSource]);

  const handleNext = useCallback(
    async (fromAutoEnd = false) => {
      if (tracks.length === 0) return;

      if (fromAutoEnd && loopMode === 'one' && audioRef.current) {
        audioRef.current.currentTime = 0;
        try {
          await audioRef.current.play();
          setIsPlaying(true);
        } catch {
          setIsPlaying(false);
        }
        return;
      }

      if (shuffle && tracks.length > 1) {
        const candidates = tracks.filter((t) => t.id !== currentTrackId);
        const nextTrack = candidates[Math.floor(Math.random() * candidates.length)];
        await playTrackById(nextTrack.id);
        return;
      }

      const nextIndex = currentIndex + 1;
      if (nextIndex < tracks.length) {
        await playTrackById(tracks[nextIndex].id);
      } else if (loopMode === 'all' || !fromAutoEnd) {
        await playTrackById(tracks[0].id);
      } else {
        setIsPlaying(false);
      }
    },
    [tracks, currentIndex, currentTrackId, shuffle, loopMode, playTrackById]
  );

  const handlePrev = useCallback(async () => {
    const audio = audioRef.current;
    if (tracks.length === 0) return;

    if (audio && audio.currentTime > 4) {
      audio.currentTime = 0;
      setCurrentTime(0);
      return;
    }

    const prevIndex = currentIndex > 0 ? currentIndex - 1 : tracks.length - 1;
    await playTrackById(tracks[prevIndex].id);
  }, [tracks, currentIndex, playTrackById]);

  // Sync Media Session API for lock-screen, notification shade, and background Samsung Notes playback
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    const ms = navigator.mediaSession;

    if (currentTrack && typeof MediaMetadata !== 'undefined') {
      ms.metadata = new MediaMetadata({
        title: currentTrack.title,
        artist: currentTrack.artist,
        album: 'Folio & Hearth · Offline Reading Mix',
        artwork: [
          { src: './pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: './pwa-512x512.png', sizes: '512x512', type: 'image/png' },
        ],
      });
    }

    ms.playbackState = isPlaying ? 'playing' : 'paused';

    const safeSetHandler = (
      action: MediaSessionAction,
      handler: MediaSessionActionHandler | null
    ) => {
      try {
        ms.setActionHandler(action, handler);
      } catch {
        // Browser may not support a specific action
      }
    };

    safeSetHandler('play', () => {
      void handleTogglePlay();
    });
    safeSetHandler('pause', () => {
      audioRef.current?.pause();
      setIsPlaying(false);
    });
    safeSetHandler('previoustrack', () => {
      void handlePrev();
    });
    safeSetHandler('nexttrack', () => {
      void handleNext(false);
    });
    safeSetHandler('seekbackward', (details) => {
      const audio = audioRef.current;
      if (!audio) return;
      audio.currentTime = Math.max(0, audio.currentTime - (details.seekOffset ?? 10));
      setCurrentTime(audio.currentTime);
    });
    safeSetHandler('seekforward', (details) => {
      const audio = audioRef.current;
      if (!audio) return;
      const limit = Number.isFinite(audio.duration) ? audio.duration : audio.currentTime + 10;
      audio.currentTime = Math.min(limit, audio.currentTime + (details.seekOffset ?? 10));
      setCurrentTime(audio.currentTime);
    });
    safeSetHandler('seekto', (details) => {
      const audio = audioRef.current;
      if (!audio || typeof details.seekTime !== 'number') return;
      audio.currentTime = details.seekTime;
      setCurrentTime(details.seekTime);
    });
  }, [currentTrack, isPlaying, handleTogglePlay, handlePrev, handleNext]);

  // Keep Media Session position state synchronized
  useEffect(() => {
    if (
      typeof navigator === 'undefined' ||
      !('mediaSession' in navigator) ||
      typeof navigator.mediaSession.setPositionState !== 'function'
    ) {
      return;
    }
    if (!Number.isFinite(duration) || duration <= 0) return;
    try {
      navigator.mediaSession.setPositionState({
        duration,
        playbackRate: 1,
        position: Math.min(currentTime, duration),
      });
    } catch {
      // Ignore transient range mismatches
    }
  }, [currentTime, duration]);

  const handleUploadFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setIsUploading(true);
    setErrorMsg(null);
    try {
      const added = await saveAudioFiles(files);
      if (added.length === 0) {
        setErrorMsg('Please select .mp3 or supported audio files.');
      } else {
        soundEngine.playWoodTap(1.1);
        setTracks((prev) => [...prev, ...added]);
        if (!currentTrackId) {
          setCurrentTrackId(added[0].id);
          await loadTrackSource(added[0].id, false);
        }
      }
    } catch {
      setErrorMsg('Could not save audio files to offline storage.');
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleRemoveTrack = async (trackId: string) => {
    soundEngine.playWoodTap(0.9);
    await deleteAudioTrack(trackId);
    const remaining = tracks.filter((t) => t.id !== trackId);
    setTracks(remaining);

    if (currentTrackId === trackId) {
      const audio = audioRef.current;
      if (audio) {
        audio.pause();
        audio.removeAttribute('src');
        audio.load();
      }
      setIsPlaying(false);
      setCurrentTime(0);
      setDuration(0);
      if (remaining.length > 0) {
        setCurrentTrackId(remaining[0].id);
      } else {
        setCurrentTrackId(null);
      }
    }
  };

  const handleSeek = (value: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = value;
    setCurrentTime(value);
  };

  const cycleLoopMode = () => {
    soundEngine.playWoodTap(1.04);
    setLoopMode((prev) => (prev === 'off' ? 'all' : prev === 'all' ? 'one' : 'off'));
  };

  const progressPercent = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <>
      {/* Hidden Persistent HTML5 Audio Element for Background Playback */}
      <audio
        ref={audioRef}
        preload="metadata"
        playsInline
        onTimeUpdate={() => {
          if (audioRef.current) {
            setCurrentTime(audioRef.current.currentTime);
          }
        }}
        onLoadedMetadata={() => {
          if (audioRef.current && Number.isFinite(audioRef.current.duration)) {
            setDuration(audioRef.current.duration);
          }
        }}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onEnded={() => {
          void handleNext(true);
        }}
      />

      {/* Hidden Multi-File MP3 Picker */}
      <input
        ref={fileInputRef}
        type="file"
        accept="audio/mpeg,audio/mp3,audio/*,.mp3,.m4a,.wav,.ogg"
        multiple
        onChange={handleUploadFiles}
        className="hidden"
        id="offline-mp3-picker"
      />

      {/* Expandable Spotify-Style Playlist Drawer */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Offline MP3 Reading Playlist"
          onClick={() => setDrawerOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl rounded-t-3xl border border-[var(--border-strong)] bg-[var(--bg-card)] shadow-[0_-16px_48px_rgba(3,5,18,0.92)] max-h-[84dvh] flex flex-col overflow-hidden"
          >
            {/* Drag Handle */}
            <div className="flex justify-center pt-3 pb-1">
              <span className="h-1.5 w-12 rounded-full bg-[var(--border-strong)]" />
            </div>

            {/* Drawer Header */}
            <div className="flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] px-5 py-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <Disc3
                  className={`h-5 w-5 shrink-0 text-[var(--accent-primary)] ${
                    isPlaying ? 'animate-spin' : ''
                  }`}
                  style={isPlaying ? { animationDuration: '5s' } : undefined}
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <h2 className="truncate text-base font-extrabold text-[var(--text-primary)]">
                    Reading Soundtrack · Offline MP3s
                  </h2>
                  <p className="text-xs text-[var(--text-muted)]">
                    {tracks.length} {tracks.length === 1 ? 'track' : 'tracks'} stored locally · Background playback enabled
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUploading}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3.5 py-1.5 text-xs font-bold text-[var(--accent-primary-contrast)] hover:bg-[var(--accent-primary-hover)] whitespace-nowrap"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{isUploading ? 'Loading…' : 'Add MP3s'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  aria-label="Close playlist drawer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Now Playing Full Controls inside Drawer */}
            <div className="border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 px-5 py-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <NeonSoundwave active={isPlaying} bars={5} />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-[var(--text-primary)]">
                      {currentTrack ? currentTrack.title : 'No track loaded yet'}
                    </p>
                    <p className="truncate text-xs text-[var(--text-secondary)]">
                      {currentTrack
                        ? currentTrack.artist
                        : 'Add .mp3 files from your tablet storage to listen while reading'}
                    </p>
                  </div>
                </div>
                <span className="font-mono text-xs tabular-nums text-[var(--accent-cyan)] shrink-0">
                  {formatTrackTime(currentTime)} /{' '}
                  {formatTrackTime(duration || currentTrack?.duration || 0)}
                </span>
              </div>

              {/* Interactive Progress Scrubber */}
              <div className="mt-3">
                <label htmlFor="drawer-track-scrubber" className="sr-only">
                  Track playback position
                </label>
                <input
                  id="drawer-track-scrubber"
                  type="range"
                  min={0}
                  max={Math.max(1, duration || currentTrack?.duration || 1)}
                  step={0.5}
                  value={Math.min(currentTime, Math.max(1, duration || currentTrack?.duration || 1))}
                  onChange={(e) => handleSeek(Number(e.target.value))}
                  disabled={!currentTrack}
                  className="h-2 w-full cursor-pointer accent-[#FF5A79]"
                />
              </div>

              {/* Transport Controls */}
              <div className="mt-3 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playWoodTap(1.04);
                    setShuffle((v) => !v);
                  }}
                  aria-pressed={shuffle}
                  aria-label="Toggle shuffle"
                  className={`flex min-h-[42px] min-w-[42px] items-center justify-center rounded-xl border transition-colors ${
                    shuffle
                      ? 'border-[var(--accent-cyan)] bg-[var(--accent-cyan-soft)] text-[var(--accent-cyan)]'
                      : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Shuffle className="h-4 w-4" />
                </button>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => void handlePrev()}
                    disabled={tracks.length === 0}
                    aria-label="Previous track"
                    className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-primary)] hover:border-[var(--accent-violet)] disabled:opacity-40"
                  >
                    <SkipBack className="h-4 w-4 fill-current" />
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleTogglePlay()}
                    aria-label={isPlaying ? 'Pause music' : 'Play music'}
                    className="flex min-h-[48px] min-w-[56px] items-center justify-center rounded-2xl bg-[var(--accent-primary)] text-[var(--accent-primary-contrast)] neon-coral-glow transition-transform hover:bg-[var(--accent-primary-hover)] active:scale-95"
                  >
                    {isPlaying ? (
                      <Pause className="h-5 w-5 fill-current" />
                    ) : (
                      <Play className="h-5 w-5 fill-current" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleNext(false)}
                    disabled={tracks.length === 0}
                    aria-label="Next track"
                    className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-primary)] hover:border-[var(--accent-violet)] disabled:opacity-40"
                  >
                    <SkipForward className="h-4 w-4 fill-current" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={cycleLoopMode}
                  aria-label={`Loop mode: ${loopMode}`}
                  title={`Loop: ${loopMode}`}
                  className={`flex min-h-[42px] min-w-[42px] items-center justify-center rounded-xl border transition-colors ${
                    loopMode !== 'off'
                      ? 'border-[var(--accent-violet)] bg-[var(--accent-violet-soft)] text-[var(--accent-violet)]'
                      : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {loopMode === 'one' ? (
                    <Repeat1 className="h-4 w-4" />
                  ) : (
                    <Repeat className="h-4 w-4" />
                  )}
                </button>
              </div>

              {errorMsg && (
                <p className="mt-2 text-xs text-[var(--accent-primary)]">{errorMsg}</p>
              )}
            </div>

            {/* Scrollable Saved Playlist */}
            <div className="flex-1 overflow-y-auto px-4 py-3 pb-8">
              {tracks.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-canvas)]/50 px-5 py-10 text-center">
                  <ListMusic
                    className="mx-auto h-7 w-7 text-[var(--accent-violet)]"
                    aria-hidden="true"
                  />
                  <p className="mt-3 text-sm font-bold text-[var(--text-primary)]">
                    Your offline MP3 playlist is empty
                  </p>
                  <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-[var(--text-secondary)]">
                    Load ambient piano, lo-fi beats, or instrumental MP3s from your tablet. They save locally via IndexedDB and play in the background alongside Samsung Notes.
                  </p>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-xs font-bold text-[var(--accent-primary-contrast)] hover:bg-[var(--accent-primary-hover)]"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    <span>Load MP3 Files from Device</span>
                  </button>
                </div>
              ) : (
                <ul className="divide-y divide-[var(--border-subtle)]">
                  {tracks.map((track, idx) => {
                    const active = track.id === currentTrackId;
                    return (
                      <li
                        key={track.id}
                        className={`flex items-center justify-between gap-3 py-2.5 px-2 rounded-xl transition-colors ${
                          active ? 'bg-[var(--accent-primary-soft)]' : 'hover:bg-[var(--bg-elevated)]/60'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => void playTrackById(track.id)}
                          className="flex min-w-0 flex-1 items-center gap-3 text-left"
                        >
                          <span
                            className={`w-6 text-center font-mono text-xs font-bold tabular-nums ${
                              active ? 'text-[var(--accent-primary)]' : 'text-[var(--text-muted)]'
                            }`}
                          >
                            {active && isPlaying ? '▶' : idx + 1}
                          </span>
                          <div className="min-w-0 flex-1">
                            <p
                              className={`truncate text-sm font-semibold ${
                                active ? 'text-[var(--accent-primary)]' : 'text-[var(--text-primary)]'
                              }`}
                            >
                              {track.title}
                            </p>
                            <p className="truncate text-xs text-[var(--text-muted)]">
                              {track.artist}
                            </p>
                          </div>
                          <span className="font-mono text-xs tabular-nums text-[var(--text-secondary)] shrink-0">
                            {track.duration > 0 ? formatTrackTime(track.duration) : 'MP3'}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => void handleRemoveTrack(track.id)}
                          aria-label={`Remove ${track.title}`}
                          className="flex min-h-[38px] min-w-[38px] shrink-0 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-canvas)] hover:text-[var(--accent-primary)]"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Persistent Spotify-Style Mini Music Player Bar */}
      <aside
        aria-label="Offline MP3 music player bar"
        className="fixed right-0 bottom-16 left-0 z-30 border-t border-[var(--border-subtle)] bg-[#111529]/95 backdrop-blur-md md:bottom-0"
      >
        {/* Top Glowing Progress Hairline */}
        <div className="h-[2.5px] w-full bg-[var(--bg-canvas)]">
          <div
            className="h-full transition-[width] duration-200"
            style={{
              width: `${progressPercent}%`,
              background: 'linear-gradient(90deg, #8B5CF6 0%, #38BDF8 55%, #FF5A79 100%)',
            }}
          />
        </div>

        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-2 px-3 sm:px-6">
          {/* Left: Track Info + Expand Drawer Trigger */}
          <button
            type="button"
            onClick={() => {
              soundEngine.playWoodTap(1.04);
              setDrawerOpen(true);
            }}
            className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
          >
            <span
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${
                isPlaying
                  ? 'border-[var(--accent-primary)]/60 bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--accent-violet)]'
              }`}
            >
              <Disc3
                className={`h-4 w-4 ${isPlaying ? 'animate-spin' : ''}`}
                style={isPlaying ? { animationDuration: '5s' } : undefined}
                aria-hidden="true"
              />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <p className="truncate text-xs font-bold text-[var(--text-primary)] sm:text-sm">
                  {currentTrack ? currentTrack.title : 'Offline Reading Music'}
                </p>
                {currentTrack && <NeonSoundwave active={isPlaying} bars={4} compact />}
              </div>
              <p className="truncate text-[11px] text-[var(--text-muted)]">
                {currentTrack
                  ? `${currentTrack.artist} · ${formatTrackTime(currentTime)} / ${formatTrackTime(
                      duration || currentTrack.duration
                    )}`
                  : 'Tap to load .mp3 tracks for background play'}
              </p>
            </div>
          </button>

          {/* Right: Compact Spotify-Style Transport Controls */}
          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            {tracks.length === 0 ? (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--accent-violet-soft)] px-3 py-1.5 text-xs font-bold text-[var(--text-primary)] hover:border-[var(--accent-primary)] whitespace-nowrap"
              >
                <Plus className="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
                <span>Add MP3s</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playWoodTap(1.04);
                    setShuffle((v) => !v);
                  }}
                  aria-label="Toggle shuffle"
                  aria-pressed={shuffle}
                  className={`hidden min-h-[38px] min-w-[38px] items-center justify-center rounded-xl transition-colors sm:flex ${
                    shuffle
                      ? 'text-[var(--accent-cyan)] bg-[var(--accent-cyan-soft)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Shuffle className="h-3.5 w-3.5" />
                </button>

                <button
                  type="button"
                  onClick={() => void handlePrev()}
                  aria-label="Previous track"
                  className="flex min-h-[40px] min-w-[38px] items-center justify-center rounded-xl text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                >
                  <SkipBack className="h-4 w-4 fill-current" />
                </button>

                <button
                  type="button"
                  onClick={() => void handleTogglePlay()}
                  aria-label={isPlaying ? 'Pause' : 'Play'}
                  className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl bg-[var(--accent-primary)] text-[var(--accent-primary-contrast)] neon-coral-glow transition-transform hover:bg-[var(--accent-primary-hover)] active:scale-95"
                >
                  {isPlaying ? (
                    <Pause className="h-4 w-4 fill-current" />
                  ) : (
                    <Play className="h-4 w-4 fill-current" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => void handleNext(false)}
                  aria-label="Next track"
                  className="flex min-h-[40px] min-w-[38px] items-center justify-center rounded-xl text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                >
                  <SkipForward className="h-4 w-4 fill-current" />
                </button>

                <button
                  type="button"
                  onClick={cycleLoopMode}
                  aria-label={`Loop mode: ${loopMode}`}
                  className={`hidden min-h-[38px] min-w-[38px] items-center justify-center rounded-xl transition-colors sm:flex ${
                    loopMode !== 'off'
                      ? 'text-[var(--accent-violet)] bg-[var(--accent-violet-soft)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {loopMode === 'one' ? (
                    <Repeat1 className="h-3.5 w-3.5" />
                  ) : (
                    <Repeat className="h-3.5 w-3.5" />
                  )}
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => {
                soundEngine.playWoodTap(1.04);
                setDrawerOpen(true);
              }}
              aria-label="Open playlist drawer"
              className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 text-xs font-semibold text-[var(--text-secondary)] hover:border-[var(--accent-violet)] hover:text-[var(--text-primary)]"
            >
              <ListMusic className="h-4 w-4 text-[var(--accent-cyan)]" aria-hidden="true" />
              <span className="hidden font-mono tabular-nums sm:inline">{tracks.length}</span>
              <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
};
