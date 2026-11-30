interface HorizontalWishesProps {
  isPaused: boolean;
  elapsedSeconds: number;
}

const TOP_ROW_ITEMS = [
  'Merry Christmas, Class 12A8',
  'December Lights & Late-Night Study Sessions',
  'Warmth, Laughter & Final-Year Memories',
  'Here’s to Every Desk, Chalkboard & Shared Smile',
  'Peace & Joy Across Every Winter Mile',
];

const BOTTOM_ROW_ITEMS = [
  'Class of 12A8 · Winter Anthology',
  'May Your Holidays Shine Bright & Calm',
  'Forever Grateful for This Classroom Family',
  'Wishing 12A8 Courage for the Year Ahead',
  'Season’s Greetings from Every Heart in 12A8',
];

export function HorizontalWishes({ isPaused, elapsedSeconds }: HorizontalWishesProps) {
  // Gently heighten wish visibility during Acts II & III, keeping it tasteful and readable
  const showHighlight = elapsedSeconds >= 6 && elapsedSeconds <= 56;

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed inset-x-0 top-0 bottom-0 z-10 flex flex-col justify-between py-20 transition-opacity duration-700 ${
        showHighlight ? 'opacity-100' : 'opacity-45'
      }`}
    >
      {/* Slow Top Horizontal Text Row */}
      <div className="overflow-hidden border-y border-white/[0.06] bg-[#0B111C]/35 py-2.5 backdrop-blur-[2px]">
        <div className={`animate-marquee-left ${isPaused ? 'marquee-paused' : ''}`}>
          {[...TOP_ROW_ITEMS, ...TOP_ROW_ITEMS].map((phrase, idx) => (
            <div key={`top-${idx}`} className="flex shrink-0 items-center">
              <span className="px-6 font-serif text-lg italic tracking-wide text-[#F6F2EA]/65 md:text-xl">
                {phrase}
              </span>
              <span className="text-xs text-[#E4B363]/55">·</span>
            </div>
          ))}
        </div>
      </div>

      {/* Slow Bottom Horizontal Text Row */}
      <div className="mb-14 overflow-hidden border-y border-white/[0.06] bg-[#0B111C]/35 py-2.5 backdrop-blur-[2px]">
        <div className={`animate-marquee-right ${isPaused ? 'marquee-paused' : ''}`}>
          {[...BOTTOM_ROW_ITEMS, ...BOTTOM_ROW_ITEMS].map((phrase, idx) => (
            <div key={`bot-${idx}`} className="flex shrink-0 items-center">
              <span className="px-6 text-xs font-medium tracking-[0.16em] text-[#F6F2EA]/55 uppercase md:text-sm">
                {phrase}
              </span>
              <span className="text-xs text-[#E4B363]/55">·</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
