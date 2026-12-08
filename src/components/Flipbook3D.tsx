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
  UserCheck,
  UserPlus,
} from 'lucide-react';
import type { PhotoItem, PhotoTag } from '../types/flipix';
import {
  BotanicalCorner,
  BotanicalGarland,
  BotanicalSprigDivider,
  FLORAL_GOLD_WREATH_SRC,
  WATERCOLOR_CORNER_SRC,
  WATERCOLOR_GARLAND_SRC,
} from './BotanicalDecor';
import { LazyPhoto } from './LazyPhoto';

interface Flipbook3DProps {
  albumTitle: string;
  photos: PhotoItem[];
  currentLeaf: number;
  photoTags: Record<string, PhotoTag[]>;
  bookmarkedIds: string[];
  highlightedPerson: string | null;
  viewerName: string;
  onFlipToLeaf: (leaf: number) => void;
  onInspectPhoto: (photo: PhotoItem, mode: 'tag' | 'download') => void;
  onToggleBookmark: (photoId: string) => void;
  onSharePhoto: (photo: PhotoItem) => void;
  onIdentifyMyself: () => void;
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
  viewerName,
  onFlipToLeaf,
  onInspectPhoto,
  onToggleBookmark,
  onSharePhoto,
  onIdentifyMyself,
}: Flipbook3DProps) {
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const [swipeHint, setSwipeHint] = useState<'left' | 'right' | null>(null);

  const leafPairs = useMemo<LeafPair[]>(() => {
    const pairs: LeafPair[] = [];
    if (photos.length === 0) {
      pairs.push({
        front: {
          type: 'cover',
          title: albumTitle,
          subtitle: '0 Photos · Open Admin to Add',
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
          : { type: 'endcover', title: 'Forever & Always', subtitle: albumTitle },
      });
    }

    if (photos.length % 2 === 0) {
      pairs.push({
        front: { type: 'endcover', title: 'Forever & Always', subtitle: albumTitle },
        back: { type: 'endcover', title: 'FlipiX', subtitle: 'Royal Floral Vault' },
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
    if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 28) {
      const dir = dx < 0 ? 'left' : 'right';
      setSwipeHint((prev) => (prev === dir ? prev : dir));
    }
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!touchStartRef.current) return;
    const touch = e.changedTouches[0];
    const dx = touch.screenX - touchStartRef.current.x;
    const dy = touch.screenY - touchStartRef.current.y;
    touchStartRef.current = null;
    setSwipeHint(null);

    if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0) onFlipToLeaf(currentLeaf + 1);
      else onFlipToLeaf(currentLeaf - 1);
    }
  };

  const renderFace = (faceData: FaceData, isNearVisible: boolean) => {
    if (faceData.type === 'cover') {
      return (
        <div className="w-full h-full cover-ivory-silk p-6 sm:p-9 flex flex-col items-center justify-center text-center relative overflow-hidden">
          {/* Double Burnished Gold Embossed Foil Rules */}
          <div className="absolute inset-3.5 sm:inset-5 border border-[#C6923F]/45 rounded-xl pointer-events-none" />
          <div className="absolute inset-5 sm:inset-7 border border-[#C96D7E]/25 rounded-lg pointer-events-none" />

          {/* Lush Watercolor Rose Corners on Silk Cover */}
          <img
            src={WATERCOLOR_CORNER_SRC}
            alt=""
            aria-hidden="true"
            loading="eager"
            decoding="async"
            referrerPolicy="no-referrer"
            className="pointer-events-none select-none absolute -top-2 -left-2 w-24 h-24 sm:w-32 sm:h-32 object-contain mix-blend-multiply opacity-75"
          />
          <img
            src={WATERCOLOR_CORNER_SRC}
            alt=""
            aria-hidden="true"
            loading="eager"
            decoding="async"
            referrerPolicy="no-referrer"
            style={{ transform: 'scale(-1, -1)' }}
            className="pointer-events-none select-none absolute -bottom-2 -right-2 w-24 h-24 sm:w-32 sm:h-32 object-contain mix-blend-multiply opacity-75"
          />

          {/* Four-Corner Gold & Blush Filigree */}
          <BotanicalCorner className="pointer-events-none absolute top-4 left-4 w-14 h-14 sm:w-18 sm:h-18 text-[#B87D28]/45" />
          <BotanicalCorner
            flipX
            className="pointer-events-none absolute top-4 right-4 w-14 h-14 sm:w-18 sm:h-18 text-[#C96D7E]/38"
          />
          <BotanicalCorner
            flipY
            className="pointer-events-none absolute bottom-4 left-4 w-14 h-14 sm:w-18 sm:h-18 text-[#C96D7E]/38"
          />
          <BotanicalCorner
            flipX
            flipY
            className="pointer-events-none absolute bottom-4 right-4 w-14 h-14 sm:w-18 sm:h-18 text-[#B87D28]/45"
          />

          {/* Watercolor Floral Wreath Crest Framing the Title */}
          <div className="relative w-52 h-52 sm:w-64 sm:h-64 flex flex-col items-center justify-center px-6">
            <img
              src={FLORAL_GOLD_WREATH_SRC}
              alt=""
              aria-hidden="true"
              loading="eager"
              decoding="async"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-contain mix-blend-multiply select-none pointer-events-none opacity-95"
            />
            <span className="relative text-[10px] font-mono tracking-[0.26em] text-[#9E6820] mb-1.5">
              Family Keepsake
            </span>
            <h2 className="relative font-serif text-2xl sm:text-3xl font-semibold text-[#231B18] leading-tight text-balance">
              {faceData.title}
            </h2>
            <BotanicalSprigDivider className="relative w-24 h-4 text-[#B87D28]/70 my-1.5" />
            <p className="relative text-[11px] font-mono text-[#6E5D53] tabular-nums">
              {faceData.subtitle}
            </p>
          </div>

          <span className="absolute bottom-6 sm:bottom-8 text-xs text-[#7D675B] flex items-center gap-1.5 font-medium">
            Tap or swipe to open
            <ArrowRight className="w-3.5 h-3.5 text-[#B87D28]" />
          </span>
        </div>
      );
    }

    if (faceData.type === 'endcover') {
      return (
        <div className="w-full h-full cover-ivory-silk p-6 sm:p-10 flex flex-col items-center justify-center text-center relative overflow-hidden">
          <div className="absolute inset-4 border border-[#C6923F]/40 rounded-xl pointer-events-none" />
          <div className="absolute inset-6 border border-[#C96D7E]/20 rounded-lg pointer-events-none" />

          <BotanicalCorner className="pointer-events-none absolute top-4 left-4 w-14 h-14 text-[#B87D28]/40" />
          <BotanicalCorner
            flipX
            className="pointer-events-none absolute top-4 right-4 w-14 h-14 text-[#C96D7E]/35"
          />
          <BotanicalCorner
            flipY
            className="pointer-events-none absolute bottom-4 left-4 w-14 h-14 text-[#C96D7E]/35"
          />
          <BotanicalCorner
            flipX
            flipY
            className="pointer-events-none absolute bottom-4 right-4 w-14 h-14 text-[#B87D28]/40"
          />

          <Flower2 className="w-7 h-7 text-[#C96D7E] mb-3" />
          <h3 className="font-serif italic text-2xl sm:text-3xl text-[#231B18]">
            {faceData.title}
          </h3>
          <BotanicalSprigDivider className="w-32 h-5 text-[#B87D28]/65 my-2.5" />
          <p className="text-xs font-mono text-[#736156]">{faceData.subtitle}</p>

          <img
            src={WATERCOLOR_GARLAND_SRC}
            alt=""
            aria-hidden="true"
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            className="w-48 sm:w-56 h-20 object-contain mix-blend-multiply mt-4 opacity-90 pointer-events-none select-none"
          />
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
      <div className="w-full h-full page-cotton-paper p-3.5 sm:p-5 flex flex-col justify-between relative overflow-hidden">
        {/* Delicate Botanical Gold & Blush Corner Filigree on Cotton Paper */}
        <BotanicalCorner className="pointer-events-none absolute top-1 left-1 w-11 h-11 text-[#B87D28]/25" />
        <BotanicalCorner
          flipX
          className="pointer-events-none absolute top-1 right-1 w-11 h-11 text-[#C96D7E]/22"
        />
        <BotanicalCorner
          flipX
          flipY
          className="pointer-events-none absolute bottom-1 right-1 w-10 h-10 text-[#B87D28]/22"
        />

        {/* Recessed Museum Mat Photo Frame */}
        <div
          className={`flex-1 relative rounded-xl museum-mat-frame flex flex-col transition-all ${
            matchesHighlight
              ? 'ring-2 ring-[#C96D7E] border-[#C96D7E]'
              : ''
          }`}
        >
          <div className="flex-1 relative rounded-lg overflow-hidden bg-[#F5EFE7] museum-mat-well">
            <LazyPhoto
              src={photo.url}
              alt={photo.caption || `Album photograph page ${pageNum}`}
              eager={isNearVisible}
              objectFit="contain"
            />

            {/* Subtle Golden Pin Markers on Photo */}
            {tags.length > 0 && (
              <div aria-hidden="true" className="absolute inset-0 pointer-events-none">
                {tags.map((tag) => (
                  <div
                    key={tag.id}
                    style={{ left: `${tag.x}%`, top: `${tag.y}%` }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center"
                  >
                    <span className="w-2.5 h-2.5 rounded-full bg-[#D99B38] ring-2 ring-white shadow" />
                    <span className="mt-1 px-2 py-0.5 rounded-md bg-[#231B18]/80 text-[10px] font-medium text-white whitespace-nowrap shadow">
                      {tag.name}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Clean Unboxed Editorial Metadata & Action Footer (Below Photo — Zero Overlay) */}
        <div
          onClick={(e) => e.stopPropagation()}
          className="pt-2 px-0.5 flex flex-col gap-1.5"
        >
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-serif font-medium text-[#231B18] truncate">
              {photo.caption || `Memory #${pageNum}`}
            </span>
            <div className="flex items-center gap-1.5 shrink-0 font-mono text-[10px] text-[#8A7566] tabular-nums">
              <span>p. {pageNum}</span>
              {photo.takenAt && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{photo.takenAt}</span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 text-[11px] text-[#7A675B]">
            <button
              type="button"
              onClick={() => onInspectPhoto(photo, 'tag')}
              className="truncate text-left hover:text-[#B87D28] transition-colors cursor-pointer"
            >
              {tags.length > 0
                ? `Tagged: ${tags.map((t) => t.name).join(' · ')}`
                : 'Tap to tag someone in this photo'}
            </button>
          </div>

          {/* Photo Controls Bar Seated Directly Inside the Page Footer */}
          <div className="pt-1.5 border-t border-[#EFE5D8] flex items-center justify-between gap-1">
            <div className="flex items-center gap-1 min-w-0">
              <button
                type="button"
                onClick={onIdentifyMyself}
                aria-label={
                  viewerName
                    ? `Identified as ${viewerName} — tap to update your name`
                    : 'Identify myself to tag photos with one tap'
                }
                title={viewerName ? `Identified as ${viewerName}` : 'Identify Myself'}
                className={`min-h-[34px] px-2.5 inline-flex items-center gap-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap truncate max-w-[138px] ${
                  viewerName
                    ? 'bg-[#FDF1F3] text-[#A8485C] hover:bg-[#F9E3E7]'
                    : 'bg-gradient-to-r from-[#C08632] to-[#A66E1E] text-white hover:from-[#CC923D] hover:to-[#B57924]'
                }`}
              >
                <UserCheck className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{viewerName ? viewerName : 'Identify Myself'}</span>
              </button>

              <button
                type="button"
                onClick={() => onInspectPhoto(photo, 'download')}
                aria-label={`Download ${photo.caption}`}
                title="Download photo"
                className="min-h-[34px] px-2 inline-flex items-center gap-1 rounded-lg text-[11px] font-medium text-[#4B3D35] bg-[#FAF4EC] hover:bg-[#F3E7D7] hover:text-[#9E6518] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5 shrink-0" />
                <span>Download</span>
              </button>
            </div>

            <div className="flex items-center gap-0.5 shrink-0">
              <button
                type="button"
                onClick={() => onInspectPhoto(photo, 'tag')}
                aria-label={`Tag people in ${photo.caption}`}
                title="Tag people in this photo"
                className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg text-[#4B3D35] hover:bg-[#FBF3E5] hover:text-[#9E6518] transition-colors cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={() => onToggleBookmark(photo.id)}
                aria-label={
                  isBookmarked
                    ? `Remove bookmark on ${photo.caption}`
                    : `Bookmark ${photo.caption}`
                }
                aria-pressed={isBookmarked}
                title={isBookmarked ? 'Bookmarked' : 'Bookmark memory'}
                className={`min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg transition-colors cursor-pointer ${
                  isBookmarked
                    ? 'text-[#C96D7E] bg-[#FDF1F3]'
                    : 'text-[#4B3D35] hover:bg-[#FAF4EC]'
                }`}
              >
                <Bookmark className={`w-3.5 h-3.5 ${isBookmarked ? 'fill-current' : ''}`} />
              </button>

              <button
                type="button"
                onClick={() => onSharePhoto(photo)}
                aria-label={`Share ${photo.caption}`}
                title="Share this page"
                className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg text-[#4B3D35] hover:bg-[#FAF4EC] hover:text-[#B87D28] transition-colors cursor-pointer"
              >
                <Share2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <section
      aria-label="Interactive 3D Ivory Silk Photo Flipbook"
      className="w-full flex flex-col items-center"
    >
      {/* Top Watercolor Floral Arch Framing the 3D Book */}
      <BotanicalGarland className="w-full max-w-md h-12 sm:h-16 -mb-1" />

      {/* 3D Book Stage (Windowed to ±2 leaves for silky 60fps with 35+ photos) */}
      <div
        className="book-scene w-full flex items-center justify-center relative"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        <div className="book-stage">
          <div className="book-spine-shadow" />

          {leafPairs.map((pair, leafIdx) => {
            // Virtualize 3D leaves: keep only current spread + immediate prev/next leaves in DOM
            if (leafIdx < currentLeaf - 2 || leafIdx > currentLeaf + 1) {
              return null;
            }

            const isFlipped = leafIdx < currentLeaf;
            const zIndex = isFlipped ? leafIdx + 1 : totalLeaves - leafIdx;
            const isActiveLeaf = leafIdx === currentLeaf || leafIdx === currentLeaf - 1;

            return (
              <div
                key={`leaf-${leafIdx}`}
                className={`book-leaf ${isFlipped ? 'flipped' : ''} ${
                  isActiveLeaf ? 'leaf-active' : ''
                }`}
                style={{ zIndex }}
                onClick={() => {
                  if (leafIdx === currentLeaf) {
                    onFlipToLeaf(currentLeaf + 1);
                  } else if (leafIdx === currentLeaf - 1) {
                    onFlipToLeaf(currentLeaf - 1);
                  }
                }}
              >
                <div className="leaf-face leaf-front bg-[#FFFDF9] border border-[#E6D9C9]">
                  {renderFace(pair.front, isActiveLeaf)}
                </div>
                <div className="leaf-face leaf-back bg-[#FFFDF9] border border-[#E6D9C9]">
                  {renderFace(pair.back, isActiveLeaf)}
                </div>
              </div>
            );
          })}
        </div>

        {/* Mobile Swipe Direction Cue */}
        {swipeHint && (
          <div
            aria-hidden="true"
            className="sm:hidden fixed bottom-24 left-1/2 -translate-x-1/2 px-3.5 py-1.5 rounded-xl bg-[#231B18]/85 text-white text-xs font-medium pointer-events-none shadow-lg"
          >
            {swipeHint === 'left' ? 'Next spread' : 'Previous spread'}
          </div>
        )}
      </div>

      {/* Flip Controls Bar (Porcelain Ivory & Burnished Gold) */}
      <nav
        aria-label="Flipbook page navigation"
        className="mt-6 flex items-center gap-2 sm:gap-3 bg-white/92 backdrop-blur-md border border-[#E9DFD3] px-3 sm:px-4 py-2 rounded-2xl shadow-[0_12px_32px_rgba(88,62,44,0.09)]"
      >
        <button
          type="button"
          onClick={() => onFlipToLeaf(0)}
          disabled={currentLeaf === 0}
          aria-label="Jump to front cover"
          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-[#FAF3E8] text-[#7A675B] hover:text-[#231B18] disabled:opacity-30 transition-colors cursor-pointer"
        >
          <ChevronsLeft className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={() => onFlipToLeaf(currentLeaf - 1)}
          disabled={currentLeaf === 0}
          aria-label="Previous page"
          className="min-h-[44px] inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-[#F8F1E7] hover:bg-[#EFE4D6] text-xs sm:text-sm font-medium text-[#2A211D] disabled:opacity-30 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Prev</span>
        </button>

        <span
          aria-live="polite"
          className="text-xs font-mono text-[#5E4E44] px-2 min-w-[92px] text-center tabular-nums"
        >
          {spreadLabel}
        </span>

        <button
          type="button"
          onClick={() => onFlipToLeaf(currentLeaf + 1)}
          disabled={currentLeaf >= totalLeaves}
          aria-label="Next page"
          className="min-h-[44px] inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-gradient-to-r from-[#C08632] to-[#A66E1E] hover:from-[#CC923D] hover:to-[#B57924] text-xs sm:text-sm font-semibold text-white disabled:opacity-30 transition-all shadow-sm whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span>Next</span>
          <ChevronRight className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={() => onFlipToLeaf(totalLeaves)}
          disabled={currentLeaf >= totalLeaves}
          aria-label="Jump to back cover"
          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-[#FAF3E8] text-[#7A675B] hover:text-[#231B18] disabled:opacity-30 transition-colors cursor-pointer"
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
          className={`min-h-[44px] px-3.5 py-2 rounded-xl border text-xs font-mono shrink-0 transition-colors cursor-pointer ${
            currentLeaf === 0
              ? 'bg-[#B87D28] text-white border-[#B87D28] font-semibold shadow-sm'
              : 'bg-white/90 border-[#E6DACB] text-[#5E4E44] hover:border-[#B87D28]/60'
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
              className={`relative w-12 h-12 rounded-xl overflow-hidden border-2 shrink-0 transition-all cursor-pointer bg-[#FBF6EE] ${
                isCurrent
                  ? 'border-[#B87D28] scale-105 shadow-md'
                  : hasHighlight
                  ? 'border-[#C96D7E]'
                  : 'border-[#E6DACB] hover:border-[#B87D28]/60'
              }`}
            >
              <img
                src={photo.url}
                alt={`Thumbnail page ${idx + 1}`}
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover select-none"
              />
            </button>
          );
        })}
      </div>
    </section>
  );
}
