import React, { useEffect, useState } from 'react';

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
        fillOpacity="0.14"
      />
      <path
        d="M52 46 C42 28, 52 14, 68 18 C66 32, 60 40, 52 46 Z"
        stroke="currentColor"
        strokeWidth="1"
        fill="currentColor"
        fillOpacity="0.12"
      />
      <path
        d="M42 64 C56 68, 70 60, 74 48 C60 46, 48 54, 42 64 Z"
        stroke="currentColor"
        strokeWidth="1"
        fill="currentColor"
        fillOpacity="0.12"
      />
      <circle cx="84" cy="24" r="2.8" fill="currentColor" opacity="0.55" />
      <circle cx="24" cy="84" r="2.2" fill="currentColor" opacity="0.45" />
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

export function BotanicalGarland({ className = '' }: { className?: string }) {
  return (
    <div aria-hidden="true" className={`pointer-events-none select-none overflow-hidden ${className}`}>
      <img
        src={WATERCOLOR_GARLAND_SRC}
        alt=""
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        className="w-full h-full object-contain mix-blend-multiply opacity-90"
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
  reverse?: boolean;
}

const FLOATING_PETALS: PetalSpec[] = [
  { left: '6%', size: 'w-4 h-4', delay: '0s', duration: '17s', color: 'text-[#E5A0AE]/55' },
  { left: '16%', size: 'w-3.5 h-3.5', delay: '3.2s', duration: '21s', color: 'text-[#DFB678]/45', reverse: true },
  { left: '28%', size: 'w-5 h-5', delay: '7.5s', duration: '19s', color: 'text-[#F0BDC7]/60' },
  { left: '42%', size: 'w-3 h-3', delay: '2.1s', duration: '23s', color: 'text-[#D68798]/45', reverse: true },
  { left: '58%', size: 'w-4 h-4', delay: '5.8s', duration: '18s', color: 'text-[#EAB3BE]/55' },
  { left: '72%', size: 'w-3.5 h-3.5', delay: '9.4s', duration: '22s', color: 'text-[#D8AF6F]/45', reverse: true },
  { left: '84%', size: 'w-5 h-5', delay: '1.4s', duration: '20s', color: 'text-[#EDB8C3]/60' },
  { left: '93%', size: 'w-3.5 h-3.5', delay: '6.3s', duration: '19s', color: 'text-[#D68798]/45', reverse: true },
];

/**
 * Lush watercolor floral corner bouquets + GPU-composited drifting blush petals
 * reacting gently to scroll and pointer movement.
 */
export function AmbientBotanicalCanvas({ scrollY }: { scrollY: number }) {
  const [pointerShift, setPointerShift] = useState({ x: 0, y: 0 });

  useEffect(() => {
    let rafId = 0;
    const onPointer = (e: PointerEvent) => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        const nx = (e.clientX / Math.max(window.innerWidth, 1) - 0.5) * 16;
        const ny = (e.clientY / Math.max(window.innerHeight, 1) - 0.5) * 12;
        setPointerShift({ x: nx, y: ny });
      });
    };
    window.addEventListener('pointermove', onPointer, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointer);
    };
  }, []);

  const parallaxOffset = Math.min(scrollY * 0.12, 110);

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none overflow-hidden z-0"
    >
      {/* Sunlit Royal Ivory & Blush Watercolor Washes */}
      <div
        className="absolute -top-28 -left-24 w-[480px] h-[480px] rounded-full bg-[#F8E2E6]/65 blur-3xl transition-transform duration-500 ease-out"
        style={{
          transform: `translate3d(${pointerShift.x * 0.55}px, ${-parallaxOffset * 0.35 + pointerShift.y * 0.45}px, 0)`,
        }}
      />
      <div
        className="absolute top-1/3 -right-28 w-[440px] h-[440px] rounded-full bg-[#F7E9D2]/60 blur-3xl transition-transform duration-500 ease-out"
        style={{
          transform: `translate3d(${-pointerShift.x * 0.45}px, ${parallaxOffset * 0.3 - pointerShift.y * 0.35}px, 0)`,
        }}
      />
      <div
        className="absolute -bottom-28 left-1/4 w-[460px] h-[460px] rounded-full bg-[#F7E5E9]/55 blur-3xl transition-transform duration-500 ease-out"
        style={{
          transform: `translate3d(${pointerShift.x * 0.35}px, ${-parallaxOffset * 0.2}px, 0)`,
        }}
      />

      {/* Lush Watercolor Corner Bouquets (blended cleanly onto ivory canvas) */}
      <div
        className="absolute -top-4 -left-4 w-56 h-56 sm:w-80 sm:h-80 lg:w-96 lg:h-96 opacity-85 transition-transform duration-300 ease-out"
        style={{
          transform: `translate3d(${pointerShift.x * 0.3}px, ${-parallaxOffset * 0.22}px, 0)`,
        }}
      >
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
        className="absolute -top-3 -right-4 w-44 h-44 sm:w-64 sm:h-64 lg:w-80 lg:h-80 opacity-75 transition-transform duration-300 ease-out"
        style={{
          transform: `translate3d(${-pointerShift.x * 0.25}px, ${parallaxOffset * 0.2}px, 0) scaleX(-1)`,
        }}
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
        className="hidden sm:block absolute -bottom-6 -right-6 w-64 h-64 lg:w-80 lg:h-80 opacity-80 transition-transform duration-300 ease-out"
        style={{
          transform: `translate3d(${-pointerShift.x * 0.25}px, ${-parallaxOffset * 0.15}px, 0) rotate(180deg)`,
        }}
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
        className="hidden md:block absolute -bottom-6 -left-6 w-56 h-56 lg:w-72 lg:h-72 opacity-70 transition-transform duration-300 ease-out"
        style={{
          transform: `translate3d(${pointerShift.x * 0.2}px, ${parallaxOffset * 0.12}px, 0) scaleY(-1)`,
        }}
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

      {/* Gently Drifting Blush Rose & Champagne Petals */}
      {FLOATING_PETALS.map((petal, idx) => (
        <svg
          key={idx}
          viewBox="0 0 32 32"
          style={{
            left: petal.left,
            animationDelay: petal.delay,
            animationDuration: petal.duration,
          }}
          className={`absolute -top-6 ${petal.size} ${petal.color} ${
            petal.reverse ? 'animate-petal-fall-reverse' : 'animate-petal-fall'
          }`}
        >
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
        </svg>
      ))}
    </div>
  );
}
