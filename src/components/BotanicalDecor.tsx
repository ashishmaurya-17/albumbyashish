import React from 'react';

export const WATERCOLOR_CORNER_SRC =
  '/src/assets/images/watercolor_rose_corner_1796701285220.jpg';
export const FLORAL_GOLD_WREATH_SRC =
  '/src/assets/images/floral_gold_wreath_1796701358790.jpg';
export const WATERCOLOR_GARLAND_SRC =
  '/src/assets/images/watercolor_floral_garland_1796701448111.jpg';

export function BotanicalCorner({
  className = '',
  flipX = false,
  flipY = false,
}: {
  className?: string;
  flipX?: boolean;
  flipY?: boolean;
}) {
  const transform = `${flipX ? 'scaleX(-1)' : ''} ${flipY ? 'scaleY(-1)' : ''}`.trim();
  return (
    <svg
      viewBox="0 0 120 120"
      fill="none"
      aria-hidden="true"
      className={className}
      style={transform ? { transform } : undefined}
    >
      <path
        d="M12 106 C20 66, 44 34, 104 14"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinecap="round"
        opacity="0.72"
      />
      <path
        d="M16 106 L16 26 Q16 16 26 16 L106 16"
        stroke="currentColor"
        strokeWidth="0.9"
        opacity="0.4"
      />
      <path
        d="M32 68 C16 62, 12 44, 24 34 C34 44, 36 58, 32 68 Z"
        stroke="currentColor"
        strokeWidth="1"
        fill="currentColor"
        fillOpacity="0.16"
      />
      <path
        d="M52 46 C42 28, 52 14, 68 18 C66 32, 60 40, 52 46 Z"
        stroke="currentColor"
        strokeWidth="1"
        fill="currentColor"
        fillOpacity="0.14"
      />
      <path
        d="M42 64 C56 68, 70 60, 74 48 C60 46, 48 54, 42 64 Z"
        stroke="currentColor"
        strokeWidth="1"
        fill="currentColor"
        fillOpacity="0.14"
      />
      <circle cx="84" cy="24" r="2.8" fill="currentColor" opacity="0.58" />
      <circle cx="24" cy="84" r="2.2" fill="currentColor" opacity="0.48" />
    </svg>
  );
}

export function BotanicalSprigDivider({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 220 26"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M10 13 H78 M142 13 H210"
        stroke="currentColor"
        strokeWidth="1"
        strokeLinecap="round"
        opacity="0.45"
      />
      <path
        d="M84 13 C90 8, 96 7, 102 13 C96 19, 90 18, 84 13 Z"
        stroke="currentColor"
        strokeWidth="1"
        fill="currentColor"
        fillOpacity="0.18"
      />
      <path
        d="M136 13 C130 8, 124 7, 118 13 C124 19, 130 18, 136 13 Z"
        stroke="currentColor"
        strokeWidth="1"
        fill="currentColor"
        fillOpacity="0.18"
      />
      <path
        d="M110 4 C114 9, 117 11, 122 13 C117 15, 114 17, 110 22 C106 17, 103 15, 98 13 C103 11, 106 9, 110 4 Z"
        stroke="currentColor"
        strokeWidth="1.15"
        fill="currentColor"
        fillOpacity="0.24"
      />
      <circle cx="72" cy="13" r="1.6" fill="currentColor" opacity="0.55" />
      <circle cx="148" cy="13" r="1.6" fill="currentColor" opacity="0.55" />
    </svg>
  );
}

export function BotanicalGarland({
  className = '',
  flipY = false,
}: {
  className?: string;
  flipY?: boolean;
}) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none select-none overflow-hidden ${className}`}
    >
      <img
        src={WATERCOLOR_GARLAND_SRC}
        alt=""
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        style={flipY ? { transform: 'scaleY(-1)' } : undefined}
        className="w-full h-full object-contain mix-blend-multiply opacity-95"
      />
    </div>
  );
}

interface PetalSpec {
  left: string;
  size: string;
  delay: string;
  duration: string;
  color: string;
  variant: 'rose' | 'blossom';
  reverse?: boolean;
}

const FLOATING_PETALS: PetalSpec[] = [
  { left: '6%', size: 'w-4 h-4', delay: '0s', duration: '17s', color: 'text-[#E598A8]/65', variant: 'rose' },
  { left: '16%', size: 'w-5 h-5', delay: '4.5s', duration: '21s', color: 'text-[#F1BCC8]/70', variant: 'blossom', reverse: true },
  { left: '28%', size: 'w-4 h-4', delay: '2.1s', duration: '19s', color: 'text-[#DFB678]/55', variant: 'rose' },
  { left: '41%', size: 'w-5 h-5', delay: '7.2s', duration: '18s', color: 'text-[#E7A3B2]/65', variant: 'blossom', reverse: true },
  { left: '54%', size: 'w-4 h-4', delay: '1.2s', duration: '22s', color: 'text-[#F4C9D2]/70', variant: 'rose' },
  { left: '66%', size: 'w-5 h-5', delay: '6.0s', duration: '20s', color: 'text-[#DCAC66]/52', variant: 'blossom', reverse: true },
  { left: '78%', size: 'w-4 h-4', delay: '3.2s', duration: '18s', color: 'text-[#EDB8C3]/65', variant: 'rose' },
  { left: '89%', size: 'w-4 h-4', delay: '8.4s', duration: '21s', color: 'text-[#DF94A5]/60', variant: 'blossom', reverse: true },
  { left: '95%', size: 'w-3.5 h-3.5', delay: '5.1s', duration: '19s', color: 'text-[#E598A8]/60', variant: 'rose' },
];

/**
 * Rich watercolor floral bouquets, cascading garden arches, and GPU-composited
 * drifting rose & blossom petals with zero React re-renders during scroll/hover.
 */
export const AmbientBotanicalCanvas = React.memo(function AmbientBotanicalCanvas({
  petalsPaused = false,
}: {
  petalsPaused?: boolean;
}) {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none overflow-hidden z-0"
      style={{ contain: 'strict' }}
    >
      {/* Sunlit Royal Ivory & Blush Watercolor Washes (Zero-blur pure radial gradients for 60fps) */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 12% 10%, rgba(248, 222, 228, 0.58) 0%, transparent 44%), radial-gradient(circle at 88% 36%, rgba(247, 231, 206, 0.52) 0%, transparent 42%), radial-gradient(circle at 28% 92%, rgba(247, 225, 230, 0.5) 0%, transparent 45%)',
        }}
      />

      {/* Lush Watercolor Corner & Side Floral Bouquets */}
      <div className="absolute -top-4 -left-4 w-56 h-56 sm:w-80 sm:h-80 lg:w-[25rem] lg:h-[25rem] opacity-90">
        <img
          src={WATERCOLOR_CORNER_SRC}
          alt=""
          loading="eager"
          decoding="async"
          referrerPolicy="no-referrer"
          className="w-full h-full object-contain mix-blend-multiply select-none"
        />
      </div>

      <div
        className="absolute -top-3 -right-4 w-48 h-48 sm:w-72 sm:h-72 lg:w-96 lg:h-96 opacity-85"
        style={{ transform: 'scaleX(-1)' }}
      >
        <img
          src={WATERCOLOR_CORNER_SRC}
          alt=""
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          className="w-full h-full object-contain mix-blend-multiply select-none"
        />
      </div>

      {/* Mid-Side Soft Floral Sprays for Richer Garden Depth on Larger Screens */}
      <div
        className="hidden xl:block absolute top-1/2 -left-16 -translate-y-1/2 w-56 h-56 opacity-45"
        style={{ transform: 'translateY(-50%) rotate(-35deg)' }}
      >
        <img
          src={WATERCOLOR_CORNER_SRC}
          alt=""
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          className="w-full h-full object-contain mix-blend-multiply select-none"
        />
      </div>

      <div
        className="hidden xl:block absolute top-1/2 -right-16 -translate-y-1/2 w-56 h-56 opacity-45"
        style={{ transform: 'translateY(-50%) scaleX(-1) rotate(-35deg)' }}
      >
        <img
          src={WATERCOLOR_CORNER_SRC}
          alt=""
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          className="w-full h-full object-contain mix-blend-multiply select-none"
        />
      </div>

      {/* Bottom Floral Bouquets */}
      <div
        className="absolute -bottom-8 -right-8 w-48 h-48 sm:w-72 sm:h-72 lg:w-96 lg:h-96 opacity-85"
        style={{ transform: 'rotate(180deg)' }}
      >
        <img
          src={WATERCOLOR_CORNER_SRC}
          alt=""
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          className="w-full h-full object-contain mix-blend-multiply select-none"
        />
      </div>

      <div
        className="absolute -bottom-8 -left-8 w-44 h-44 sm:w-64 sm:h-64 lg:w-80 lg:h-80 opacity-80"
        style={{ transform: 'scaleY(-1)' }}
      >
        <img
          src={WATERCOLOR_CORNER_SRC}
          alt=""
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          className="w-full h-full object-contain mix-blend-multiply select-none"
        />
      </div>

      {/* Top Center Subtle Watercolor Garland Crown */}
      <div className="hidden md:block absolute -top-2 left-1/2 -translate-x-1/2 w-[500px] h-24 opacity-55">
        <img
          src={WATERCOLOR_GARLAND_SRC}
          alt=""
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          style={{ transform: 'scaleY(-1)' }}
          className="w-full h-full object-contain mix-blend-multiply select-none"
        />
      </div>

      {/* Gently Drifting Blush Rose & Blossom Petals (Pausable via Header Botanical Icon) */}
      {!petalsPaused && (
        <div
          className="absolute inset-0 pointer-events-none"
          style={{ transform: 'translateZ(0)', contain: 'strict' }}
        >
          {FLOATING_PETALS.map((petal, idx) => (
            <svg
              key={idx}
              viewBox="0 0 32 32"
              style={{
                left: petal.left,
                animationDelay: petal.delay,
                animationDuration: petal.duration,
              }}
              className={`absolute -top-8 ${petal.size} ${petal.color} ${
                petal.reverse ? 'animate-petal-fall-reverse' : 'animate-petal-fall'
              }`}
            >
              {petal.variant === 'blossom' ? (
                <g fill="currentColor">
                  <circle cx="16" cy="9" r="5" />
                  <circle cx="22.5" cy="14" r="5" />
                  <circle cx="20" cy="21.5" r="5" />
                  <circle cx="12" cy="21.5" r="5" />
                  <circle cx="9.5" cy="14" r="5" />
                  <circle cx="16" cy="16" r="3" fill="#D9A14A" opacity="0.7" />
                </g>
              ) : (
                <>
                  <path
                    d="M16 3 C23 9, 26 17, 16 28 C6 17, 9 9, 16 3 Z"
                    fill="currentColor"
                  />
                  <path
                    d="M16 6 C18 13, 18 19, 16 26"
                    stroke="#FFFFFF"
                    strokeWidth="0.9"
                    opacity="0.45"
                  />
                </>
              )}
            </svg>
          ))}
        </div>
      )}
    </div>
  );
});
