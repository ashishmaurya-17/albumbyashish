import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Download,
  Flower2,
  Share2,
  UserPlus,
} from 'lucide-react';
import type { PhotoItem, PhotoTag } from '../types/flipix';
import { BotanicalCorner, BotanicalSprigDivider } from './BotanicalDecor';
import { LazyPhoto } from './LazyPhoto';

interface Flipbook3DProps {
  albumTitle: string;
  photos: PhotoItem[];
  currentLeaf: number;
  photoTags: Record<string, PhotoTag[]>;
  bookmarkedIds: string[];
  highlightedPerson: string | null;
  onFlipToLeaf: (leaf: number) => void;
  onInspectPhoto: (photo: PhotoItem, mode: 'tag' | 'download') => void;
  onToggleBookmark: (photoId: string) => void;
  onSharePhoto: (photo: PhotoItem) => void;
}

type FaceData =
  | { type: 'cover'; title: string; subtitle: string }
  | { type: 'endcover'; title: string; subtitle: string }
  | { type: 'photo'; photo: PhotoItem; pageNum: number };

interface LeafPair {
  front: FaceData;
  back: FaceData;
}

export function Flipbook3D({
  albumTitle,
  photos,
  currentLeaf,
  photoTags,
  bookmarkedIds,
  highlightedPerson,
  onFlipToLeaf,
  onInspectPhoto,
  onToggleBookmark,
  onSharePhoto,
}: Flipbook3DProps) {
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const [dragTilt, setDragTilt] = useState({ rx: 0, ry: 0 });
  const [swipeHint, setSwipeHint] = useState<'left' | 'right' | null>(null);

  const leafPairs = useMemo<LeafPair[]>(() => {
    const pairs: LeafPair[] = [];
    if (photos.length === 0) {
      pairs.push({
        front: {
          type: 'cover',
          title: albumTitle,
          subtitle: '0 Photos · Open Admin Studio to Add',
        },
        back: {
          type: 'endcover',
          title: 'Empty Album',
          subtitle: 'Upload photos to your GitHub repo',
        },
      });
      return pairs;
    }

    pairs.push({
      front: {
        type: 'cover',
        title: albumTitle,
        subtitle: `${photos.length} ${photos.length === 1 ? 'Memory' : 'Memories'}`,
      },
      back: { type: 'photo', photo: photos[0], pageNum: 1 },
    });

    for (let i = 1; i < photos.length; i += 2) {
      const frontPhoto = photos[i];
      const backPhoto = photos[i + 1] || null;
      pairs.push({
        front: { type: 'photo', photo: frontPhoto, pageNum: i + 1 },
        back: backPhoto
          ? { type: 'photo', photo: backPhoto, pageNum: i + 2 }
          : { type: 'endcover', title: 'Fin.', subtitle: albumTitle },
      });
    }

    if (photos.length % 2 === 0) {
      pairs.push({
        front: { type: 'endcover', title: 'The End', subtitle: albumTitle },
        back: { type: 'endcover', title: 'FlipiX', subtitle: 'Encrypted 3D Vault' },
      });
    }
    return pairs;
  }, [albumTitle, photos]);

  const totalLeaves = leafPairs.length;

  const spreadLabel = useMemo(() => {
    if (currentLeaf === 0) return 'Cover';
    if (currentLeaf >= totalLeaves && totalLeaves > 0) return 'Back Cover';
    return `Spread ${currentLeaf} / ${Math.max(1, totalLeaves - 1)}`;
  }, [currentLeaf, totalLeaves]);

  const handleTouchStart = (e: React.TouchEvent) => {
    const touch = e.changedTouches[0];
    touchStartRef.current = { x: touch.screenX, y: touch.screenY };
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!touchStartRef.current) return;
    const touch = e.changedTouches[0];
    const dx = touch.screenX - touchStartRef.current.x;
    const dy = touch.screenY - touchStartRef.current.y;
    if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 16) {
      setSwipeHint(dx < 0 ? 'left' : 'right');
      const clampedY = Math.max(-5, Math.min(5, dx * 0.04));
      setDragTilt({ rx: 0, ry: clampedY });
    }
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!touchStartRef.current) return;
    const touch = e.changedTouches[0];
    const dx = touch.screenX - touchStartRef.current.x;
    const dy = touch.screenY - touchStartRef.current.y;
    touchStartRef.current = null;
    setSwipeHint(null);
    setDragTilt({ rx: 0, ry: 0 });

    if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0) onFlipToLeaf(currentLeaf + 1);
      else onFlipToLeaf(currentLeaf - 1);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setDragTilt({ rx: -ny * 3.5, ry: nx * 4.5 });
  };

  const handlePointerLeave = () => {
    setDragTilt({ rx: 0, ry: 0 });
  };

  const renderFace = (faceData: FaceData, isNearVisible: boolean) => {
    if (faceData.type === 'cover') {
      return (
        <div className="w-full h-full cover-botanical p-6 sm:p-10 flex flex-col items-center justify-center text-center relative">
          <div className="absolute inset-3.5 sm:inset-5 border border-amber-400/25 rounded-xl pointer-events-none" />
          <BotanicalCorner className="pointer-events-none absolute top-4 left-4 w-16 h-16 sm:w-20 sm:h-20 text-amber-300/35" />
          <BotanicalCorner
            flipX
            flipY
            className="pointer-events-none absolute bottom-4 right-4 w-16 h-16 sm:w-20 sm:h-20 text-rose-300/30"
          />

          <span className="text-[11px] font-mono tracking-[0.26em] text-amber-300/80 mb-3">
            FlipiX Edition
          </span>
          <h2 className="font-serif text-2xl sm:text-4xl font-semibold text-white leading-tight text-balance mb-2 px-2">
            {faceData.title}
          </h2>
          <BotanicalSprigDivider className="w-36 h-5 text-amber-400/65 my-2" />
          <p className="text-xs font-mono text-zinc-300/85 mt-1 tabular-nums">
            {faceData.subtitle}
          </p>

          <span className="absolute bottom-6 text-xs text-zinc-300/75 flex items-center gap-1.5">
            Tap or swipe to open
            <ArrowRight className="w-3.5 h-3.5" />
          </span>
        </div>
      );
    }

    if (faceData.type === 'endcover') {
      return (
        <div className="w-full h-full cover-botanical p-6 sm:p-10 flex flex-col items-center justify-center text-center relative">
          <div className="absolute inset-4 border border-amber-400/20 rounded-xl pointer-events-none" />
          <Flower2 className="w-7 h-7 text-amber-300/75 mb-3" />
          <h3 className="font-serif text-2xl sm:text-3xl text-zinc-100">{faceData.title}</h3>
          <BotanicalSprigDivider className="w-28 h-5 text-amber-400/50 my-2" />
          <p className="text-xs font-mono text-zinc-400">{faceData.subtitle}</p>
        </div>
      );
    }

    const { photo, pageNum } = faceData;
    const tags = photoTags[photo.id] ?? photo.tags ?? [];
    const isBookmarked = bookmarkedIds.includes(photo.id);
    const matchesHighlight =
      highlightedPerson !== null &&
      tags.some((t) => t.name.toLowerCase() === highlightedPerson.toLowerCase());

    return (
      <div className="w-full h-full bg-[#FCF9F4] dark:bg-[#131117] p-3 sm:p-5 flex flex-col justify-between relative">
        {/* Photo Canvas */}
        <div
          className={`flex-1 relative rounded-xl overflow-hidden bg-[#EFE8DD] dark:bg-[#0B0A0E] border transition-colors ${
            matchesHighlight
              ? 'border-amber-500 ring-2 ring-amber-500/35'
              : 'border-[#E5DDD1] dark:border-zinc-800/80'
          }`}
        >
          <LazyPhoto
            src={photo.url}
            alt={photo.caption || `Album photograph page ${pageNum}`}
            eager={isNearVisible}
            objectFit="contain"
          />

          {/* Subtle tagged pin dots visible on photo */}
          {tags.length > 0 && (
            <div aria-hidden="true" className="absolute inset-0 pointer-events-none">
              {tags.map((tag) => (
                <div
                  key={tag.id}
                  style={{ left: `${tag.x}%`, top: `${tag.y}%` }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center"
                >
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-400 ring-2 ring-black/60 shadow" />
                  <span className="mt-1 px-1.5 py-0.5 rounded bg-black/75 text-[10px] font-medium text-white whitespace-nowrap">
                    {tag.name}
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* Tactile Photo Action Overlay (Stop Propagation so buttons don't flip page) */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute top-2 right-2 flex items-center gap-1.5 bg-white/88 dark:bg-zinc-950/85 backdrop-blur-md border border-[#E5DCD0] dark:border-zinc-800/90 rounded-xl p-1 shadow-sm"
          >
            <button
              type="button"
              onClick={() => onInspectPhoto(photo, 'tag')}
              aria-label={`Tag your name or identify people in ${photo.caption}`}
              title="Identify yourself / Tag people"
              className="min-h-[36px] min-w-[36px] sm:min-h-[34px] sm:min-w-[34px] flex items-center justify-center rounded-lg text-[#433730] dark:text-zinc-200 hover:bg-amber-100 dark:hover:bg-amber-500/20 hover:text-amber-800 dark:hover:text-amber-300 transition-colors cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => onInspectPhoto(photo, 'download')}
              aria-label={`Download ${photo.caption}`}
              title="Download photo"
              className="min-h-[36px] min-w-[36px] sm:min-h-[34px] sm:min-w-[34px] flex items-center justify-center rounded-lg text-[#433730] dark:text-zinc-200 hover:bg-amber-100 dark:hover:bg-amber-500/20 hover:text-amber-800 dark:hover:text-amber-300 transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => onToggleBookmark(photo.id)}
              aria-label={isBookmarked ? `Remove bookmark on ${photo.caption}` : `Bookmark ${photo.caption}`}
              aria-pressed={isBookmarked}
              title={isBookmarked ? 'Bookmarked' : 'Bookmark memory'}
              className={`min-h-[36px] min-w-[36px] sm:min-h-[34px] sm:min-w-[34px] flex items-center justify-center rounded-lg transition-colors cursor-pointer ${
                isBookmarked
                  ? 'text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-500/15'
                  : 'text-[#433730] dark:text-zinc-200 hover:bg-stone-100 dark:hover:bg-zinc-800'
              }`}
            >
              <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-current' : ''}`} />
            </button>

            <button
              type="button"
              onClick={() => onSharePhoto(photo)}
              aria-label={`Share ${photo.caption}`}
              title="Share this page"
              className="min-h-[36px] min-w-[36px] sm:min-h-[34px] sm:min-w-[34px] flex items-center justify-center rounded-lg text-[#433730] dark:text-zinc-200 hover:bg-stone-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              <Share2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Clean Unboxed Editorial Metadata Footer */}
        <div
          onClick={(e) => e.stopPropagation()}
          className="pt-2.5 flex flex-col gap-1"
        >
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-serif font-medium text-[#2A221E] dark:text-zinc-100 truncate">
              {photo.caption || `Memory #${pageNum}`}
            </span>
            <span className="font-mono text-[11px] text-[#7D6E61] dark:text-zinc-500 shrink-0 tabular-nums">
              p. {pageNum}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2 text-[11px] text-[#75665A] dark:text-zinc-400">
            <button
              type="button"
              onClick={() => onInspectPhoto(photo, 'tag')}
              className="truncate text-left hover:text-amber-700 dark:hover:text-amber-300 transition-colors cursor-pointer"
            >
              {tags.length > 0
                ? `Tagged: ${tags.map((t) => t.name).join(' · ')}`
                : 'Tap to identify yourself in this photo'}
            </button>
            {photo.takenAt && (
              <span className="font-mono text-[10px] shrink-0 text-[#8F7F72] dark:text-zinc-500">
                {photo.takenAt}
              </span>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <section
      aria-label="Interactive 3D Photo Flipbook"
      className="w-full flex flex-col items-center"
    >
      {/* 3D Book Stage */}
      <div
        className="book-scene w-full flex items-center justify-center relative"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
      >
        <div
          className="book-stage"
          style={{
            transform: `rotateX(${dragTilt.rx}deg) rotateY(${dragTilt.ry}deg)`,
          }}
        >
          <div className="book-spine-shadow" />

          {leafPairs.map((pair, leafIdx) => {
            const isFlipped = leafIdx < currentLeaf;
            const zIndex = isFlipped ? leafIdx + 1 : totalLeaves - leafIdx;
            const isNearVisible = Math.abs(leafIdx - currentLeaf) <= 1;

            return (
              <div
                key={`leaf-${leafIdx}`}
                className={`book-leaf ${isFlipped ? 'flipped' : ''}`}
                style={{ zIndex }}
                onClick={() => {
                  if (leafIdx === currentLeaf) {
                    onFlipToLeaf(currentLeaf + 1);
                  } else if (leafIdx === currentLeaf - 1) {
                    onFlipToLeaf(currentLeaf - 1);
                  }
                }}
              >
                <div className="leaf-face leaf-front bg-[#FCF9F4] dark:bg-[#141218] border border-[#E5DDD1] dark:border-white/10">
                  {renderFace(pair.front, isNearVisible)}
                </div>
                <div className="leaf-face leaf-back bg-[#FCF9F4] dark:bg-[#141218] border border-[#E5DDD1] dark:border-white/10">
                  {renderFace(pair.back, isNearVisible)}
                </div>
              </div>
            );
          })}
        </div>

        {/* Mobile Swipe Direction Cue */}
        {swipeHint && (
          <div
            aria-hidden="true"
            className="sm:hidden fixed bottom-24 left-1/2 -translate-x-1/2 px-3 py-1.5 rounded-xl bg-black/75 text-white text-xs font-medium pointer-events-none"
          >
            {swipeHint === 'left' ? 'Next spread' : 'Previous spread'}
          </div>
        )}
      </div>

      {/* Flip Controls Bar (Thumb-Friendly >= 44px on mobile) */}
      <nav
        aria-label="Flipbook page navigation"
        className="mt-5 flex items-center gap-2 sm:gap-3 bg-white/90 dark:bg-[#141218]/92 backdrop-blur-md border border-[#E6DDD1] dark:border-zinc-800/90 px-3 sm:px-4 py-2 rounded-2xl shadow-lg shadow-stone-900/5 dark:shadow-black/40"
      >
        <button
          type="button"
          onClick={() => onFlipToLeaf(0)}
          disabled={currentLeaf === 0}
          aria-label="Jump to front cover"
          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-[#F3ECE2] dark:hover:bg-zinc-800 text-[#66594E] dark:text-zinc-400 hover:text-[#1F1A18] dark:hover:text-white disabled:opacity-30 transition-colors cursor-pointer"
        >
          <ChevronsLeft className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={() => onFlipToLeaf(currentLeaf - 1)}
          disabled={currentLeaf === 0}
          aria-label="Previous page"
          className="min-h-[44px] inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-[#F2EBE0] hover:bg-[#E7DDD0] dark:bg-zinc-800 dark:hover:bg-zinc-700 text-xs sm:text-sm font-medium text-[#2A221E] dark:text-white disabled:opacity-30 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Prev</span>
        </button>

        <span
          aria-live="polite"
          className="text-xs font-mono text-[#4B3F37] dark:text-zinc-300 px-2 min-w-[92px] text-center tabular-nums"
        >
          {spreadLabel}
        </span>

        <button
          type="button"
          onClick={() => onFlipToLeaf(currentLeaf + 1)}
          disabled={currentLeaf >= totalLeaves}
          aria-label="Next page"
          className="min-h-[44px] inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 dark:bg-amber-500 dark:hover:bg-amber-400 text-xs sm:text-sm font-semibold text-white dark:text-zinc-950 disabled:opacity-30 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span>Next</span>
          <ChevronRight className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={() => onFlipToLeaf(totalLeaves)}
          disabled={currentLeaf >= totalLeaves}
          aria-label="Jump to back cover"
          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-[#F3ECE2] dark:hover:bg-zinc-800 text-[#66594E] dark:text-zinc-400 hover:text-[#1F1A18] dark:hover:text-white disabled:opacity-30 transition-colors cursor-pointer"
        >
          <ChevronsRight className="w-4 h-4" />
        </button>
      </nav>

      {/* Lazy-Loaded Thumbnail Filmstrip */}
      <div
        role="region"
        aria-label="Album page thumbnails"
        className="mt-4 max-w-4xl w-full flex items-center justify-start sm:justify-center gap-2 overflow-x-auto py-2 px-2"
      >
        <button
          type="button"
          onClick={() => onFlipToLeaf(0)}
          className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-mono shrink-0 transition-colors cursor-pointer ${
            currentLeaf === 0
              ? 'bg-amber-600 dark:bg-amber-500 text-white dark:text-zinc-950 border-amber-600 dark:border-amber-500 font-semibold'
              : 'bg-white dark:bg-[#151319] border-[#E5DDD1] dark:border-zinc-800 text-[#5C4E43] dark:text-zinc-300 hover:border-amber-500/50'
          }`}
        >
          Cover
        </button>

        {photos.map((photo, idx) => {
          const targetLeaf = Math.floor((idx + 2) / 2);
          const isCurrent = targetLeaf === currentLeaf;
          const tags = photoTags[photo.id] ?? photo.tags ?? [];
          const hasHighlight =
            highlightedPerson !== null &&
            tags.some((t) => t.name.toLowerCase() === highlightedPerson.toLowerCase());

          return (
            <button
              key={photo.id}
              type="button"
              onClick={() => onFlipToLeaf(targetLeaf)}
              aria-label={`Jump to page ${idx + 1}: ${photo.caption}`}
              aria-current={isCurrent ? 'page' : undefined}
              className={`relative w-12 h-12 rounded-xl overflow-hidden border-2 shrink-0 transition-all cursor-pointer bg-[#EFE8DD] dark:bg-zinc-900 ${
                isCurrent
                  ? 'border-amber-600 dark:border-amber-400 scale-105'
                  : hasHighlight
                  ? 'border-rose-500 dark:border-rose-400'
                  : 'border-[#E5DDD1] dark:border-zinc-800 hover:border-amber-500/60'
              }`}
            >
              <LazyPhoto
                src={photo.url}
                alt={`Thumbnail page ${idx + 1}`}
                objectFit="cover"
              />
            </button>
          );
        })}
      </div>
    </section>
  );
}
