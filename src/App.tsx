import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent, type MouseEvent } from 'react';
import { Pause, Play, RotateCcw, Upload, Volume2, VolumeX, X } from 'lucide-react';
import { christmasMusic } from './audio/christmasMusic';
import { FloatingPhotoStage, type PhotoItem } from './components/FloatingPhotoStage';
import { HorizontalWishes } from './components/HorizontalWishes';
import { SnowCanvas } from './components/SnowCanvas';

// ============================================================================
// FIXED PRELOADED PHOTO PATHS (placed inside public/images/)
// Easily add or remove image paths here (e.g. '/images/1.jpg', '/images/2.jpg').
// Every path in public/images/ stays permanently available on Vite & Vercel.
// ============================================================================
export const FIXED_PHOTO_URLS: string[] = [
  '/images/photo1.jpg',
  '/images/photo2.jpg',
  '/images/photo3.jpg',
  '/images/photo4.jpg',
  '/images/photo5.jpg',
];

const SHOW_DURATION_SEC = 60;

interface ShowAct {
  id: string;
  startSec: number;
  endSec: number;
  label: string;
  headline: string;
  subline: string;
}

const SHOW_ACTS: ShowAct[] = [
  {
    id: 'act-1',
    startSec: 0,
    endSec: 12,
    label: 'Act I · Winter Arrival',
    headline: 'Season’s Greetings, Class 12A8',
    subline:
      'A quiet sixty-second winter reel celebrating every desk, late evening, and shared laugh from our final year together.',
  },
  {
    id: 'act-2',
    startSec: 12,
    endSec: 28,
    label: 'Act II · Shared Memories',
    headline: 'Captured in Warm December Light',
    subline:
      'From garland-lined chalkboards to cold courtyard sparklers—every photograph holds a piece of our story.',
  },
  {
    id: 'act-3',
    startSec: 28,
    endSec: 45,
    label: 'Act III · Golden Wishes',
    headline: 'Gratitude for Every Friend in 12A8',
    subline:
      'May this winter bring calm rest, steady courage for the exams ahead, and moments worth keeping forever.',
  },
  {
    id: 'act-4',
    startSec: 45,
    endSec: 60,
    label: 'Act IV · Christmas Finale',
    headline: 'Merry Christmas & A Bright New Year',
    subline:
      'Wherever next year carries us, Class 12A8 will always share this winter night.',
  },
];

function normalizePublicImageUrl(rawPath: string): string {
  const trimmed = rawPath.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://') || trimmed.startsWith('blob:') || trimmed.startsWith('data:')) {
    return trimmed;
  }
  const withoutDot = trimmed.replace(/^\.\//, '');
  return withoutDot.startsWith('/') ? withoutDot : `/${withoutDot}`;
}

function derivePhotoLabel(url: string, index: number, customName?: string): string {
  if (customName) {
    return customName.replace(/\.[^/.]+$/, '').replace(/[-_]+/g, ' ');
  }
  const cleanName = url.split('/').pop()?.split('?')[0] ?? '';
  const base = cleanName.replace(/\.[^/.]+$/, '').replace(/[-_]+/g, ' ');
  return base ? `12A8 · ${base}` : `12A8 Memory ${index + 1}`;
}

function formatClock(seconds: number): string {
  const clamped = Math.max(0, Math.min(SHOW_DURATION_SEC, Math.floor(seconds)));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function App() {
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [audioUnlocked, setAudioUnlocked] = useState(false);

  const [validFixedUrls, setValidFixedUrls] = useState<string[]>([]);
  const [failedUrls, setFailedUrls] = useState<Set<string>>(() => new Set());
  const [temporaryPhotos, setTemporaryPhotos] = useState<PhotoItem[]>([]);
  const [inspectedPhoto, setInspectedPhoto] = useState<PhotoItem | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const tempUrlsRef = useRef<string[]>([]);
  const lastFrameRef = useRef<number | null>(null);

  const isFinished = elapsedSeconds >= SHOW_DURATION_SEC;

  // Preload FIXED_PHOTO_URLS reliably and skip any missing/broken image silently
  useEffect(() => {
    let isCancelled = false;
    const normalizedUrls = Array.from(
      new Set(FIXED_PHOTO_URLS.map(normalizePublicImageUrl).filter(Boolean))
    );

    if (normalizedUrls.length === 0) {
      setValidFixedUrls([]);
      return;
    }

    const loadedOrder = new Map<string, boolean>();

    normalizedUrls.forEach((url) => {
      const img = new Image();
      img.referrerPolicy = 'no-referrer';

      img.onload = () => {
        if (isCancelled) return;
        loadedOrder.set(url, true);
        setValidFixedUrls(normalizedUrls.filter((candidate) => loadedOrder.get(candidate) === true));
      };

      img.onerror = () => {
        if (isCancelled) return;
        // Skip broken/missing path gracefully without breaking animation or logging errors
        setFailedUrls((prev) => {
          if (prev.has(url)) return prev;
          const next = new Set(prev);
          next.add(url);
          return next;
        });
      };

      img.src = url;
    });

    return () => {
      isCancelled = true;
    };
  }, []);

  // Revoke temporary local preview blob URLs on unmount
  useEffect(() => {
    return () => {
      tempUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  // 60-second requestAnimationFrame timeline loop
  useEffect(() => {
    if (isPaused || isFinished) {
      lastFrameRef.current = null;
      return;
    }

    let rafId = 0;
    const tick = (timestamp: number) => {
      if (lastFrameRef.current === null) {
        lastFrameRef.current = timestamp;
      }
      const deltaSec = (timestamp - lastFrameRef.current) / 1000;
      lastFrameRef.current = timestamp;

      setElapsedSeconds((prev) => {
        const next = prev + deltaSec;
        if (next >= SHOW_DURATION_SEC) {
          christmasMusic.pause();
          return SHOW_DURATION_SEC;
        }
        return next;
      });

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [isPaused, isFinished]);

  const handleImageError = useCallback((src: string) => {
    setFailedUrls((prev) => {
      if (prev.has(src)) return prev;
      const next = new Set(prev);
      next.add(src);
      return next;
    });
  }, []);

  // Combine valid preloaded FIXED_PHOTO_URLS + optional local preview uploads
  const activePhotos: PhotoItem[] = useMemo(() => {
    const fixedItems: PhotoItem[] = validFixedUrls
      .filter((url) => !failedUrls.has(url))
      .map((url, index) => ({
        id: `fixed-${url}`,
        src: url,
        label: derivePhotoLabel(url, index),
        isTemporary: false,
      }));

    const uploadItems = temporaryPhotos.filter((item) => !failedUrls.has(item.src));
    return [...fixedItems, ...uploadItems];
  }, [validFixedUrls, failedUrls, temporaryPhotos]);

  const currentAct = useMemo(() => {
    return (
      SHOW_ACTS.find(
        (act) => elapsedSeconds >= act.startSec && elapsedSeconds < act.endSec
      ) ?? SHOW_ACTS[SHOW_ACTS.length - 1]
    );
  }, [elapsedSeconds]);

  const ensureAudioStarted = useCallback(async () => {
    if (!audioUnlocked) {
      const started = await christmasMusic.start();
      if (started) {
        setAudioUnlocked(true);
        christmasMusic.setMuted(isMuted);
      }
    }
  }, [audioUnlocked, isMuted]);

  const handleTogglePlayPause = useCallback(async () => {
    if (isFinished) {
      setElapsedSeconds(0);
      setIsPaused(false);
      christmasMusic.setMuted(isMuted);
      christmasMusic.restart();
      setAudioUnlocked(true);
      return;
    }

    if (isPaused) {
      setIsPaused(false);
      await christmasMusic.resume();
      setAudioUnlocked(true);
      christmasMusic.setMuted(isMuted);
    } else {
      setIsPaused(true);
      christmasMusic.pause();
    }
  }, [isFinished, isPaused, isMuted]);

  const handleReplay = useCallback(async () => {
    setInspectedPhoto(null);
    setElapsedSeconds(0);
    setIsPaused(false);
    christmasMusic.setMuted(isMuted);
    christmasMusic.restart();
    setAudioUnlocked(true);
  }, [isMuted]);

  const handleToggleMute = useCallback(async () => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    if (!audioUnlocked && !nextMuted && !isPaused && !isFinished) {
      await christmasMusic.start();
      setAudioUnlocked(true);
    }
    christmasMusic.setMuted(nextMuted);
  }, [isMuted, audioUnlocked, isPaused, isFinished]);

  const handleStageTap = useCallback(() => {
    if (inspectedPhoto) {
      setInspectedPhoto(null);
      return;
    }
    void ensureAudioStarted();
    void handleTogglePlayPause();
  }, [inspectedPhoto, ensureAudioStarted, handleTogglePlayPause]);

  const handleSelectPhoto = useCallback((photo: PhotoItem) => {
    setIsPaused(true);
    christmasMusic.pause();
    setInspectedPhoto(photo);
  }, []);

  const handleFileUpload = useCallback((event: ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    const added: PhotoItem[] = [];
    Array.from(files).forEach((file, idx) => {
      if (!file.type.startsWith('image/')) return;
      const objectUrl = URL.createObjectURL(file);
      tempUrlsRef.current.push(objectUrl);
      added.push({
        id: `temp-${Date.now()}-${idx}-${file.name}`,
        src: objectUrl,
        label: derivePhotoLabel(objectUrl, idx, file.name),
        isTemporary: true,
      });
    });

    if (added.length > 0) {
      setTemporaryPhotos((prev) => [...prev, ...added]);
    }
    event.target.value = '';
  }, []);

  const handleClearTemporary = useCallback(() => {
    tempUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    tempUrlsRef.current = [];
    setTemporaryPhotos([]);
  }, []);

  const handleTimelineSeek = useCallback(
    (event: MouseEvent<HTMLDivElement>) => {
      event.stopPropagation();
      const rect = event.currentTarget.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
      const targetSec = ratio * SHOW_DURATION_SEC;
      setElapsedSeconds(targetSec);
      if (targetSec < SHOW_DURATION_SEC && !isPaused) {
        void ensureAudioStarted();
      }
    },
    [isPaused, ensureAudioStarted]
  );

  // Keyboard accessibility: Space (pause/play), R (replay), M (mute), Esc (close modal)
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && inspectedPhoto) {
        setInspectedPhoto(null);
        return;
      }
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (event.code === 'Space') {
        event.preventDefault();
        void handleTogglePlayPause();
      } else if (event.key.toLowerCase() === 'r') {
        void handleReplay();
      } else if (event.key.toLowerCase() === 'm') {
        void handleToggleMute();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [inspectedPhoto, handleTogglePlayPause, handleReplay, handleToggleMute]);

  const progressPercent = Math.min(100, (elapsedSeconds / SHOW_DURATION_SEC) * 100);

  return (
    <div
      onClick={handleStageTap}
      className="relative flex h-dvh w-screen cursor-pointer flex-col justify-between overflow-hidden bg-[#070B12] text-[#F6F2EA] select-none"
    >
      {/* Subtle atmospheric winter night backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(228,179,99,0.12)_0%,_rgba(16,25,40,0.65)_48%,_#070B12_100%)]"
      />

      {/* Falling Snow Layer */}
      <SnowCanvas isPaused={isPaused || isFinished} />

      {/* Slow Horizontal Text Rows */}
      <HorizontalWishes isPaused={isPaused || isFinished} elapsedSeconds={elapsedSeconds} />

      {/* Larger Floating Photo Frames (Fixed Public Images + Optional Local Previews) */}
      <FloatingPhotoStage
        photos={activePhotos}
        elapsedSeconds={elapsedSeconds}
        showDuration={SHOW_DURATION_SEC}
        onImageError={handleImageError}
        onSelectPhoto={handleSelectPhoto}
      />

      {/* Top Navigation / Bar (3 clean zones, zero pills) */}
      <header
        onClick={(e) => e.stopPropagation()}
        className="relative z-30 flex cursor-default items-center justify-between gap-4 border-b border-white/[0.08] bg-[#070B12]/70 px-5 py-3.5 backdrop-blur-md md:gap-8 md:px-8"
      >
        {/* Zone 1: Brand Wordmark */}
        <span className="font-serif text-xl font-semibold tracking-tight text-[#F6F2EA] whitespace-nowrap shrink-0 md:text-2xl">
          Class 12A8
        </span>

        {/* Zone 2: Unboxed Editorial Act Title */}
        <div className="hidden min-w-0 items-center gap-3 text-xs tracking-wide text-[#F6F2EA]/70 md:flex">
          <span className="truncate">{currentAct.label}</span>
          <span aria-hidden="true" className="text-[#E4B363]/70">
            ·
          </span>
          <span className="whitespace-nowrap shrink-0 font-mono tabular-nums text-[#F6F2EA]/60">
            {activePhotos.length} {activePhotos.length === 1 ? 'photo' : 'photos'}
          </span>
        </div>

        {/* Zone 3: Optional Local File Upload Preview Control */}
        <div className="flex items-center gap-2 shrink-0">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            onChange={handleFileUpload}
            className="hidden"
          />
          {temporaryPhotos.length > 0 && (
            <button
              type="button"
              onClick={handleClearTemporary}
              className="min-h-[40px] cursor-pointer rounded-lg border border-white/15 px-3 py-2 text-xs font-medium text-[#F6F2EA]/80 transition-colors hover:border-white/30 hover:text-[#F6F2EA] whitespace-nowrap shrink-0"
            >
              Clear Previews
            </button>
          )}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex min-h-[40px] cursor-pointer items-center gap-2 rounded-lg border border-[#E4B363]/40 bg-[#E4B363]/12 px-3.5 py-2 text-xs font-medium text-[#F6F2EA] transition-colors hover:bg-[#E4B363]/22 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E4B363] whitespace-nowrap shrink-0"
          >
            <Upload className="h-3.5 w-3.5 text-[#E4B363]" />
            <span>Add Preview Photos</span>
          </button>
        </div>
      </header>

      {/* Centerpiece Editorial Greeting Overlay */}
      <main className="pointer-events-none relative z-[25] flex flex-1 items-center justify-center px-6">
        <div className="max-w-2xl rounded-2xl border border-white/[0.08] bg-[#070B12]/62 px-7 py-8 text-center shadow-[0_30px_80px_rgba(0,0,0,0.65)] backdrop-blur-md md:px-12 md:py-10">
          <p className="text-xs font-medium tracking-[0.2em] text-[#E4B363] uppercase">
            {currentAct.label}
          </p>
          <h1 className="mt-3 font-serif text-3xl font-semibold leading-tight tracking-tight text-[#F6F2EA] text-balance sm:text-5xl">
            {currentAct.headline}
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-[#F6F2EA]/80 sm:text-base">
            {currentAct.subline}
          </p>

          {/* Subtle contextual state cue */}
          <div className="mt-6 flex items-center justify-center gap-3 text-xs text-[#F6F2EA]/60">
            {isFinished ? (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  void handleReplay();
                }}
                className="pointer-events-auto inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg bg-[#E4B363] px-5 py-2.5 text-sm font-semibold text-[#070B12] transition-colors hover:bg-[#ecc27b] whitespace-nowrap shrink-0"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Replay 60s Show</span>
              </button>
            ) : (
              <span>
                {isPaused
                  ? 'Paused — tap anywhere to resume'
                  : audioUnlocked
                    ? 'Tap anywhere to pause · Click any photo to enlarge'
                    : 'Tap anywhere to pause or enable festive music'}
              </span>
            )}
          </div>
        </div>
      </main>

      {/* Bottom 60-Second Timeline & Playback Controls */}
      <footer
        onClick={(e) => e.stopPropagation()}
        className="relative z-30 cursor-default border-t border-white/[0.08] bg-[#070B12]/80 px-5 py-3 backdrop-blur-md md:px-8"
      >
        <div className="mx-auto flex max-w-5xl flex-col gap-2.5">
          {/* Interactive Timeline Scrubber */}
          <div
            role="slider"
            tabIndex={0}
            aria-label="60-second greeting timeline"
            aria-valuemin={0}
            aria-valuemax={SHOW_DURATION_SEC}
            aria-valuenow={Math.round(elapsedSeconds)}
            onClick={handleTimelineSeek}
            className="group relative flex h-5 cursor-pointer items-center"
          >
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/12 transition-all group-hover:h-2">
              <div
                className="h-full rounded-full bg-[#E4B363] transition-[width] duration-75"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          {/* Control Bar */}
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void handleTogglePlayPause()}
                aria-label={isPaused || isFinished ? 'Play show' : 'Pause show'}
                className="flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/[0.05] px-3.5 text-xs font-medium text-[#F6F2EA] transition-colors hover:bg-white/[0.12] whitespace-nowrap shrink-0"
              >
                {isPaused || isFinished ? (
                  <>
                    <Play className="h-4 w-4 text-[#E4B363]" />
                    <span>{isFinished ? 'Play Again' : 'Resume'}</span>
                  </>
                ) : (
                  <>
                    <Pause className="h-4 w-4 text-[#E4B363]" />
                    <span>Pause</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => void handleReplay()}
                aria-label="Replay from beginning"
                className="flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/[0.05] px-3.5 text-xs font-medium text-[#F6F2EA]/85 transition-colors hover:bg-white/[0.12] hover:text-[#F6F2EA] whitespace-nowrap shrink-0"
              >
                <RotateCcw className="h-4 w-4" />
                <span className="hidden sm:inline">Replay</span>
              </button>

              <button
                type="button"
                onClick={() => void handleToggleMute()}
                aria-label={isMuted ? 'Unmute background music' : 'Mute background music'}
                className="flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/[0.05] px-3.5 text-xs font-medium text-[#F6F2EA]/85 transition-colors hover:bg-white/[0.12] hover:text-[#F6F2EA] whitespace-nowrap shrink-0"
              >
                {isMuted ? (
                  <VolumeX className="h-4 w-4 text-[#C84B4B]" />
                ) : (
                  <Volume2 className="h-4 w-4 text-[#E4B363]" />
                )}
                <span className="hidden sm:inline">
                  {isMuted ? 'Music Off' : 'Music On'}
                </span>
              </button>
            </div>

            <div className="flex items-center gap-3 font-mono text-xs tabular-nums text-[#F6F2EA]/75">
              <span>{formatClock(elapsedSeconds)}</span>
              <span aria-hidden="true" className="text-white/30">
                /
              </span>
              <span className="text-[#F6F2EA]/50">01:00</span>
            </div>
          </div>
        </div>
      </footer>

      {/* Lightbox Modal for Clicked Photo Frame */}
      {inspectedPhoto && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={inspectedPhoto.label}
          onClick={() => setInspectedPhoto(null)}
          className="fixed inset-0 z-50 flex cursor-default items-center justify-center bg-[#04070C]/88 p-6 backdrop-blur-md"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-3xl rounded-2xl border border-white/15 bg-[#101722] p-4 shadow-2xl"
          >
            <div className="mb-3 flex items-center justify-between gap-4 px-1">
              <span className="font-serif text-xl font-medium text-[#F6F2EA]">
                {inspectedPhoto.label}
              </span>
              <button
                type="button"
                onClick={() => setInspectedPhoto(null)}
                aria-label="Close photo preview"
                className="flex min-h-[40px] min-w-[40px] cursor-pointer items-center justify-center rounded-lg border border-white/15 text-[#F6F2EA]/80 transition-colors hover:bg-white/10 hover:text-[#F6F2EA]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="overflow-hidden rounded-xl bg-[#070B12]">
              <img
                src={inspectedPhoto.src}
                alt={inspectedPhoto.label}
                referrerPolicy="no-referrer"
                onError={() => {
                  handleImageError(inspectedPhoto.src);
                  setInspectedPhoto(null);
                }}
                className="max-h-[72vh] w-full object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
