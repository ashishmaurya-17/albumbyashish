import React, { useEffect, useState } from 'react';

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
        d="M14 104 C22 68, 46 36, 102 16"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
        opacity="0.55"
      />
      <path
        d="M32 68 C16 62, 12 44, 24 34 C34 44, 36 58, 32 68 Z"
        stroke="currentColor"
        strokeWidth="1"
        fill="currentColor"
        fillOpacity="0.12"
      />
      <path
        d="M52 46 C42 28, 52 14, 68 18 C66 32, 60 40, 52 46 Z"
        stroke="currentColor"
        strokeWidth="1"
        fill="currentColor"
        fillOpacity="0.1"
      />
      <path
        d="M42 64 C56 68, 70 60, 74 48 C60 46, 48 54, 42 64 Z"
        stroke="currentColor"
        strokeWidth="1"
        fill="currentColor"
        fillOpacity="0.1"
      />
      <circle cx="84" cy="24" r="3" fill="currentColor" opacity="0.45" />
      <circle cx="24" cy="84" r="2.2" fill="currentColor" opacity="0.35" />
    </svg>
  );
}

export function BotanicalSprigDivider({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 180 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M12 12 H66 M114 12 H168"
        stroke="currentColor"
        strokeWidth="1"
        strokeLinecap="round"
        opacity="0.35"
      />
      <path
        d="M90 4 C94 9, 98 11, 104 12 C98 13, 94 15, 90 20 C86 15, 82 13, 76 12 C82 11, 86 9, 90 4 Z"
        stroke="currentColor"
        strokeWidth="1.1"
        fill="currentColor"
        fillOpacity="0.16"
      />
      <circle cx="71" cy="12" r="1.6" fill="currentColor" opacity="0.45" />
      <circle cx="109" cy="12" r="1.6" fill="currentColor" opacity="0.45" />
    </svg>
  );
}

/**
 * Ambient scroll & touch-reactive botanical petals rendered strictly with GPU-composited transforms.
 * Automatically respects prefers-reduced-motion.
 */
export function AmbientBotanicalCanvas({ scrollY }: { scrollY: number }) {
  const [pointerShift, setPointerShift] = useState({ x: 0, y: 0 });

  useEffect(() => {
    let rafId = 0;
    const handleMove = (clientX: number, clientY: number) => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        const nx = (clientX / Math.max(window.innerWidth, 1) - 0.5) * 18;
        const ny = (clientY / Math.max(window.innerHeight, 1) - 0.5) * 14;
        setPointerShift({ x: nx, y: ny });
      });
    };

    const onPointer = (e: PointerEvent) => handleMove(e.clientX, e.clientY);
    window.addEventListener('pointermove', onPointer, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointer);
    };
  }, []);

  const parallaxOffset = Math.min(scrollY * 0.14, 120);

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none overflow-hidden z-0"
    >
      {/* Subtle botanical wash */}
      <div
        className="absolute -top-24 -left-24 w-[420px] h-[420px] rounded-full bg-amber-400/10 dark:bg-amber-500/[0.06] blur-3xl transition-transform duration-500 ease-out"
        style={{
          transform: `translate3d(${pointerShift.x * 0.6}px, ${-parallaxOffset * 0.4 + pointerShift.y * 0.5}px, 0)`,
        }}
      />
      <div
        className="absolute bottom-0 right-0 w-[380px] h-[380px] rounded-full bg-rose-400/10 dark:bg-rose-500/[0.06] blur-3xl transition-transform duration-500 ease-out"
        style={{
          transform: `translate3d(${-pointerShift.x * 0.5}px, ${parallaxOffset * 0.35 - pointerShift.y * 0.4}px, 0)`,
        }}
      />

      {/* Pressed Corner Florals reacting gently to scroll */}
      <BotanicalCorner
        className="absolute top-14 left-2 w-24 h-24 sm:w-32 sm:h-32 text-amber-700/20 dark:text-amber-400/15 transition-transform duration-300"
      />
      <div
        className="absolute top-20 right-3 w-24 h-24 sm:w-32 sm:h-32 text-rose-700/20 dark:text-rose-300/15"
        style={{
          transform: `translate3d(${-pointerShift.x * 0.25}px, ${parallaxOffset * 0.25}px, 0)`,
        }}
      >
        <BotanicalCorner className="w-full h-full" flipX />
      </div>

      {/* Delicate floating SVG petals */}
      <svg
        viewBox="0 0 28 28"
        className="animate-petal absolute top-[18%] left-[12%] w-5 h-5 text-rose-500/35 dark:text-rose-300/25"
        style={{ animationDelay: '0s' }}
      >
        <path
          d="M14 2 C19 8, 22 15, 14 25 C6 15, 9 8, 14 2 Z"
          fill="currentColor"
        />
      </svg>
      <svg
        viewBox="0 0 28 28"
        className="animate-petal absolute top-[32%] right-[14%] w-4 h-4 text-amber-600/35 dark:text-amber-300/25"
        style={{ animationDelay: '2.4s' }}
      >
        <path
          d="M14 2 C19 8, 22 15, 14 25 C6 15, 9 8, 14 2 Z"
          fill="currentColor"
        />
      </svg>
      <svg
        viewBox="0 0 28 28"
        className="animate-petal absolute bottom-[22%] left-[8%] w-4 h-4 text-amber-700/30 dark:text-amber-400/20"
        style={{ animationDelay: '4.6s' }}
      >
        <path
          d="M14 2 C19 8, 22 15, 14 25 C6 15, 9 8, 14 2 Z"
          fill="currentColor"
        />
      </svg>
    </div>
  );
}
