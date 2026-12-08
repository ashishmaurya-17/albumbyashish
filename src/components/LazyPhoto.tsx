import React, { useEffect, useRef, useState } from 'react';
import { Flower2 } from 'lucide-react';

interface LazyPhotoProps {
  src: string;
  alt: string;
  className?: string;
  eager?: boolean;
  objectFit?: 'contain' | 'cover';
}

export function LazyPhoto({
  src,
  alt,
  className = '',
  eager = false,
  objectFit = 'contain',
}: LazyPhotoProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(eager);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (eager) {
      setInView(true);
      return;
    }
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setInView(true);
          observer.disconnect();
        }
      },
      { rootMargin: '140px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [eager]);

  useEffect(() => {
    setFailed(false);
    setLoaded(false);
  }, [src]);

  return (
    <div
      ref={containerRef}
      className={`relative w-full h-full flex items-center justify-center overflow-hidden ${className}`}
    >
      {/* Ivory & Blush Botanical Shimmer Skeleton while lazy-loading */}
      {!loaded && !failed && (
        <div
          aria-hidden="true"
          className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-br from-[#FBF6EE] to-[#F7EAEB] animate-shimmer"
        >
          <Flower2 className="w-6 h-6 text-[#C96D7E]/45" />
        </div>
      )}

      {/* Zero-Broken-Image Royal Ivory Botanical Fallback */}
      {failed ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center p-4 text-center bg-gradient-to-br from-[#FBF6EE] to-[#F5E6E8]">
          <Flower2 className="w-7 h-7 text-[#B87D28]/70 mb-2" />
          <p className="text-xs font-serif text-[#4A3B33] line-clamp-2">
            {alt || 'Memory unavailable'}
          </p>
        </div>
      ) : inView ? (
        <img
          src={src}
          alt={alt}
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          referrerPolicy="no-referrer"
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
          className={`w-full h-full ${
            objectFit === 'cover' ? 'object-cover' : 'object-contain'
          } select-none transition-opacity duration-300 ease-out ${
            loaded ? 'opacity-100' : 'opacity-0'
          }`}
        />
      ) : null}
    </div>
  );
}
