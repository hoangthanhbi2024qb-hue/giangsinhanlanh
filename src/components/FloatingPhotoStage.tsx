import { useMemo } from 'react';

export interface PhotoItem {
  id: string;
  src: string;
  label: string;
  isTemporary?: boolean;
}

interface FloatingPhotoStageProps {
  photos: PhotoItem[];
  elapsedSeconds: number;
  showDuration: number;
  onImageError: (src: string) => void;
  onSelectPhoto: (photo: PhotoItem) => void;
}

interface FrameSlot {
  laneY: number; // percentage from top inside safe stage zone
  baseOffset: number; // normalized 0..1 phase offset across loop
  driftSpeed: number; // cycles per 60s show
  tiltDeg: number;
  scale: number;
  bobAmplitude: number;
  bobFreq: number;
}

function buildSlotForIndex(index: number, total: number): FrameSlot {
  const safeTotal = Math.max(total, 1);
  // Distribute across 3 clean horizontal lanes so larger photo frames feel balanced without piling up
  const lanes = [21, 50, 74];
  const laneY = lanes[index % lanes.length] + ((index % 5) - 2) * 2.2;
  const tiltPattern = [-4.5, 3.8, -2.6, 4.2, -3.4, 2.9];
  const scalePattern = [1.02, 0.94, 1.06, 0.97, 1.0];

  return {
    laneY: Math.min(76, Math.max(20, laneY)),
    baseOffset: index / safeTotal,
    driftSpeed: 0.72 + (index % 3) * 0.08,
    tiltDeg: tiltPattern[index % tiltPattern.length],
    scale: scalePattern[index % scalePattern.length],
    bobAmplitude: 12 + (index % 3) * 5,
    bobFreq: 0.35 + (index % 4) * 0.08,
  };
}

export function FloatingPhotoStage({
  photos,
  elapsedSeconds,
  showDuration,
  onImageError,
  onSelectPhoto,
}: FloatingPhotoStageProps) {
  const slots = useMemo(
    () => photos.map((_, idx) => buildSlotForIndex(idx, photos.length)),
    [photos]
  );

  if (photos.length === 0) {
    return null;
  }

  const normalizedTime = elapsedSeconds / Math.max(showDuration, 1);

  return (
    <div className="pointer-events-none fixed inset-0 z-20 overflow-hidden">
      {photos.map((photo, index) => {
        const slot = slots[index];
        // Continuous wrap-around horizontal travel across -24vw .. 108vw
        const progress = (slot.baseOffset + normalizedTime * slot.driftSpeed) % 1;
        const xVw = -22 + progress * 130;
        const bobPx = Math.sin(elapsedSeconds * slot.bobFreq * Math.PI + index * 1.4) * slot.bobAmplitude;
        const dynamicTilt =
          slot.tiltDeg + Math.cos(elapsedSeconds * 0.45 + index) * 1.3;

        // Smooth edge fade when entering left or exiting right
        let edgeOpacity = 1;
        if (progress < 0.08) edgeOpacity = progress / 0.08;
        else if (progress > 0.9) edgeOpacity = (1 - progress) / 0.1;

        return (
          <button
            key={photo.id}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSelectPhoto(photo);
            }}
            aria-label={`Inspect ${photo.label}`}
            style={{
              top: `${slot.laneY}%`,
              left: 0,
              opacity: Math.max(0, Math.min(1, edgeOpacity)),
              transform: `translate3d(${xVw}vw, calc(-50% + ${bobPx.toFixed(1)}px), 0) rotate(${dynamicTilt.toFixed(2)}deg) scale(${slot.scale})`,
            }}
            className="pointer-events-auto group absolute w-[210px] cursor-pointer rounded-xl border border-white/15 bg-[#121926]/90 p-2.5 text-left shadow-[0_24px_60px_-15px_rgba(0,0,0,0.75)] transition-shadow duration-200 hover:z-30 hover:border-[#E4B363]/55 hover:shadow-[0_28px_70px_-12px_rgba(228,179,99,0.22)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E4B363] sm:w-[260px] lg:w-[310px]"
          >
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg bg-[#0A0F18]">
              <img
                src={photo.src}
                alt={photo.label}
                referrerPolicy="no-referrer"
                loading="eager"
                decoding="async"
                onError={() => onImageError(photo.src)}
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
              />
            </div>
            <div className="mt-2.5 flex items-center justify-between gap-2 px-0.5">
              <span className="truncate text-xs font-medium tracking-wide text-[#F6F2EA]/85">
                {photo.label}
              </span>
              <span className="shrink-0 font-mono text-[11px] tabular-nums text-[#E4B363]/80">
                {photo.isTemporary ? 'Preview' : '12A8'}
              </span>
            </div>
          </button>
        );
      })}
    </div>
  );
}
