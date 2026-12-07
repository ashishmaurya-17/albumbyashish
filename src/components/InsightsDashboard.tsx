import React, { useMemo } from 'react';
import {
  Activity,
  BarChart3,
  Bookmark,
  Download,
  Users,
  X,
} from 'lucide-react';
import type { ActivityEvent, PhotoItem, PhotoTag } from '../types/flipix';
import { BotanicalSprigDivider } from './BotanicalDecor';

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
    photos.forEach((p) => {
      const v = photoViewCounts[p.id] || 0;
      if (v > max) max = v;
    });
    return max;
  }, [photos, photoViewCounts]);

  const maxPersonCount = peopleStats.length > 0 ? peopleStats[0].count : 1;

  // SVG progress ring geometry
  const ringRadius = 38;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - progressPct / 100);

  return (
    <section
      id="album-insights"
      aria-labelledby="insights-heading"
      className="w-full max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-8"
    >
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E6DDD1] dark:border-zinc-800/90 pb-5">
        <div>
          <h2
            id="insights-heading"
            className="font-serif text-2xl sm:text-3xl font-semibold text-[#1F1A18] dark:text-white tracking-tight text-balance"
          >
            Album Insights & Live Activity
          </h2>
          <p className="text-sm text-[#6E5F53] dark:text-zinc-400 mt-1">
            Real-time reading progress, identified people, and collaborative tracking synchronized with your GitHub vault.
          </p>
        </div>

        {highlightedPerson && (
          <button
            type="button"
            onClick={() => onSelectPersonFilter(null)}
            className="self-start sm:self-auto min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-50 dark:bg-amber-500/15 border border-amber-600/30 dark:border-amber-500/30 text-xs font-semibold text-amber-900 dark:text-amber-300 transition-colors cursor-pointer"
          >
            <span>Filtering: {highlightedPerson}</span>
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Top Real-Time Summary Row */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
        {/* Progress Ring Card */}
        <div className="md:col-span-5 bg-white/90 dark:bg-[#131117]/90 border border-[#E6DDD1] dark:border-zinc-800/90 rounded-2xl p-5 flex items-center gap-5">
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
                stroke="currentColor"
                strokeWidth="7"
                className="text-[#EFE7DC] dark:text-zinc-800"
              />
              <circle
                cx="48"
                cy="48"
                r={ringRadius}
                fill="none"
                stroke="currentColor"
                strokeWidth="7"
                strokeLinecap="round"
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringOffset}
                className="text-amber-600 dark:text-amber-400 transition-[stroke-dashoffset] duration-500 ease-out"
              />
            </svg>
            <span className="absolute text-lg font-mono font-semibold text-[#1F1A18] dark:text-white tabular-nums">
              {progressPct}%
            </span>
          </div>

          <div className="min-w-0">
            <p className="text-xs font-medium text-[#75665A] dark:text-zinc-400">
              Pages Explored
            </p>
            <p className="text-2xl font-semibold font-mono text-[#1F1A18] dark:text-white tabular-nums mt-0.5">
              {exploredCount} / {totalPhotos}
            </p>
            <p className="text-xs text-[#7C6D60] dark:text-zinc-400 mt-1.5 leading-relaxed">
              Updates live as you flip spreads on any device.
            </p>
          </div>
        </div>

        {/* 3 Key Metrics Row */}
        <div className="md:col-span-7 grid grid-cols-3 gap-3 sm:gap-4">
          <div className="bg-white/90 dark:bg-[#131117]/90 border border-[#E6DDD1] dark:border-zinc-800/90 rounded-2xl p-4 sm:p-5 flex flex-col justify-between">
            <Users className="w-4 h-4 text-amber-700 dark:text-amber-400" />
            <div className="mt-4">
              <p className="text-2xl sm:text-3xl font-semibold font-mono text-[#1F1A18] dark:text-white tabular-nums">
                {totalTags}
              </p>
              <p className="text-xs text-[#736458] dark:text-zinc-400 mt-1">
                Name Tags · {peopleStats.length} People
              </p>
            </div>
          </div>

          <div className="bg-white/90 dark:bg-[#131117]/90 border border-[#E6DDD1] dark:border-zinc-800/90 rounded-2xl p-4 sm:p-5 flex flex-col justify-between">
            <Bookmark className="w-4 h-4 text-rose-600 dark:text-rose-400" />
            <div className="mt-4">
              <p className="text-2xl sm:text-3xl font-semibold font-mono text-[#1F1A18] dark:text-white tabular-nums">
                {bookmarkedIds.length}
              </p>
              <p className="text-xs text-[#736458] dark:text-zinc-400 mt-1">
                Saved Favorites
              </p>
            </div>
          </div>

          <div className="bg-white/90 dark:bg-[#131117]/90 border border-[#E6DDD1] dark:border-zinc-800/90 rounded-2xl p-4 sm:p-5 flex flex-col justify-between">
            <Download className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
            <div className="mt-4">
              <p className="text-2xl sm:text-3xl font-semibold font-mono text-[#1F1A18] dark:text-white tabular-nums">
                {downloadCount}
              </p>
              <p className="text-xs text-[#736458] dark:text-zinc-400 mt-1">
                Downloads Logged
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Visualization Grid: Page Views Chart + People Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Real-Time Page Engagement Bar Chart */}
        <div className="lg:col-span-7 bg-white/90 dark:bg-[#131117]/90 border border-[#E6DDD1] dark:border-zinc-800/90 rounded-2xl p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2 mb-5">
            <div>
              <h3 className="text-base font-semibold text-[#1F1A18] dark:text-white flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-amber-700 dark:text-amber-400" />
                Page Engagement by Spread
              </h3>
              <p className="text-xs text-[#736458] dark:text-zinc-400 mt-0.5">
                Select any bar to jump straight to that photograph in the 3D book.
              </p>
            </div>
            <span className="text-xs font-mono text-[#7C6D60] dark:text-zinc-500 tabular-nums">
              Live Views
            </span>
          </div>

          {photos.length === 0 ? (
            <p className="text-xs text-[#7D6E61] dark:text-zinc-500 py-8 text-center">
              Upload photos in Admin Studio to view live engagement metrics.
            </p>
          ) : (
            <div
              role="list"
              aria-label="Real-time page view bar chart"
              className="grid items-end gap-2 sm:gap-3 h-44 pt-4"
              style={{
                gridTemplateColumns: `repeat(${Math.min(photos.length, 12)}, minmax(0, 1fr))`,
              }}
            >
              {photos.slice(0, 12).map((photo, idx) => {
                const views = photoViewCounts[photo.id] || 0;
                const heightPct = Math.max(12, Math.round((views / maxViews) * 100));
                const isViewed = viewedPhotoIds.includes(photo.id);

                return (
                  <button
                    key={photo.id}
                    type="button"
                    role="listitem"
                    onClick={() => onJumpToPhotoIndex(idx)}
                    aria-label={`Page ${idx + 1}, ${photo.caption}: ${views} view${views === 1 ? '' : 's'}. Click to jump to page.`}
                    className="group h-full flex flex-col items-center justify-end gap-1.5 cursor-pointer"
                  >
                    <span className="text-[11px] font-mono text-[#736458] dark:text-zinc-400 tabular-nums">
                      {views}
                    </span>
                    <div className="w-full max-w-[34px] flex-1 flex items-end">
                      <div
                        className={`w-full rounded-t-lg transition-all duration-300 ${
                          isViewed
                            ? 'bg-gradient-to-t from-amber-600 to-amber-400 dark:from-amber-600 dark:to-amber-300 group-hover:from-rose-500 group-hover:to-amber-400'
                            : 'bg-[#E9DFD3] dark:bg-zinc-800 group-hover:bg-amber-500/60'
                        }`}
                        style={{ height: `${heightPct}%` }}
                      />
                    </div>
                    <span className="text-[10px] font-mono text-[#7D6E61] dark:text-zinc-500 tabular-nums">
                      p.{idx + 1}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Identified People Distribution */}
        <div className="lg:col-span-5 bg-white/90 dark:bg-[#131117]/90 border border-[#E6DDD1] dark:border-zinc-800/90 rounded-2xl p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <h3 className="text-base font-semibold text-[#1F1A18] dark:text-white flex items-center gap-2">
              <Users className="w-4 h-4 text-rose-600 dark:text-rose-400" />
              People in This Album
            </h3>
            <p className="text-xs text-[#736458] dark:text-zinc-400 mt-0.5 mb-4">
              Select a person to highlight every spread they appear in.
            </p>

            {peopleStats.length === 0 ? (
              <p className="text-xs text-[#7D6E61] dark:text-zinc-500 py-8 text-center">
                No people tagged yet. Open any photo to identify yourself or friends.
              </p>
            ) : (
              <div className="space-y-3 max-h-52 overflow-y-auto pr-1">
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
                          ? 'border-amber-600 dark:border-amber-400 bg-amber-50/70 dark:bg-amber-500/10'
                          : 'border-transparent hover:bg-[#FAF6F0] dark:hover:bg-zinc-900'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <span className="font-medium text-[#1F1A18] dark:text-zinc-100">
                          {person.name}
                        </span>
                        <span className="font-mono text-[#736458] dark:text-zinc-400 tabular-nums">
                          {person.count} {person.count === 1 ? 'photo' : 'photos'}
                        </span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-[#EFE7DC] dark:bg-zinc-800 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-amber-600 to-rose-500 dark:from-amber-400 dark:to-rose-400 transition-all duration-300"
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
      <div className="bg-white/90 dark:bg-[#131117]/90 border border-[#E6DDD1] dark:border-zinc-800/90 rounded-2xl p-5 sm:p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-semibold text-[#1F1A18] dark:text-white flex items-center gap-2">
            <Activity className="w-4 h-4 text-amber-700 dark:text-amber-400" />
            Collaborative Activity Feed
          </h3>
          <span className="text-xs font-mono text-[#7D6E61] dark:text-zinc-500 tabular-nums">
            {activityLog.length} events
          </span>
        </div>

        {activityLog.length === 0 ? (
          <p className="text-xs text-[#7D6E61] dark:text-zinc-500 py-4">
            Turn a page, tag a name, download a photo, or sync with GitHub to populate the real-time activity feed.
          </p>
        ) : (
          <ul className="divide-y divide-[#EFE7DC] dark:divide-zinc-800/80 max-h-56 overflow-y-auto">
            {activityLog.slice(0, 12).map((item) => (
              <li
                key={item.id}
                className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs"
              >
                <div className="text-[#2A221E] dark:text-zinc-200">
                  <span className="font-semibold">{item.actor}</span>
                  <span className="text-[#75665A] dark:text-zinc-400"> · {item.detail}</span>
                </div>
                <time className="font-mono text-[11px] text-[#8B7C6F] dark:text-zinc-500 shrink-0 tabular-nums">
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
        <BotanicalSprigDivider className="w-44 h-6 text-amber-700/45 dark:text-amber-400/35" />
      </div>
    </section>
  );
}
