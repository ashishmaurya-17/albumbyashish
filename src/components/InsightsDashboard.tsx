import React, { useMemo, useState } from 'react';
import {
  Activity,
  ArrowUpRight,
  BarChart3,
  Bookmark,
  Download,
  Search,
  Users,
  X,
} from 'lucide-react';
import type { ActivityEvent, PhotoItem, PhotoTag } from '../types/flipix';
import { BotanicalGarland, BotanicalSprigDivider } from './BotanicalDecor';
import { LazyPhoto } from './LazyPhoto';

type SearchScope = 'all' | 'captions' | 'tags';

interface InsightsDashboardProps {
  photos: PhotoItem[];
  photoTags: Record<string, PhotoTag[]>;
  viewedPhotoIds: string[];
  photoViewCounts: Record<string, number>;
  bookmarkedIds: string[];
  activityLog: ActivityEvent[];
  highlightedPerson: string | null;
  onSelectPersonFilter: (person: string | null) => void;
  onJumpToPhotoIndex: (photoIndex: number) => void;
}

export function InsightsDashboard({
  photos,
  photoTags,
  viewedPhotoIds,
  photoViewCounts,
  bookmarkedIds,
  activityLog,
  highlightedPerson,
  onSelectPersonFilter,
  onJumpToPhotoIndex,
}: InsightsDashboardProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchScope, setSearchScope] = useState<SearchScope>('all');

  const totalPhotos = photos.length;
  const exploredCount = viewedPhotoIds.filter((id) =>
    photos.some((p) => p.id === id)
  ).length;
  const progressPct =
    totalPhotos > 0 ? Math.round((exploredCount / totalPhotos) * 100) : 0;

  const peopleStats = useMemo(() => {
    const counts = new Map<string, { name: string; count: number; photoIndices: number[] }>();
    photos.forEach((photo, idx) => {
      const tags = photoTags[photo.id] ?? photo.tags ?? [];
      const seenInPhoto = new Set<string>();
      tags.forEach((t) => {
        const key = t.name.trim().toLowerCase();
        if (!key || seenInPhoto.has(key)) return;
        seenInPhoto.add(key);
        const existing = counts.get(key);
        if (existing) {
          existing.count += 1;
          existing.photoIndices.push(idx);
        } else {
          counts.set(key, { name: t.name.trim(), count: 1, photoIndices: [idx] });
        }
      });
    });
    return Array.from(counts.values()).sort((a, b) => b.count - a.count);
  }, [photos, photoTags]);

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const hasActiveFilter = Boolean(normalizedQuery || highlightedPerson);

  const filteredEntries = useMemo(() => {
    return photos
      .map((photo, index) => ({
        photo,
        index,
        tags: photoTags[photo.id] ?? photo.tags ?? [],
      }))
      .filter(({ photo, tags }) => {
        if (
          highlightedPerson &&
          !tags.some((t) => t.name.toLowerCase() === highlightedPerson.toLowerCase())
        ) {
          return false;
        }

        if (!normalizedQuery) return true;

        const captionMatch =
          (photo.caption || '').toLowerCase().includes(normalizedQuery) ||
          (photo.takenAt || '').toLowerCase().includes(normalizedQuery);
        const tagMatch = tags.some(
          (t) =>
            t.name.toLowerCase().includes(normalizedQuery) ||
            (t.note || '').toLowerCase().includes(normalizedQuery)
        );

        if (searchScope === 'captions') return captionMatch;
        if (searchScope === 'tags') return tagMatch;
        return captionMatch || tagMatch;
      });
  }, [photos, photoTags, normalizedQuery, searchScope, highlightedPerson]);

  const totalTags = useMemo(
    () =>
      photos.reduce(
        (sum, p) => sum + (photoTags[p.id] ?? p.tags ?? []).length,
        0
      ),
    [photos, photoTags]
  );

  const downloadCount = useMemo(
    () => activityLog.filter((e) => e.type === 'download').length,
    [activityLog]
  );

  const maxViews = useMemo(() => {
    let max = 1;
    filteredEntries.forEach(({ photo }) => {
      const v = photoViewCounts[photo.id] || 0;
      if (v > max) max = v;
    });
    return max;
  }, [filteredEntries, photoViewCounts]);

  const maxPersonCount = peopleStats.length > 0 ? peopleStats[0].count : 1;

  // SVG progress ring geometry
  const ringRadius = 38;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - progressPct / 100);

  const clearAllFilters = () => {
    setSearchQuery('');
    setSearchScope('all');
    if (highlightedPerson) {
      onSelectPersonFilter(null);
    }
  };

  return (
    <section
      id="album-insights"
      aria-labelledby="insights-heading"
      className="w-full max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-8"
    >
      {/* Watercolor Garland Transition Divider */}
      <BotanicalGarland className="mx-auto w-full max-w-xl h-20 sm:h-28 -mb-2" />

      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#EAE0D4] pb-5">
        <div>
          <h2
            id="insights-heading"
            className="font-serif text-2xl sm:text-3xl font-semibold text-[#231B18] tracking-tight text-balance"
          >
            Album Insights & Live Activity
          </h2>
          <p className="text-sm text-[#6E5D53] mt-1">
            Real-time reading progress, identified people, and collaborative tracking synchronized with your GitHub vault.
          </p>
        </div>

        {highlightedPerson && (
          <button
            type="button"
            onClick={() => onSelectPersonFilter(null)}
            className="self-start sm:self-auto min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FDF1F3] border border-[#E7B9C3] text-xs font-semibold text-[#943B4E] transition-colors cursor-pointer"
          >
            <span>Filtering: {highlightedPerson}</span>
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Search & Filter Controls */}
      <div
        role="search"
        aria-label="Filter album photos by caption keywords or person tags"
        className="bg-white/90 backdrop-blur-md border border-[#EAE0D4] rounded-2xl p-4 sm:p-5 space-y-4 shadow-[0_8px_28px_rgba(88,62,44,0.05)]"
      >
        <div className="flex flex-col md:flex-row md:items-center gap-3">
          <div className="relative flex-1">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8C786A]"
            />
            <label htmlFor="insights-photo-search" className="sr-only">
              Search photos by caption keywords or tagged people
            </label>
            <input
              id="insights-photo-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search captions, dates, or tagged names (e.g. Rose, Rupa)..."
              className="w-full min-h-[44px] bg-[#FCF9F4] border border-[#E4D8C9] focus:border-[#B87D28] focus:ring-2 focus:ring-[#B87D28]/20 rounded-xl pl-10 pr-10 py-2.5 text-sm text-[#231B18] placeholder:text-[#9A897B] outline-none transition-all"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search query"
                className="absolute right-1.5 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-[#8C786A] hover:text-[#231B18] hover:bg-[#F5ECE1] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Functional Scope Filter Buttons */}
          <div
            role="group"
            aria-label="Search filter scope"
            className="flex items-center gap-1 p-1 rounded-xl bg-[#F7F0E6] shrink-0 self-start md:self-auto"
          >
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'captions', label: 'Captions' },
                { id: 'tags', label: 'People Tags' },
              ] as const
            ).map((scope) => (
              <button
                key={scope.id}
                type="button"
                aria-pressed={searchScope === scope.id}
                onClick={() => setSearchScope(scope.id)}
                className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  searchScope === scope.id
                    ? 'bg-white text-[#231B18] shadow-sm'
                    : 'text-[#6E5D53] hover:text-[#231B18]'
                }`}
              >
                {scope.label}
              </button>
            ))}
          </div>
        </div>

        {/* Live Match Summary & Filtered Photo Results */}
        {hasActiveFilter && (
          <div className="pt-3 border-t border-[#F0E7DC] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <p
                role="status"
                aria-live="polite"
                className="text-[#5E4E44] font-mono tabular-nums"
              >
                Showing {filteredEntries.length} of {totalPhotos}{' '}
                {totalPhotos === 1 ? 'photo' : 'photos'}
                {normalizedQuery ? ` · "${searchQuery.trim()}"` : ''}
                {highlightedPerson ? ` · Person: ${highlightedPerson}` : ''}
              </p>

              <button
                type="button"
                onClick={clearAllFilters}
                className="text-xs font-medium text-[#9E6518] hover:underline underline-offset-2 cursor-pointer"
              >
                Clear filters
              </button>
            </div>

            {filteredEntries.length === 0 ? (
              <div className="py-6 text-center space-y-2">
                <p className="text-sm font-medium text-[#2A211D]">
                  No photos match your current filter.
                </p>
                <p className="text-xs text-[#7D6B5E]">
                  Try another caption keyword, person name, or switch the search scope to All.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-72 overflow-y-auto pr-1">
                {filteredEntries.map(({ photo, index, tags }) => {
                  const views = photoViewCounts[photo.id] || 0;
                  return (
                    <button
                      key={photo.id}
                      type="button"
                      onClick={() => onJumpToPhotoIndex(index)}
                      aria-label={`Jump to page ${index + 1}: ${photo.caption}`}
                      className="group flex items-center gap-3 p-2.5 rounded-xl border border-[#EAE0D4] bg-[#FCF9F4] hover:border-[#C96D7E]/70 text-left transition-colors cursor-pointer"
                    >
                      <div className="w-14 h-14 rounded-lg overflow-hidden bg-[#F5EFE7] border border-[#EAE0D4] shrink-0">
                        <LazyPhoto
                          src={photo.url}
                          alt={photo.caption}
                          objectFit="cover"
                        />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1.5">
                          <p className="font-serif text-sm font-medium text-[#231B18] truncate">
                            {photo.caption || `Memory #${index + 1}`}
                          </p>
                          <ArrowUpRight className="w-3.5 h-3.5 text-[#9B8778] group-hover:text-[#B87D28] shrink-0 transition-colors" />
                        </div>
                        <p className="text-[11px] font-mono text-[#806E61] mt-0.5 tabular-nums">
                          p.{index + 1} · {views} {views === 1 ? 'view' : 'views'}
                          {photo.takenAt ? ` · ${photo.takenAt}` : ''}
                        </p>
                        <p className="text-[11px] text-[#6E5D53] truncate mt-0.5">
                          {tags.length > 0
                            ? `Tagged: ${tags.map((t) => t.name).join(' · ')}`
                            : 'No person tags yet'}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Top Real-Time Summary Row */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
        {/* Progress Ring Card */}
        <div className="md:col-span-5 bg-white/90 backdrop-blur-md border border-[#EAE0D4] rounded-2xl p-5 flex items-center gap-5 shadow-[0_8px_28px_rgba(88,62,44,0.05)]">
          <div className="relative w-24 h-24 shrink-0 flex items-center justify-center">
            <svg
              viewBox="0 0 96 96"
              className="w-full h-full -rotate-90"
              role="img"
              aria-label={`Album exploration progress: ${progressPct} percent`}
            >
              <circle
                cx="48"
                cy="48"
                r={ringRadius}
                fill="none"
                stroke="#F3EAE0"
                strokeWidth="7"
              />
              <circle
                cx="48"
                cy="48"
                r={ringRadius}
                fill="none"
                stroke="#B87D28"
                strokeWidth="7"
                strokeLinecap="round"
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringOffset}
                className="transition-[stroke-dashoffset] duration-500 ease-out"
              />
            </svg>
            <span className="absolute text-lg font-mono font-semibold text-[#231B18] tabular-nums">
              {progressPct}%
            </span>
          </div>

          <div className="min-w-0">
            <p className="text-xs font-medium text-[#7A675B]">
              Pages Explored
            </p>
            <p className="text-2xl font-semibold font-mono text-[#231B18] tabular-nums mt-0.5">
              {exploredCount} / {totalPhotos}
            </p>
            <p className="text-xs text-[#7D6B5E] mt-1.5 leading-relaxed">
              Updates live as you flip spreads on any device.
            </p>
          </div>
        </div>

        {/* 3 Key Metrics Row */}
        <div className="md:col-span-7 grid grid-cols-3 gap-3 sm:gap-4">
          <div className="bg-white/90 backdrop-blur-md border border-[#EAE0D4] rounded-2xl p-4 sm:p-5 flex flex-col justify-between shadow-[0_8px_28px_rgba(88,62,44,0.05)]">
            <Users className="w-4 h-4 text-[#B87D28]" />
            <div className="mt-4">
              <p className="text-2xl sm:text-3xl font-semibold font-mono text-[#231B18] tabular-nums">
                {totalTags}
              </p>
              <p className="text-xs text-[#736156] mt-1">
                Name Tags · {peopleStats.length} People
              </p>
            </div>
          </div>

          <div className="bg-white/90 backdrop-blur-md border border-[#EAE0D4] rounded-2xl p-4 sm:p-5 flex flex-col justify-between shadow-[0_8px_28px_rgba(88,62,44,0.05)]">
            <Bookmark className="w-4 h-4 text-[#C96D7E]" />
            <div className="mt-4">
              <p className="text-2xl sm:text-3xl font-semibold font-mono text-[#231B18] tabular-nums">
                {bookmarkedIds.length}
              </p>
              <p className="text-xs text-[#736156] mt-1">
                Saved Favorites
              </p>
            </div>
          </div>

          <div className="bg-white/90 backdrop-blur-md border border-[#EAE0D4] rounded-2xl p-4 sm:p-5 flex flex-col justify-between shadow-[0_8px_28px_rgba(88,62,44,0.05)]">
            <Download className="w-4 h-4 text-[#6B8E72]" />
            <div className="mt-4">
              <p className="text-2xl sm:text-3xl font-semibold font-mono text-[#231B18] tabular-nums">
                {downloadCount}
              </p>
              <p className="text-xs text-[#736156] mt-1">
                Downloads Logged
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Visualization Grid: Page Views Chart + People Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Real-Time Page Engagement Bar Chart */}
        <div className="lg:col-span-7 bg-white/90 backdrop-blur-md border border-[#EAE0D4] rounded-2xl p-5 sm:p-6 shadow-[0_8px_28px_rgba(88,62,44,0.05)]">
          <div className="flex items-center justify-between gap-2 mb-5">
            <div>
              <h3 className="text-base font-semibold text-[#231B18] flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-[#B87D28]" />
                Page Engagement by Spread
              </h3>
              <p className="text-xs text-[#736156] mt-0.5">
                Select any bar to jump straight to that photograph in the 3D book.
              </p>
            </div>
            <span className="text-xs font-mono text-[#8A7566] tabular-nums">
              Live Views
            </span>
          </div>

          {photos.length === 0 ? (
            <p className="text-xs text-[#806E61] py-8 text-center">
              Upload photos in Admin Studio to view live engagement metrics.
            </p>
          ) : filteredEntries.length === 0 ? (
            <p className="text-xs text-[#806E61] py-8 text-center">
              No matching pages for the active search filter.
            </p>
          ) : (
            <div
              role="list"
              aria-label="Real-time page view bar chart"
              className="grid items-end gap-2 sm:gap-3 h-44 pt-4"
              style={{
                gridTemplateColumns: `repeat(${Math.min(filteredEntries.length, 12)}, minmax(0, 1fr))`,
              }}
            >
              {filteredEntries.slice(0, 12).map(({ photo, index }) => {
                const views = photoViewCounts[photo.id] || 0;
                const heightPct = Math.max(12, Math.round((views / maxViews) * 100));
                const isViewed = viewedPhotoIds.includes(photo.id);

                return (
                  <button
                    key={photo.id}
                    type="button"
                    role="listitem"
                    onClick={() => onJumpToPhotoIndex(index)}
                    aria-label={`Page ${index + 1}, ${photo.caption}: ${views} view${views === 1 ? '' : 's'}. Click to jump to page.`}
                    className="group h-full flex flex-col items-center justify-end gap-1.5 cursor-pointer"
                  >
                    <span className="text-[11px] font-mono text-[#736156] tabular-nums">
                      {views}
                    </span>
                    <div className="w-full max-w-[34px] flex-1 flex items-end">
                      <div
                        className={`w-full rounded-t-lg transition-all duration-300 ${
                          isViewed
                            ? 'bg-gradient-to-t from-[#B87D28] via-[#CF9446] to-[#E6B2BC] group-hover:from-[#C96D7E] group-hover:to-[#E2AA52]'
                            : 'bg-[#F0E6DA] group-hover:bg-[#E4B8C2]'
                        }`}
                        style={{ height: `${heightPct}%` }}
                      />
                    </div>
                    <span className="text-[10px] font-mono text-[#8A7566] tabular-nums">
                      p.{index + 1}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Identified People Distribution */}
        <div className="lg:col-span-5 bg-white/90 backdrop-blur-md border border-[#EAE0D4] rounded-2xl p-5 sm:p-6 flex flex-col justify-between shadow-[0_8px_28px_rgba(88,62,44,0.05)]">
          <div>
            <h3 className="text-base font-semibold text-[#231B18] flex items-center gap-2">
              <Users className="w-4 h-4 text-[#C96D7E]" />
              People in This Album
            </h3>
            <p className="text-xs text-[#736156] mt-0.5 mb-4">
              Select a person to highlight every spread they appear in.
            </p>

            {peopleStats.length === 0 ? (
              <p className="text-xs text-[#806E61] py-8 text-center">
                No people tagged yet. Open any photo to identify yourself or friends.
              </p>
            ) : (
              <div className="space-y-2.5 max-h-52 overflow-y-auto pr-1">
                {peopleStats.map((person) => {
                  const widthPct = Math.round((person.count / maxPersonCount) * 100);
                  const isActive =
                    highlightedPerson?.toLowerCase() === person.name.toLowerCase();

                  return (
                    <button
                      key={person.name}
                      type="button"
                      onClick={() => {
                        if (isActive) {
                          onSelectPersonFilter(null);
                        } else {
                          onSelectPersonFilter(person.name);
                          if (person.photoIndices.length > 0) {
                            onJumpToPhotoIndex(person.photoIndices[0]);
                          }
                        }
                      }}
                      aria-pressed={isActive}
                      className={`w-full text-left p-2.5 rounded-xl border transition-colors cursor-pointer ${
                        isActive
                          ? 'border-[#C96D7E] bg-[#FDF2F4]'
                          : 'border-transparent hover:bg-[#FCF8F2]'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <span className="font-medium text-[#231B18]">
                          {person.name}
                        </span>
                        <span className="font-mono text-[#736156] tabular-nums">
                          {person.count} {person.count === 1 ? 'photo' : 'photos'}
                        </span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-[#F2E9DF] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#B87D28] to-[#C96D7E] transition-all duration-300"
                          style={{ width: `${widthPct}%` }}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Live Collaborative Activity Stream */}
      <div className="bg-white/90 backdrop-blur-md border border-[#EAE0D4] rounded-2xl p-5 sm:p-6 shadow-[0_8px_28px_rgba(88,62,44,0.05)]">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-semibold text-[#231B18] flex items-center gap-2">
            <Activity className="w-4 h-4 text-[#B87D28]" />
            Collaborative Activity Feed
          </h3>
          <span className="text-xs font-mono text-[#8A7566] tabular-nums">
            {activityLog.length} events
          </span>
        </div>

        {activityLog.length === 0 ? (
          <p className="text-xs text-[#806E61] py-4">
            Turn a page, tag a name, download a photo, or sync with GitHub to populate the real-time activity feed.
          </p>
        ) : (
          <ul className="divide-y divide-[#F2E9DF] max-h-56 overflow-y-auto">
            {activityLog.slice(0, 12).map((item) => (
              <li
                key={item.id}
                className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs"
              >
                <div className="text-[#2A211D]">
                  <span className="font-semibold">{item.actor}</span>
                  <span className="text-[#736156]"> · {item.detail}</span>
                </div>
                <time className="font-mono text-[11px] text-[#927F71] shrink-0 tabular-nums">
                  {new Date(item.timestamp).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </time>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="flex justify-center pt-2">
        <BotanicalSprigDivider className="w-48 h-6 text-[#B87D28]/55" />
      </div>
    </section>
  );
}
